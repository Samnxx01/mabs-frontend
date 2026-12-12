import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { swalFire } from '@/lib/sweetalert';
import { obtenerBotonesGobernanzaPorRuta } from '@/app/services/gobernanzaBotonesService';
import { desactivarGobernanzaModulo, fetchGobernanzaModuloFiltrosOpciones, guardarGobernanzaBotonesCatalogo } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import { construirCatalogoBotonesPayload, type DefinicionBotonCatalogo } from '@/app/services/gobernanza/catalogoBotonesPayload';
import type { GobernanzaFiltroTenantGlobalOpcion, GobernanzaFiltroUsuarioOpcion, GobernanzaModuloConfigApi, GobernanzaModuloFiltrosVistaApi } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
import { useOpcionesCentroGobernanza } from './useOpcionesCentroGobernanza';

const scopeVacio = (): GobernanzaModuloFiltrosVistaApi => ({ tenantSuperAdminIds: [], tenantGlobalIds: [], usuarioIds: [] });
const scopeDeFila = (fila?: Partial<GobernanzaModuloFiltrosVistaApi>): GobernanzaModuloFiltrosVistaApi => ({
  tenantSuperAdminIds: fila?.tenantSuperAdminIds ?? [], tenantGlobalIds: fila?.tenantGlobalIds ?? [], usuarioIds: fila?.usuarioIds ?? [],
});
const mensaje = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;
const unicos = <T extends { iud: string }>(rows: T[]): T[] => [...new Map(rows.map(row => [row.iud, row])).values()];

/** Coordina el catalogo y su rama. Recibe el registro/callback sin depender de componentes. */
export function useTenantGobernanzaCentro({ habilitado, rutaId, configSeleccionada, catalogo, refrescarAcciones }: {
  habilitado: boolean;
  rutaId: string;
  configSeleccionada: GobernanzaModuloConfigApi | null;
  catalogo: readonly DefinicionBotonCatalogo[];
  refrescarAcciones: () => void;
}) {
  const [rolIds, setRolIds] = useState<string[]>([]);
  const [rolGlobalIds, setRolGlobalIds] = useState<string[]>([]);
  const [selectedButtonIds, setSelectedButtonIds] = useState<Set<string>>(new Set());
  const [buttonScope, setButtonScope] = useState(scopeVacio);
  const [tenantGlobales, setTenantGlobales] = useState<GobernanzaFiltroTenantGlobalOpcion[]>([]);
  const [usuarios, setUsuarios] = useState<GobernanzaFiltroUsuarioOpcion[]>([]);
  const [ramaLoading, setRamaLoading] = useState(false);
  const [catalogoLoading, setCatalogoLoading] = useState(false);
  const [savingButtonCatalog, setSavingButtonCatalog] = useState(false);
  const [deletingCatalogSlug, setDeletingCatalogSlug] = useState('');
  const activo = useRef(false);
  const version = useRef(0);
  const operacion = useRef(false);
  // La identidad de `parametrosDeRender` cambia en el mismo render en que cambian los parámetros; cada cierre
  // (callback) conserva la suya y `parametrosActuales` guarda la del último render confirmado, así un cierre
  // retenido de otra ruta/apertura deja de coincidir y no puede escribir. La ref se actualiza en un efecto
  // (no durante el render) tras cada confirmación.
  const parametrosDeRender = useMemo(() => ({ habilitado, rutaId, configSeleccionada }), [habilitado, rutaId, configSeleccionada]);
  const parametrosActuales = useRef(parametrosDeRender);
  useEffect(() => { parametrosActuales.current = parametrosDeRender; });
  const opciones = useOpcionesCentroGobernanza({ habilitado });
  useEffect(() => {
    activo.current = true;
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- los refs son contadores/banderas de vigencia (no nodos del DOM): la limpieza debe invalidar el valor ACTUAL
      activo.current = false; ++version.current;
    };
  }, []);

  useEffect(() => {
    const contexto = ++version.current;
    let vigente = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- trasladar este reinicio al render haría que el efecto de la rama (más abajo) viera ya el alcance nuevo y se saltara la petición con el alcance anterior que hoy se dispara y descarta en cada cambio de ruta/config; cambiaría el número de peticiones.
    setRolIds([]); setRolGlobalIds([]); setSelectedButtonIds(new Set()); setButtonScope(scopeVacio());
    setCatalogoLoading(false);
    if (!habilitado || !rutaId) return;
    const stored = configSeleccionada?.botonesCatalogo;
    if (Array.isArray(stored)) {
      // Una configuracion explicita prevalece sobre el fallback por ruta; evita dos cargas que compiten.
      setSelectedButtonIds(new Set(stored.filter(item => item.estado !== false).map(item => item.buttonId).filter(Boolean)));
      const primero = stored.find(item => item.estado !== false) ?? stored[0];
      setRolIds(primero?.rolIds ?? []); setRolGlobalIds(primero?.rolGlobalIds ?? []);
      setButtonScope(configSeleccionada?.filtrosVista ?? scopeDeFila(primero));
      return;
    }
    setCatalogoLoading(true);
    void obtenerBotonesGobernanzaPorRuta(rutaId).then(botones => {
      if (!vigente || version.current !== contexto) return;
      setSelectedButtonIds(new Set(botones.map(row => row.buttonId)));
      const primero = botones[0];
      setRolIds(primero?.rolIds ?? []); setRolGlobalIds(primero?.rolGlobalIds ?? []);
      setButtonScope(scopeDeFila(primero));
    }).catch(error => {
      if (vigente && version.current === contexto) toast.error(mensaje(error, 'No se pudo cargar el catálogo de botones'));
    }).finally(() => { if (vigente && version.current === contexto) setCatalogoLoading(false); });
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps -- los refs son contadores/banderas de vigencia (no nodos del DOM): la limpieza debe invalidar el valor ACTUAL
      vigente = false; ++version.current;
    };
  }, [habilitado, rutaId, configSeleccionada]);

  /** Clave estable de los SA del alcance: la rama solo se recarga si cambia el conjunto. */
  const scopeSaClave = buttonScope.tenantSuperAdminIds.join(',');
  // Reinicio de la rama al cambiar sus entradas (las mismas del efecto de abajo): se ajusta durante el render en lugar de
  // un setState síncrono en el efecto. El indicador queda encendido solo si el efecto va a pedir la rama.
  const [entradasRama, setEntradasRama] = useState({ habilitado, rutaId, configSeleccionada, scopeSaClave });
  if (entradasRama.habilitado !== habilitado || entradasRama.rutaId !== rutaId || entradasRama.configSeleccionada !== configSeleccionada || entradasRama.scopeSaClave !== scopeSaClave) {
    setEntradasRama({ habilitado, rutaId, configSeleccionada, scopeSaClave });
    setTenantGlobales([]); setUsuarios([]); setRamaLoading(habilitado && buttonScope.tenantSuperAdminIds.length > 0);
  }
  useEffect(() => {
    let vigente = true;
    const contexto = version.current;
    if (!habilitado || buttonScope.tenantSuperAdminIds.length === 0) return;
    void Promise.all(buttonScope.tenantSuperAdminIds.map(id => fetchGobernanzaModuloFiltrosOpciones(id)))
      .then(responses => {
        if (!vigente || contexto !== version.current) return;
        setTenantGlobales(unicos(responses.flatMap(data => data?.tenantGlobales ?? [])));
        setUsuarios(unicos(responses.flatMap(data => data?.usuarios ?? [])));
      }).catch(error => { if (vigente && contexto === version.current) toast.error(mensaje(error, 'No se pudo cargar la rama del tenant')); })
      .finally(() => { if (vigente && contexto === version.current) setRamaLoading(false); });
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se usa scopeSaClave (estable por valor) en lugar del arreglo para no repetir la petición por cambios de identidad
  }, [habilitado, rutaId, configSeleccionada, scopeSaClave]);

  const toggleScopeId = (key: keyof GobernanzaModuloFiltrosVistaApi, id: string, checked: boolean) => {
    setButtonScope(current => {
      const ids = checked ? [...new Set([...current[key], id])] : current[key].filter(value => value !== id);
      const next = { ...current, [key]: ids };
      if (key === 'tenantSuperAdminIds' && ids.length === 0) { next.tenantGlobalIds = []; next.usuarioIds = []; }
      return next;
    });
  };
  const esActual = (contexto: number) => activo.current && contexto === version.current && parametrosActuales.current === parametrosDeRender;
  // Un callback retenido de otra ruta/apertura tampoco puede iniciar una escritura.
  const admiteOperacion = () => activo.current && habilitado && parametrosActuales.current.habilitado
    && parametrosActuales.current === parametrosDeRender;

  const eliminarCatalogo = async (slug: string, nombre: string): Promise<void> => {
    if (!admiteOperacion() || operacion.current || !slug) return;
    // La confirmacion tambien toma el lock para impedir varias preguntas/solicitudes simultaneas.
    operacion.current = true;
    const contexto = version.current;
    try {
      const result = await swalFire({ title: '¿Eliminar parametrización?', text: `Se desactivará el catálogo "${nombre || slug}".`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Eliminar', cancelButtonText: 'Cancelar' });
      if (!result.isConfirmed || !esActual(contexto)) return;
      setDeletingCatalogSlug(slug);
      await desactivarGobernanzaModulo(slug);
      if (!esActual(contexto)) return;
      toast.success('Catálogo desactivado correctamente'); refrescarAcciones();
    } catch (error) {
      if (esActual(contexto)) toast.error(mensaje(error, 'No se pudo eliminar el catálogo'));
    } finally {
      operacion.current = false;
      if (activo.current) setDeletingCatalogSlug('');
    }
  };

  const guardarCatalogoBotones = async (): Promise<void> => {
    if (!admiteOperacion() || catalogoLoading || operacion.current) return;
    const contexto = version.current;
    operacion.current = true;
    try {
      const payload = construirCatalogoBotonesPayload({ rutaId, catalogo, seleccion: selectedButtonIds, alcance: buttonScope, rolIds, rolGlobalIds });
      setSavingButtonCatalog(true);
      await guardarGobernanzaBotonesCatalogo(payload);
      // La invalidacion global corresponde al guardado exitoso aunque se cierre esta vista.
      window.dispatchEvent(new Event('governance-buttons-updated'));
      if (!esActual(contexto)) return;
      toast.success('Catálogo de botones guardado correctamente'); refrescarAcciones();
    } catch (error) {
      if (esActual(contexto)) toast.error(mensaje(error, 'No se pudo guardar el catálogo de botones'));
    } finally {
      operacion.current = false;
      if (activo.current) setSavingButtonCatalog(false);
    }
  };

  return {
    ...opciones, rolIds, setRolIds, rolGlobalIds, setRolGlobalIds, selectedButtonIds, setSelectedButtonIds,
    buttonScope, tenantGlobales, usuarios, scopeLoading: ramaLoading || opciones.loading,
    catalogoLoading, savingButtonCatalog, deletingCatalogSlug, toggleScopeId, eliminarCatalogo, guardarCatalogoBotones,
  };
}
