import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
  tenantDbService,
  type CronSyncHijosSettings,
} from '@/app/services/tenantDbService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '../hooks/useAjustarAlCambiar';

const DEFAULT_FORM: CronSyncHijosSettings = {
  limiteOperacionSegundos: 30,
  limiteCorridaMinutos: 10,
  limiteLatenciaNodeMs: 200,
  habilitado: false,
  cronExpresion: '0 3 * * *',
  incluirColeccionesAutoSync: false,
  habilitadoSubidaJerarquia: false,
  cronExpresionSubidaJerarquia: '0 4 * * *',
  modoSubidaJerarquia: 'incremental',
  origenesSubidaJerarquia: [],
  soloColeccionesSyncGuardadas: true,
  zonaHoraria: 'America/Bogota',
  actualizadoEl: null,
};

/** Completa con valores por defecto lo que la API no envíe. */
function mapApiToForm(d: CronSyncHijosSettings): CronSyncHijosSettings {
  return {
    limiteOperacionSegundos: d.limiteOperacionSegundos ?? 30,
    limiteCorridaMinutos: d.limiteCorridaMinutos ?? 10,
    limiteLatenciaNodeMs: d.limiteLatenciaNodeMs ?? 200,
    habilitado: d.habilitado,
    cronExpresion: d.cronExpresion,
    incluirColeccionesAutoSync: d.incluirColeccionesAutoSync,
    habilitadoSubidaJerarquia: d.habilitadoSubidaJerarquia ?? false,
    cronExpresionSubidaJerarquia: d.cronExpresionSubidaJerarquia ?? '0 4 * * *',
    modoSubidaJerarquia: d.modoSubidaJerarquia ?? 'incremental',
    origenesSubidaJerarquia: d.origenesSubidaJerarquia ?? [],
    soloColeccionesSyncGuardadas: d.soloColeccionesSyncGuardadas !== false,
    zonaHoraria: d.zonaHoraria || 'America/Bogota',
    actualizadoEl: d.actualizadoEl ?? null,
  };
}

/**
 * Estado, efectos y acciones de la configuración «Cronos sync hijos».
 * @param esSuperAdmin Solo con alcance tenantSuperAdmin se consulta y se guarda.
 * @returns Formulario, indicadores de carga y acción de guardado.
 */
export function useCronSyncHijos(esSuperAdmin: boolean) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CronSyncHijosSettings>(DEFAULT_FORM);
  // Último formulario recibido del servidor: sirve para saber si hay cambios sin guardar.
  const guardadoRef = useRef<CronSyncHijosSettings>(DEFAULT_FORM);
  // Sin una lectura correcta no se guarda: se sobrescribiría la configuración real con los valores por defecto.
  const leidoRef = useRef(false);
  // Cambia con cada guardado o lectura aplicada: una lectura en vivo anterior ya no sirve.
  const versionRef = useRef(0);

  /** Pinta lo que devolvió el servidor y lo toma como referencia sin cambios. */
  const aplicar = (datos: CronSyncHijosSettings) => {
    versionRef.current += 1;
    guardadoRef.current = datos;
    setForm(datos);
  };

  /** Lee la configuración; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback((): Promise<void> => {
    if (!esSuperAdmin) return Promise.resolve();
    return tenantDbService.obtenerCronSyncHijosSettings()
      .then((res) => {
        leidoRef.current = true;
        aplicar(mapApiToForm(res.data));
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'No se pudo cargar la configuración';
        toast.error(msg);
        aplicar(DEFAULT_FORM);
      })
      .finally(() => { setLoading(false); });
  }, [esSuperAdmin]);

  // Marca la carga durante el render; sin permiso no hay consulta ni indicador.
  useAjustarAlCambiar([esSuperAdmin], () => setLoading(esSuperAdmin), { incluirMontaje: true });
  useEffect(() => {
    void leer();
  }, [leer]);

  // Se cambió la programación en otra sesión: se actualiza solo si aquí no hay cambios pendientes.
  useEventoRealtime('tenantDb', () => {
    if (!esSuperAdmin) return;
    const version = versionRef.current;
    tenantDbService.obtenerCronSyncHijosSettings()
      .then((res) => {
        if (version !== versionRef.current) return;
        const nuevo = mapApiToForm(res.data);
        setForm((actual) => {
          if (JSON.stringify(actual) !== JSON.stringify(guardadoRef.current)) return actual;
          leidoRef.current = true;
          guardadoRef.current = nuevo;
          return nuevo;
        });
      })
      .catch(() => { /* se conserva el formulario visible */ });
  });

  const guardar = async () => {
    if (!esSuperAdmin) return;
    if (!leidoRef.current) {
      toast.warning('No se pudo leer la configuración actual; recarga la pestaña antes de guardar.');
      return;
    }
    const limites = [
      [form.limiteOperacionSegundos, 1, 300],
      [form.limiteCorridaMinutos, 1, 120],
      [form.limiteLatenciaNodeMs, 50, 5000],
    ];
    if (limites.some(([valor, min, max]) => !Number.isInteger(valor) || valor < min || valor > max)) {
      toast.warning('Revisa los l\u00edmites de copia: deben ser enteros dentro de los rangos indicados.');
      return;
    }
    setSaving(true);
    try {
      const res = await tenantDbService.guardarCronSyncHijosSettings({
        limiteOperacionSegundos: form.limiteOperacionSegundos,
        limiteCorridaMinutos: form.limiteCorridaMinutos,
        limiteLatenciaNodeMs: form.limiteLatenciaNodeMs,
        habilitado: form.habilitado,
        cronExpresion: form.cronExpresion.trim(),
        incluirColeccionesAutoSync: form.incluirColeccionesAutoSync,
        habilitadoSubidaJerarquia: form.habilitadoSubidaJerarquia,
        cronExpresionSubidaJerarquia: form.cronExpresionSubidaJerarquia.trim(),
        modoSubidaJerarquia: form.modoSubidaJerarquia,
        origenesSubidaJerarquia: form.origenesSubidaJerarquia,
        soloColeccionesSyncGuardadas: form.soloColeccionesSyncGuardadas,
        zonaHoraria: form.zonaHoraria,
      });
      toast.success(res.msg ?? 'Configuración guardada');
      aplicar(mapApiToForm(res.data));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return { loading, saving, form, setForm, guardar };
}
