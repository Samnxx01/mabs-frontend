import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  crearConfiguracionNomina,
  listarConfiguracionNomina,
  type ConfiguracionNomina,
  type CrearConfiguracionNominaPayload,
} from '@/app/services/nominaService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

/** Valores iniciales del formulario de nueva configuración. */
const EMPTY_CONFIG: CrearConfiguracionNominaPayload = {
  horasLaboralesMensuales: 220,
  porcentajeHoraExtraDiurna: 1.25,
  porcentajeHoraExtraNocturna: 1.75,
  porcentajeHoraExtraDomFestDiurna: 2.0,
  porcentajeHoraExtraDomFestNocturna: 2.5,
  porcentajeRecargoNocturno: 0.35,
  porcentajeRecargoDomFestDiurno: 0.75,
  porcentajeRecargoDomFestNocturno: 1.1,
  porcentajeSalud: 0.04,
  porcentajePension: 0.04,
  porcentajeFondoSolidaridad: 0,
  baseSeguridadSocialTipo: 'TOTAL_DEVENGADO',
  reglaRedondeo: 'HALF_UP',
  decimalesRedondeo: 2,
  vigenciaDesde: new Date().toISOString().slice(0, 10),
  vigenciaHasta: null,
  estado: true,
};

/** Configuración que rige: la primera activa y, si no hay, la primera registrada. */
const configActivaDe = (lista: ConfiguracionNomina[]): ConfiguracionNomina | null =>
  lista.find((c) => c.estado !== false) ?? lista[0] ?? null;

/**
 * Estado, efectos y acciones de ConfiguracionNominaPanel.
 * @param onConfigChange Avisa a la pantalla cuál es la configuración activa tras cada consulta.
 * @returns Lista de configuraciones, formulario de alta y acciones de carga y guardado.
 */
export function useConfiguracionNomina(onConfigChange?: (config: ConfiguracionNomina | null) => void) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lista, setLista] = useState<ConfiguracionNomina[]>([]);
  const [form, setForm] = useState<CrearConfiguracionNominaPayload>(EMPTY_CONFIG);

  /** Pinta la lista recibida y publica la activa. */
  const aplicar = (data: ConfiguracionNomina[]): void => {
    setLista(data);
    onConfigChange?.(configActivaDe(data));
  };

  /** Consulta la lista y publica la activa. */
  const consultar = async () => {
    aplicar(await listarConfiguracionNomina());
  };

  /** Carga con promesas (los setState quedan en callbacks) y apaga `loading`; quien llama lo enciende. */
  const cargarConAviso = (): Promise<void> => listarConfiguracionNomina()
    .then(aplicar)
    .catch((e: unknown) => {
      toast.error((e as { message?: string } | null)?.message || 'No se pudo cargar la configuración');
    })
    .finally(() => setLoading(false));

  const cargar = async () => {
    setLoading(true);
    await cargarConAviso();
  };

  useEffect(() => {
    // `loading` ya nace en true: al montar solo se pide la lista.
    void cargarConAviso();
    // Solo al montar: cargarConAviso cambia en cada render y reenviaría la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cambio hecho en otra sesión: se refresca la lista sin indicador de carga (desmontaría el panel)
  // ni tocar el formulario que el usuario esté diligenciando.
  useEventoRealtime('nomina', ({ scopes }) => {
    if (scopes && !scopes.includes('configuracion')) return;
    consultar().catch(() => { /* se conserva la lista visible */ });
  });

  const setNum = (field: keyof CrearConfiguracionNominaPayload, value: string) => {
    const n = value === '' ? 0 : Number(value);
    setForm((prev) => ({ ...prev, [field]: n }));
  };

  const guardar = async () => {
    setSaving(true);
    try {
      await crearConfiguracionNomina(form);
      toast.success('Configuración de nómina creada');
      await cargar();
      setForm(EMPTY_CONFIG);
    } catch (e: unknown) {
      toast.error((e as { message?: string } | null)?.message || 'Error al guardar configuración');
    } finally {
      setSaving(false);
    }
  };

  return { loading, saving, lista, form, setForm, setNum, cargar, guardar };
}
