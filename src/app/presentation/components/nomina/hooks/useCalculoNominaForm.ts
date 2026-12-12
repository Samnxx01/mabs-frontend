import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { calcularNomina, obtenerConfiguracionActiva, simularNomina, type CalculoNominaPayload, type ResultadoCalculoNomina } from '@/app/services/nominaService';
import { ConceptoHoras } from './calculoNominaFormTipos';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

/** Conceptos de horas extra y recargo que el formulario pide, en su orden de presentación. */
const conceptosDeEntrada = (config: Awaited<ReturnType<typeof obtenerConfiguracionActiva>>): ConceptoHoras[] =>
  (config?.conceptos ?? [])
    .filter((c): c is ConceptoHoras =>
      c.activo !== false
      && Boolean(c.campoEntrada)
      && (c.categoria === 'HORA_EXTRA' || c.categoria === 'RECARGO'))
    .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));

/**
 * Estado, efectos y acciones de CalculoNominaForm. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useCalculoNominaForm() {
  const [loading, setLoading] = useState(false);

  const [loadingConceptos, setLoadingConceptos] = useState(true);

  const [resultado, setResultado] = useState<ResultadoCalculoNomina | null>(null);

  const [conceptosHoras, setConceptosHoras] = useState<ConceptoHoras[]>([]);

  const [activos, setActivos] = useState<Record<string, boolean>>({});

  const [horas, setHoras] = useState<Record<string, string>>({});


  const [sueldoBase, setSueldoBase] = useState('2000000');

  const [periodo, setPeriodo] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });

  const [horasOrdinarias, setHorasOrdinarias] = useState('');

  const [otrosIngresos, setOtrosIngresos] = useState('');

  const [otrosDescuentos, setOtrosDescuentos] = useState('');

  const [baseSSManual, setBaseSSManual] = useState('');

  const [empleadoId, setEmpleadoId] = useState('');


  const conceptosPorGrupo = useMemo(() => ({
    extra: conceptosHoras.filter((c) => c.categoria === 'HORA_EXTRA'),
    recargo: conceptosHoras.filter((c) => c.categoria === 'RECARGO'),
  }), [conceptosHoras]);


  /**
   * Consulta los conceptos con promesas (los setState quedan dentro de callbacks) y apaga `loadingConceptos`.
   * El indicador nace en true al montar y se vuelve a encender al cambiar el periodo (ajuste de abajo).
   */
  const consultarConceptos = (fechaRef?: string): Promise<void> => {
    const ref = fechaRef || periodo ? `${periodo}-01` : undefined;
    return obtenerConfiguracionActiva(ref)
      .then((config) => {
        setConceptosHoras(conceptosDeEntrada(config));
        setActivos({});
        setHoras({});
      })
      .catch((e: unknown) => {
        setConceptosHoras([]);
        toast.error((e as { message?: string } | null)?.message || 'No hay configuración activa para cargar conceptos');
      })
      .finally(() => setLoadingConceptos(false));
  };


  useEffect(() => {
    void consultarConceptos();
    // Solo al montar: consultarConceptos cambia en cada render y reenviaría la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  useAjustarAlCambiar([periodo], () => {
    if (periodo) setLoadingConceptos(true);
  });

  useEffect(() => {
    if (periodo) void consultarConceptos(`${periodo}-01`);
    // Solo cuando cambia el periodo: consultarConceptos cambia en cada render y reenviaría la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodo]);


  // Periodo vigente, para descartar respuestas en vivo que lleguen después de cambiarlo.
  const periodoRef = useRef(periodo);
  useEffect(() => { periodoRef.current = periodo; }); // refleja la última versión sin escribir el ref durante el render

  // Cambió la configuración de nómina: se actualizan los conceptos ofrecidos sin indicador de carga y
  // conservando lo que el usuario ya marcó y digitó.
  useEventoRealtime('nomina', ({ scopes }) => {
    if (scopes && !scopes.includes('configuracion')) return;
    const pedido = periodoRef.current;
    obtenerConfiguracionActiva(pedido ? `${pedido}-01` : undefined)
      .then((config) => {
        if (pedido === periodoRef.current) setConceptosHoras(conceptosDeEntrada(config));
      })
      .catch(() => { /* se conservan los conceptos visibles */ });
  });


  const armarPayload = (soloSimular: boolean): CalculoNominaPayload => {
    const payload: CalculoNominaPayload = {
      sueldoBaseMensual: Number(sueldoBase),
      periodoLiquidacion: periodo,
      soloSimular,
      conceptosHoras: {},
    };

    if (empleadoId.trim()) payload.empleadoGlobalId = empleadoId.trim();
    if (horasOrdinarias) payload.horasOrdinariasTrabajadas = Number(horasOrdinarias);
    if (otrosIngresos) payload.otrosIngresos = Number(otrosIngresos);
    if (otrosDescuentos) payload.otrosDescuentos = Number(otrosDescuentos);
    if (baseSSManual) payload.baseSeguridadSocialManual = Number(baseSSManual);

    for (const concepto of conceptosHoras) {
      if (!activos[concepto.codigo]) continue;
      const val = horas[concepto.codigo];
      if (val && Number(val) > 0) {
        payload.conceptosHoras![concepto.campoEntrada] = Number(val);
        payload.conceptosHoras![concepto.codigo] = Number(val);
      }
    }

    if (Object.keys(payload.conceptosHoras!).length === 0) {
      delete payload.conceptosHoras;
    }

    return payload;
  };


  const ejecutar = async (soloSimular: boolean) => {
    const sueldo = Number(sueldoBase);
    if (!Number.isFinite(sueldo) || sueldo <= 0) {
      toast.error('El sueldo base debe ser mayor a cero');
      return;
    }
    if (!periodo.trim()) {
      toast.error('Indique el periodo de liquidación');
      return;
    }

    setLoading(true);
    try {
      const payload = armarPayload(soloSimular);
      const data = soloSimular ? await simularNomina(payload) : await calcularNomina(payload);
      setResultado(data);
      toast.success(soloSimular ? 'Simulación completada' : 'Cálculo guardado');
    } catch (e: unknown) {
      toast.error((e as { message?: string } | null)?.message || 'Error en el cálculo');
      setResultado(null);
    } finally {
      setLoading(false);
    }
  };


  const toggleConcepto = (codigo: string, checked: boolean) => {
    setActivos((p) => ({ ...p, [codigo]: checked }));
    if (!checked) setHoras((p) => ({ ...p, [codigo]: '' }));
  };

  return {
    conceptosPorGrupo,
    ejecutar,
    toggleConcepto,
    loading,
    loadingConceptos,
    resultado,
    conceptosHoras,
    activos,
    horas,
    setHoras,
    sueldoBase,
    setSueldoBase,
    periodo,
    setPeriodo,
    horasOrdinarias,
    setHorasOrdinarias,
    otrosIngresos,
    setOtrosIngresos,
    otrosDescuentos,
    setOtrosDescuentos,
    baseSSManual,
    setBaseSSManual,
    empleadoId,
    setEmpleadoId,
  };
}
