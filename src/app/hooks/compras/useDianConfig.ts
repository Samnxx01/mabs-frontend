/**
 * Hook de la pantalla "Configuración DIAN" (§12.3 punto 5). Carga diferida: pensado para montarse solo cuando la
 * pestaña/ruta se abre (`habilitado`). Guardar crea una NUEVA versión y es contable: sin optimismo, con botón
 * bloqueado ("guardando") hasta la respuesta e idempotencyKey generada por el service.
 *
 * El borrador (`form`) se sincroniza con el servidor solo mientras no tenga cambios sin guardar; si otra sesión guarda
 * una versión mientras se edita, se avisa (`cambioRemoto`) y NO se pisa lo escrito.
 * EN: DIAN configuration hook (lazy, non-optimistic save, remote-change guard).
 *
 * Services y momento de llamada (services/compras/dianConfigService.ts):
 * - obtenerConfigDian y listarAlertas: al montar si `habilitado`; listarVersiones(50): solo si además `cargarHistorial`.
 * - validarNumeroResolucion y guardarConfigDian: por acción del usuario.
 * Dependencias de recarga: clave de caché, habilitación y marca de obsoleta (hooks/compras/useConsultaCache.ts), TTL 5 min.
 * Estados que entrega: cargando, errorCarga, form, sucio, cambioRemoto, guardando, error, exito, alertas, versiones,
 * cargandoVersiones y resultadoNumero. Los errores de carga de alertas y versiones NO se exponen.
 * Limpieza al desmontar: useConsultaCache libera la clave (cancela la petición en vuelo si nadie más la espera).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  crearConfigVacia, crearResolucionVacia, guardarConfigDian, listarAlertas, listarVersiones, obtenerConfigDian, validarConfigLocal,
  validarNumeroResolucion,
  type AlertaResolucion, type ConfigDianCargada, type ConfigDianForm, type ResolucionForm, type ResultadoNumero, type VersionVista,
} from '@/app/services/compras/dianConfigService';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { CLAVES_COMPRAS, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import { useConsultaCache } from './useConsultaCache';
import { leerCertificadoDian } from '@/app/services/compras/certificadoDianArchivo';

const TTL_DIAN_MS = 5 * 60_000;

/**
 * @param habilitado `false` pospone toda carga (lazy).
 * @param cargarHistorial `true` solo cuando la pestaña de historial está abierta (el historial se pide bajo demanda).
 */
export function useDianConfig(habilitado = true, cargarHistorial = false) {
  const config = useConsultaCache<ConfigDianCargada>(CLAVES_COMPRAS.dianConfig, (s) => obtenerConfigDian(s), { habilitado, ttlMs: TTL_DIAN_MS });
  const alertas = useConsultaCache<AlertaResolucion[]>(CLAVES_COMPRAS.dianAlertas, (s) => listarAlertas(s), { habilitado, ttlMs: TTL_DIAN_MS });
  const versiones = useConsultaCache<VersionVista[]>(`${CLAVES_COMPRAS.dianVersiones}`, (s) => listarVersiones(50, s), { habilitado: habilitado && cargarHistorial, ttlMs: TTL_DIAN_MS });

  const [form, setForm] = useState<ConfigDianForm>(crearConfigVacia);
  const [sucio, setSucio] = useState(false);
  const [cambioRemoto, setCambioRemoto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [exito, setExito] = useState('');
  const [leyendoCertificado, setLeyendoCertificado] = useState(false);
  const [archivoSeleccionado, setArchivoSeleccionado] = useState('');
  const lecturaCertificado = useRef(0);
  useEffect(() => () => { lecturaCertificado.current += 1; }, []);
  const sucioRef = useRef(false);
  // Último valor de `sucio`, guardado en un efecto declarado antes que el de sincronización.
  useEffect(() => { sucioRef.current = sucio; });

  // Sincroniza el borrador con lo que llegó del servidor, salvo que haya ediciones sin guardar.
  useEffect(() => {
    if (!config.data) return;
    if (sucioRef.current) { setCambioRemoto(true); return; }
    setForm(config.data.form);
  }, [config.data]);

  /** Edita el borrador con una función pura. */
  const editar = useCallback((fn: (f: ConfigDianForm) => ConfigDianForm) => { setForm(fn); setSucio(true); setExito(''); }, []);
  const agregarResolucion = useCallback(() => editar((f) => ({ ...f, resoluciones: [...f.resoluciones, crearResolucionVacia()] })), [editar]);
  const quitarResolucion = useCallback((i: number) => editar((f) => ({ ...f, resoluciones: f.resoluciones.filter((_, n) => n !== i) })), [editar]);
  const editarResolucion = useCallback((i: number, cambios: Partial<ResolucionForm>) => editar((f) => ({ ...f, resoluciones: f.resoluciones.map((r, n) => (n === i ? { ...r, ...cambios } : r)) })), [editar]);

  /** Descarta ediciones y recarga la versión vigente. */
  const descartar = useCallback(() => {
    lecturaCertificado.current += 1; setLeyendoCertificado(false); setArchivoSeleccionado('');
    setSucio(false); setCambioRemoto(false); setError(null);
    if (config.data) setForm(config.data.form);
    void config.recargar();
  }, [config]);

  /** Una lectura tardía no restaura un archivo descartado ni modifica una pantalla desmontada. */
  const cargarCertificado = useCallback(async (file?: File) => {
    if (!file) return;
    const propio = ++lecturaCertificado.current; setLeyendoCertificado(true); setError(null);
    try {
      const leido = await leerCertificadoDian(file);
      if (propio !== lecturaCertificado.current) return;
      editar((f) => ({ ...f, certificado: { ...f.certificado, ...leido, clave: '', vence: '', huella: '' } }));
      setArchivoSeleccionado(file.name);
    } catch (e) { if (propio === lecturaCertificado.current) setError(traducirErrorCompras(e)); }
    finally { if (propio === lecturaCertificado.current) setLeyendoCertificado(false); }
  }, [editar]);
  /** Cancela únicamente el reemplazo del borrador, conservando el certificado configurado. */
  const cancelarCertificado = useCallback(() => {
    lecturaCertificado.current += 1; setLeyendoCertificado(false); setArchivoSeleccionado('');
    editar((f) => ({ ...f, certificado: config.data?.form.certificado || crearConfigVacia().certificado }));
  }, [editar, config.data]);

  const erroresLocales = useMemo(() => validarConfigLocal(form), [form]);

  /** Guarda una nueva versión. SIN optimismo. */
  const guardar = useCallback(async (): Promise<boolean> => {
    if (guardando || leyendoCertificado) return false;
    if (archivoSeleccionado && !form.certificado.clave) { setError(new ErrorCompras('Escribe la contraseña del certificado seleccionado.')); return false; }
    if (erroresLocales.length) { setError(new ErrorCompras(erroresLocales[0], { errores: erroresLocales.map((m) => ({ codigo: 'LOCAL', mensaje: m })) })); return false; }
    setGuardando(true); setError(null); setExito('');
    try {
      const guardada = await guardarConfigDian(form);
      setForm(guardada); setSucio(false); setCambioRemoto(false); setArchivoSeleccionado('');
      setExito(`Configuración activa guardada. Revisión ${guardada.version ?? ''}.`);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.dianTodo);
      return true;
    } catch (e) {
      setError(traducirErrorCompras(e));
      return false;
    } finally { setGuardando(false); }
  }, [guardando, leyendoCertificado, archivoSeleccionado, erroresLocales, form]);

  const [resultadoNumero, setResultadoNumero] = useState<ResultadoNumero | null>(null);
  /** Prueba un número contra la resolución de un tipo de documento (solo lectura). */
  const probarNumero = useCallback(async (tipoDocumento: string, numero: number): Promise<void> => {
    setError(null);
    try { setResultadoNumero(await validarNumeroResolucion(tipoDocumento, numero)); } catch (e) { setError(traducirErrorCompras(e)); }
  }, []);

  return {
    existe: config.data?.existe ?? false, cargando: config.cargando, errorCarga: config.error,
    form, sucio, cambioRemoto, guardando, error, exito, erroresLocales,
    editar, agregarResolucion, quitarResolucion, editarResolucion, guardar, descartar,
    alertas: alertas.data ?? [], versiones: versiones.data ?? [], cargandoVersiones: versiones.cargando,
    resultadoNumero, probarNumero,
    leyendoCertificado, archivoSeleccionado, cargarCertificado, cancelarCertificado,
  };
}
