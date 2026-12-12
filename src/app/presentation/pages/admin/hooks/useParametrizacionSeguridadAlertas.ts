import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { toast } from 'react-toastify';
import { seguridadAlertasService, type AlertasConfig, type NewRelicConfig, type SeguridadAlertasConfig } from '@/app/services/seguridadAlertasService';
import { IP_RE, CORREO_RE } from './parametrizacionSeguridadAlertasTipos';

/**
 * Estado, efectos y acciones de ParametrizacionSeguridadAlertas. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionSeguridadAlertas() {
  const [tiemposOpen, setTiemposOpen] = useState(false);

  const [ayudaOpen, setAyudaOpen] = useState(false);

  const [dirty, setDirty] = useState(false);

  const [errorCarga, setErrorCarga] = useState('');

  const [ventanas, setVentanas] = useState<Record<string, string>>({});

  const [config, setConfig] = useState<SeguridadAlertasConfig | null>(null);

  const [limites, setLimites] = useState<Record<string, string>>({});

  const [activos, setActivos] = useState<Record<string, boolean>>({});

  const [ips, setIps] = useState<string[]>([]);

  const [ipNueva, setIpNueva] = useState('');

  const [alertas, setAlertas] = useState<AlertasConfig | null>(null);

  const [newRelic, setNewRelic] = useState<NewRelicConfig | null>(null);

  const [correoNuevo, setCorreoNuevo] = useState('');

  const [cargando, setCargando] = useState(true);

  const [guardando, setGuardando] = useState(false);


  const aplicar = useCallback((data: SeguridadAlertasConfig) => {
    setConfig(data);
    setDirty(false);
    setErrorCarga('');
    setVentanas(Object.fromEntries(data.limitadores.map((l) => [l.clave, l.ventanaMinutos == null ? '' : String(l.ventanaMinutos)])));
    setLimites(Object.fromEntries(data.limitadores.map((l) => [l.clave, l.valor == null ? '' : String(l.valor)])));
    setActivos(Object.fromEntries(data.limitadores.map((l) => [l.clave, l.activo])));
    setIps(data.ipsExcluidas ?? []);
    setAlertas(data.alertas);
    setNewRelic(data.newRelic);
  }, []);


  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      aplicar(await seguridadAlertasService.obtener());
    } catch (error) {
      setErrorCarga((error as Error)?.message || 'No se pudo cargar la parametrizacion.');
      toast.error((error as Error)?.message || 'No se pudo cargar la parametrización de seguridad.');
    } finally {
      setCargando(false);
    }
  }, [aplicar]);


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
  }, [cargar]);


  useParametrizacionRealtime(['seguridad'], cargar, !guardando, dirty);

  const grupos = useMemo(() => {
    const porGrupo = new Map<string, NonNullable<typeof config>['limitadores']>();
    for (const l of config?.limitadores ?? []) porGrupo.set(l.grupo, [...(porGrupo.get(l.grupo) ?? []), l]);
    return [...porGrupo.entries()];
  }, [config]);


  const agregarCorreo = () => {
    const correo = correoNuevo.trim().toLowerCase();
    if (!correo || !alertas) return;
    if (!CORREO_RE.test(correo)) return toast.error('El correo no es válido.');
    if (alertas.correos.includes(correo)) return toast.info('Ese correo ya está en la lista.');
    setAlertas({ ...alertas, correos: [...alertas.correos, correo] });
    setCorreoNuevo('');
  };


  const agregarIp = () => {
    const ip = ipNueva.trim();
    if (!ip) return;
    if (!IP_RE.test(ip)) return toast.error('La IP no es válida.');
    if (ips.includes(ip)) return toast.info('Esa IP ya está en la lista.');
    setIps([...ips, ip]);
    setIpNueva('');
  };


  const guardar = async () => {
    if (!config || !alertas || !newRelic) return;
    const topes: Record<string, number | null> = {};
    const ventanasMinutos: Record<string, number | null> = {};
    for (const l of config.limitadores) {
      const raw = limites[l.clave]?.trim() || '';
      const plazo = ventanas[l.clave]?.trim() || '';
      const valor = raw ? Number(raw) : null;
      const ventana = plazo ? Number(plazo) : null;
      if ((valor != null && (!Number.isInteger(valor) || valor < config.limites.minimo || valor > config.limites.maximo)) || (activos[l.clave] && valor == null)) return toast.error(l.etiqueta + ': parametriza un tope valido.');
      if ((ventana != null && (!Number.isInteger(ventana) || ventana < 1 || ventana > 1440)) || (activos[l.clave] && ventana == null)) return toast.error(l.etiqueta + ': parametriza una ventana entre 1 y 1440 minutos.');
      topes[l.clave] = valor;
      ventanasMinutos[l.clave] = ventana;
    }
    setGuardando(true);
    try {
      aplicar(await seguridadAlertasService.guardar({ limitadores: topes, ventanasMinutos, limitadoresActivos: activos, ipsExcluidas: ips, alertas, newRelic }));
      toast.success('Parametrización de seguridad guardada.');
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo guardar la parametrización.');
    } finally {
      setGuardando(false);
    }
  };

  return {
    cargar,
    grupos,
    agregarCorreo,
    agregarIp,
    guardar,
    tiemposOpen,
    setTiemposOpen,
    ayudaOpen,
    setAyudaOpen,
    setDirty,
    errorCarga,
    ventanas,
    setVentanas,
    config,
    setConfig,
    limites,
    setLimites,
    activos,
    setActivos,
    ips,
    setIps,
    ipNueva,
    setIpNueva,
    alertas,
    setAlertas,
    newRelic,
    setNewRelic,
    correoNuevo,
    setCorreoNuevo,
    cargando,
    guardando,
  };
}
