import { useLecturaVigente } from '@/app/hooks/gobernanza/useLecturaVigente';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { fetchPoliticasRuntimeCatalogo, type PoliticaRuntime } from '@/app/services/politicasRuntimeService';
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
} from '@/app/services/gobernanza/reglasTgService';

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
  const [cargando, setCargando] = useState(false);
  const [cargandoTenants, setCargandoTenants] = useState(true);
  const [guardando, setGuardando] = useState(false);
  /** En modo crear: regla ya guardada del TG cuyos checks se precargaron (null = nada que precargar). */
  const [precarga, setPrecarga] = useState<{ vistas: number; acciones: number; politicas: number } | null>(null);

  const necesitaCatalogo = modo === 'crear' || modo === 'actualizar';
  const necesitaRegla = modo !== 'crear';
  const regla = useMemo(() => reglas.find((r) => r.xReglaId === reglaId) ?? null, [reglas, reglaId]);

  useEffect(() => {
    let activo = true;
    setCargandoTenants(true);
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
      .finally(() => { if (activo) setCargandoTenants(false); });
    return () => { activo = false; };
  }, [necesitaCatalogo]);

  const lecturaReglas = useLecturaVigente();
  const seleccion = useLecturaVigente();
  const recargarReglas = useCallback(async (tg: string, conservar = '') => {
    const vigente = lecturaReglas.iniciar();
    if (!tg || !necesitaRegla) { setReglas([]); return; }
    const filas = await listarReglasTg(tg);
    if (!vigente()) return;
    setReglas(filas);
    setReglaId((prev) => {
      const objetivo = conservar || prev;
      if (filas.some((r) => r.xReglaId === objetivo)) return objetivo;
      return filas.length === 1 ? filas[0].xReglaId : '';
    });
  }, [necesitaRegla, lecturaReglas]);

  // Cambia el tenant global: techo (vistas/acciones permitidas) + reglas del tenant.
  useEffect(() => {
    seleccion.invalidar();
    lecturaReglas.invalidar();
    setReglaId(''); setReglas([]); setCatalogo(null);
    setVistaIds([]); setAccionIds([]); setPoliticaIds([]); setPrecarga(null);
    if (!tenantId) { setCargando(false); return undefined; }
    let activo = true;
    setCargando(true);
    void Promise.all([
      necesitaCatalogo ? obtenerCatalogoTg(tenantId) : Promise.resolve(null),
      recargarReglas(tenantId),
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
      .catch((e) => { if (activo) toast.error(mensajeDe(e, 'No se pudo consultar el tenant global.')); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [tenantId, modo, necesitaCatalogo, recargarReglas, lecturaReglas, seleccion]);

  // Al elegir la regla a actualizar se precargan sus vistas, acciones y políticas.
  useEffect(() => {
    if (modo !== 'actualizar') return;
    setVistaIds(regla?.vistaIds ?? []);
    setAccionIds(regla?.accionIds ?? []);
    setPoliticaIds(regla?.politicaIds ?? []);
  }, [modo, regla]);

  // Tiempo real: otra sesión cambió reglas → releer la lista sin mover al usuario de pantalla.
  useGobernanzaRealtime(({ scopes }) => {
    if (tenantId && necesitaRegla && scopes.includes('reglas')) return recargarReglas(tenantId);
  });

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
    const mismaSeleccion = seleccion.actual();
    setGuardando(true);
    try {
      const cuerpo = { vistaIds, accionIds, politicaIds };
      const msg =
        modo === 'crear' ? await crearReglaTg(tenantId, cuerpo)
        : modo === 'actualizar' ? await actualizarReglaTg(reglaId, tenantId, cuerpo)
        : modo === 'desactivar' ? await desactivarReglaTg(reglaId)
        : await eliminarReglaTg(reglaId);
      toast.success(msg);
      if (mismaSeleccion()) await recargarReglas(tenantId, modo === 'actualizar' ? reglaId : '');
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
    cargando: cargando || cargandoTenants, guardando, guardar, necesitaCatalogo, necesitaRegla, precarga,
  };
}
