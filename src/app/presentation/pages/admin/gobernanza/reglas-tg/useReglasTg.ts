import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { fetchPoliticasRuntimeCatalogo, type PoliticaRuntime } from '@/app/services/politicasRuntimeService';
import { GOBERNANZA_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import {
  actualizarReglaTg,
  crearReglaTg,
  desactivarReglaTg,
  eliminarReglaTg,
  listarReglasTg,
  listarTenantGlobalesTg,
  obtenerCatalogoTg,
  type CatalogoTg,
  type ReglaTg,
  type TenantGlobalOpcion,
} from './reglasTgApi';

export type ModoReglasTg = 'crear' | 'actualizar' | 'desactivar' | 'eliminar';

const mensajeDe = (error: unknown, porDefecto: string): string =>
  String((error as { message?: string } | null)?.message || porDefecto);

/** Estado y acciones de las reglas de TENANT GLOBAL. Independiente del flujo SA / DIOS. */
export function useReglasTg(modo: ModoReglasTg) {
  const [tenants, setTenants] = useState<TenantGlobalOpcion[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [reglas, setReglas] = useState<ReglaTg[]>([]);
  const [reglaId, setReglaId] = useState('');
  const [catalogo, setCatalogo] = useState<CatalogoTg | null>(null);
  const [politicas, setPoliticas] = useState<PoliticaRuntime[]>([]);
  const [vistaIds, setVistaIds] = useState<string[]>([]);
  const [accionIds, setAccionIds] = useState<string[]>([]);
  const [politicaIds, setPoliticaIds] = useState<string[]>([]);
  // Nace en true: el primer efecto siempre consulta los tenants globales al montar.
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  /** En modo crear: regla ya guardada del TG cuyos checks se precargaron (null = nada que precargar). */
  const [precarga, setPrecarga] = useState<{ vistas: number; acciones: number; politicas: number } | null>(null);

  const necesitaCatalogo = modo === 'crear' || modo === 'actualizar';
  const necesitaRegla = modo !== 'crear';
  const regla = useMemo(() => reglas.find((r) => r.xReglaId === reglaId) ?? null, [reglas, reglaId]);

  // Al cambiar de modo (necesitaCatalogo) se vuelve a consultar: se enciende el indicador durante el render.
  useAjustarAlCambiar([necesitaCatalogo], () => setCargando(true));

  useEffect(() => {
    let activo = true;
    void Promise.all([
      listarTenantGlobalesTg(),
      necesitaCatalogo
        ? fetchPoliticasRuntimeCatalogo({}).catch(() => [] as PoliticaRuntime[])
        : Promise.resolve([] as PoliticaRuntime[]),
    ])
      .then(([tgs, pols]) => {
        if (!activo) return;
        setTenants(tgs);
        setPoliticas(pols);
        if (tgs.length === 1) setTenantId(tgs[0].id);
      })
      .catch((e) => toast.error(mensajeDe(e, 'No se pudieron cargar los tenants globales.')))
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [necesitaCatalogo]);

  // Tenant elegido en el último render confirmado (declarado antes del efecto que pide las reglas).
  const tenantVigenteRef = useRef(tenantId);
  useEffect(() => { tenantVigenteRef.current = tenantId; }, [tenantId]);

  /** Lee las reglas del tenant y las vuelca en el estado (los `setState` ocurren al resolver la petición). */
  const aplicarReglasDe = useCallback((tg: string, conservar = ''): Promise<void> => listarReglasTg(tg).then((filas) => {
    // Una respuesta de otro tenant no puede pintar sus reglas bajo el elegido ahora.
    if (tg !== tenantVigenteRef.current) return;
    setReglas(filas);
    setReglaId((prev) => {
      const objetivo = conservar || prev;
      if (filas.some((r) => r.xReglaId === objetivo)) return objetivo;
      return filas.length === 1 ? filas[0].xReglaId : '';
    });
  }), []);

  const recargarReglas = useCallback(async (tg: string, conservar = ''): Promise<void> => {
    if (!tg || !necesitaRegla) { setReglas([]); return; }
    await aplicarReglasDe(tg, conservar);
  }, [necesitaRegla, aplicarReglasDe]);

  // Cambia el tenant global (o lo que define la carga): se reinicia la selección durante el render y
  // se enciende el indicador solo si hay tenant; el efecto de abajo consulta techo + reglas.
  useAjustarAlCambiar([tenantId, modo, necesitaCatalogo, recargarReglas], () => {
    setReglaId(''); setReglas([]); setCatalogo(null);
    setVistaIds([]); setAccionIds([]); setPoliticaIds([]); setPrecarga(null);
    if (tenantId) setCargando(true);
  });

  // Techo (vistas/acciones permitidas) + reglas del tenant global elegido.
  useEffect(() => {
    if (!tenantId) return undefined;
    let activo = true;
    void Promise.all([
      necesitaCatalogo ? obtenerCatalogoTg(tenantId) : Promise.resolve(null),
      // Sin necesidad de reglas el estado ya quedó vacío en el ajuste de arriba.
      necesitaRegla ? aplicarReglasDe(tenantId) : Promise.resolve(),
      // En "crear" las reglas no se listan en pantalla, pero se leen para precargar los checks.
      modo === 'crear' ? listarReglasTg(tenantId).catch(() => [] as ReglaTg[]) : Promise.resolve([] as ReglaTg[]),
    ])
      .then(([cat, , existentes]) => {
        if (!activo) return;
        setCatalogo(cat);
        if (modo !== 'crear' || !cat || !existentes.length) return;
        // Regla vigente del TG = la actualizada más recientemente; solo se marca lo que el techo todavía permite.
        const vigente = [...existentes].sort((a, b) => b.actualizadaEn.localeCompare(a.actualizadaEn))[0];
        const vistasPermitidas = new Set(cat.vistas.map((v) => v.id));
        const accionesPermitidas = new Set(cat.acciones.map((a) => a.id));
        const vistas = vigente.vistaIds.filter((id) => vistasPermitidas.has(id));
        const acciones = vigente.accionIds.filter((id) => accionesPermitidas.has(id));
        setVistaIds(vistas);
        setAccionIds(acciones);
        setPoliticaIds(vigente.politicaIds);
        setPrecarga({ vistas: vistas.length, acciones: acciones.length, politicas: vigente.politicaIds.length });
      })
      .catch((e) => toast.error(mensajeDe(e, 'No se pudo consultar el tenant global.')))
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [tenantId, modo, necesitaCatalogo, necesitaRegla, aplicarReglasDe]);

  // Al elegir la regla a actualizar se precargan sus vistas, acciones y políticas.
  useAjustarAlCambiar([modo, regla], () => {
    if (modo !== 'actualizar') return;
    setVistaIds(regla?.vistaIds ?? []);
    setAccionIds(regla?.accionIds ?? []);
    setPoliticaIds(regla?.politicaIds ?? []);
  });

  // Tiempo real: otra sesión cambió reglas → releer la lista sin mover al usuario de pantalla.
  useEffect(() => {
    if (!tenantId || !necesitaRegla) return undefined;
    const alCambiar = () => { void recargarReglas(tenantId).catch(() => undefined); };
    window.addEventListener(GOBERNANZA_BROWSER_EVENT, alCambiar);
    return () => window.removeEventListener(GOBERNANZA_BROWSER_EVENT, alCambiar);
  }, [tenantId, necesitaRegla, recargarReglas]);

  const alternar = (setter: (fn: (prev: string[]) => string[]) => void) => (id: string, marcado: boolean) =>
    setter((prev) => (marcado ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((x) => x !== id)));
  const marcarVista = alternar(setVistaIds);
  const marcarAccion = alternar(setAccionIds);
  const marcarPolitica = alternar(setPoliticaIds);

  const guardar = async (): Promise<void> => {
    if (!tenantId) { toast.error('Selecciona el tenant global.'); return; }
    if (modo !== 'crear' && !reglaId) { toast.error('Selecciona la regla del tenant global.'); return; }
    if (necesitaCatalogo && (!vistaIds.length || !accionIds.length)) {
      toast.error('Marca al menos una vista y una acción permitidas por el tenant padre.');
      return;
    }
    setGuardando(true);
    try {
      const cuerpo = { vistaIds, accionIds, politicaIds };
      const msg =
        modo === 'crear' ? await crearReglaTg(tenantId, cuerpo)
        : modo === 'actualizar' ? await actualizarReglaTg(reglaId, tenantId, cuerpo)
        : modo === 'desactivar' ? await desactivarReglaTg(reglaId)
        : await eliminarReglaTg(reglaId);
      toast.success(msg);
      await recargarReglas(tenantId, modo === 'actualizar' ? reglaId : '');
    } catch (e) {
      toast.error(mensajeDe(e, 'No se pudo completar la operación.'));
    } finally {
      setGuardando(false);
    }
  };

  // Un TG solo puede asignar las políticas de sus propias reglas (el servidor devuelve la lista permitida).
  const politicasVisibles = useMemo(() => {
    const permitidas = catalogo?.politicaIds;
    if (!permitidas) return politicas;
    const ids = new Set(permitidas);
    return politicas.filter((p) => ids.has(String(p._id || p.iud || '')));
  }, [politicas, catalogo?.politicaIds]);

  return {
    tenants, tenantId, setTenantId, reglas, reglaId, setReglaId, regla, catalogo, politicas: politicasVisibles,
    vistaIds, accionIds, politicaIds, marcarVista, marcarAccion, marcarPolitica, setVistaIds,
    cargando, guardando, guardar, necesitaCatalogo, necesitaRegla, precarga,
  };
}
