/** Coordinacion del editor global: HTTP en Service, borrador aislado por apertura y una sola escritura en vuelo. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useContextoComisiones } from './useContextoComisiones';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import dashboardVentaService, { VENTA_REFERIDO_ARBOL } from '@/app/services/dashboardVentaService';
import { actualizarNivel, idConfiguracion, makeLevel, nivelesVistaArbol, normalizeLevels, siguienteGeneracion, type EditableLevel } from '@/app/services/comisiones/nivelesPipelineB';

/**
 * @param opciones Apertura actual y callback de escritura confirmada, sin repetir el PUT si falla la recarga.
 * @returns Borrador, capacidades, preview y acciones vigentes. Errores HTTP se informan por toast.
 * Las capacidades orientan la UI; guardar conserva la autorizacion del endpoint y no infiere permisos.
 */
export function useComisionArbolProducto({ open, onSaved }: { open: boolean; onSaved?: () => void }) {
  const { scope, vigente, estaMontado } = useContextoComisiones(String(open));
  const inicial = useMemo(() => ({ scope, cargada: false, dirty: false, puedeAgregarGeneracion: false, puedeConfigurarAlcance: false,
    editingConfigId: null as string | null, configCargada: false, levels: [makeLevel({ gen: 1, percent: 10 }), makeLevel({ gen: 2, percent: 5 })] }), [scope]);
  const [datos, setDatos] = useState(inicial), [loading, setLoading] = useState(false), [saving, setSaving] = useState(false);
  const borrador = useRef(inicial);
  const revision = useRef(0), secuencia = useRef(0), bloqueo = useRef<Promise<void> | null>(null);
  const leyendo = useRef<{ scope: object; promesa: Promise<boolean> } | null>(null), avisoGuardado = useRef(onSaved);
  // El borrador sincrónico y el último onSaved se actualizan en un efecto declarado antes que el de lectura.
  useEffect(() => { if (borrador.current.scope !== scope) borrador.current = inicial; avisoGuardado.current = onSaved; });
  const visible = datos.scope === scope ? datos : inicial;

  /** Reusa una lectura en vuelo y no pisa ediciones hechas mientras llegaba una invalidacion realtime. */
  const cargar = useCallback((postCommit = false): Promise<boolean> => {
    if (!open || !vigente() || (!postCommit && (bloqueo.current || borrador.current.dirty))) return Promise.resolve(false);
    if (!postCommit && leyendo.current?.scope === scope) return leyendo.current.promesa;
    const solicitud = ++secuencia.current, version = revision.current;
    const actual = () => vigente() && secuencia.current === solicitud;
    setLoading(true);
    const promesa = Promise.resolve().then(async () => {
      try {
        if (!actual()) return false;
        const { config, capacidades } = await dashboardVentaService.obtenerEstadoArbolReferido();
        if (!actual() || version !== revision.current) return false;
        const nuevo = { ...inicial, cargada: true, ...capacidades, configCargada: Boolean(config),
          editingConfigId: config ? idConfiguracion(config) : null,
          levels: config ? (config.levels.length ? config.levels.map(level => makeLevel(level)) : [makeLevel({ gen: 1, percent: 10 })]) : inicial.levels };
        borrador.current = nuevo; setDatos(nuevo); return true;
      } catch (error) {
        if (actual() && !postCommit) toast.error(error instanceof Error ? error.message : 'No se pudo cargar la configuracion del arbol.');
        return false;
      } finally {
        if (leyendo.current?.promesa === promesa) leyendo.current = null;
        if (actual()) setLoading(false);
      }
    });
    leyendo.current = { scope, promesa }; return promesa;
  }, [open, scope, inicial, vigente]);
  const loadData = useCallback(async (): Promise<void> => { await cargar(); }, [cargar]);
  // Una nueva apertura que espero un PUT anterior inicia su propia lectura al liberarse el bloqueo.
  // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
  useEffect(() => { if (open && !visible.cargada && !saving) void cargar(); const secuenciaCierre = secuencia; return () => { ++secuenciaCierre.current; }; }, [open, cargar, saving, visible.cargada]);
  useParametrizacionRealtime(['arbol-ventas'], loadData, open && !saving, visible.dirty);

  /** Ref sincronico para que editar y guardar en el mismo frame no envie valores de un render anterior. */
  const editar = (transformar: (levels: EditableLevel[]) => EditableLevel[]) => {
    if (!open || !vigente() || bloqueo.current || !borrador.current.cargada) return;
    ++revision.current;
    const nuevo = { ...borrador.current, dirty: true, levels: transformar(borrador.current.levels) };
    borrador.current = nuevo; setDatos(nuevo);
  };
  /** El PUT confirmado se distingue del fallo posterior de recarga/callback y no se repite automaticamente. */
  const handleGuardar = (): Promise<void> => {
    if (!open || !vigente()) return Promise.resolve();
    if (bloqueo.current) return bloqueo.current;
    if (!borrador.current.cargada) { toast.error('Carga la configuracion antes de guardar.'); return Promise.resolve(); }
    const levels = normalizeLevels(borrador.current.levels);
    if (!levels.length) { toast.error('Configura al menos un nivel valido del arbol.'); return Promise.resolve(); }
    setSaving(true); ++secuencia.current;
    const promesa = Promise.resolve().then(async () => {
      let confirmada = false;
      try {
        if (!vigente()) return;
        const guardada = await dashboardVentaService.guardarNivelesOrigen({ originType: VENTA_REFERIDO_ARBOL.originType, originId: VENTA_REFERIDO_ARBOL.originId, levels, estado: true });
        confirmada = true;
        if (!vigente()) return;
        ++revision.current;
        const nuevo = { ...borrador.current, dirty: false, configCargada: true,
          editingConfigId: guardada ? idConfiguracion(guardada) : borrador.current.editingConfigId };
        borrador.current = nuevo; setDatos(nuevo);
        const recargada = await cargar(true);
        if (!vigente()) return;
        if (recargada) toast.success('Porcentajes del arbol de referidos guardados.');
        else toast.warning('La configuracion se guardo, pero no se pudo recargar el detalle. No repitas el guardado para corregir la lectura.');
        await avisoGuardado.current?.();
      } catch (error) {
        if (vigente()) {
          if (confirmada) toast.warning('La configuracion se guardo, pero no se pudo actualizar la vista relacionada.');
          else toast.error(error instanceof Error ? error.message : 'No se pudo guardar la configuracion.');
        }
      } finally {
        // Solo libera su propio bloqueo global; no toca borrador/capacidades de otra apertura.
        if (bloqueo.current === promesa) { bloqueo.current = null; if (estaMontado()) setSaving(false); }
      }
    });
    bloqueo.current = promesa; return promesa;
  };
  return { ...visible, loading: open && loading, saving,
    loadData, handleGuardar, treePreview: nivelesVistaArbol(visible.levels),
    addLevel: () => { if (borrador.current.puedeAgregarGeneracion) editar(prev => [...prev, makeLevel({ gen: siguienteGeneracion(prev), percent: 0 })]); },
    removeLevel: (key: string) => editar(prev => prev.length > 1 ? prev.filter(level => level.key !== key) : prev),
    updateLevel: (key: string, field: 'gen' | 'percent', value: string) => editar(prev => actualizarNivel(prev, key, field, value)),
  };
}
