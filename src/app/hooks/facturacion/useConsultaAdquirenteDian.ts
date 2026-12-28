/**
 * Estado y acciones de «Consultar adquirente DIAN» en el formulario de facturación de servicios: consulta por tipo y
 * número de documento (una a la vez, con cancelación de la anterior), resultado con el tercero del catálogo y apertura del
 * alta del tercero (con los datos de la DIAN o manual). No guarda datos personales fuera del estado de la pantalla.
 * EN: Presenter of the DIAN acquirer lookup.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { consultarAdquirenteDian } from '@/app/services/facturacion/adquirenteDianService';
import type { TerceroAdmin } from '@/app/services/terceroService';
import { adminEntityId } from '@/app/utils/adminEntityId';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import {
  borradorTerceroDesdeDian, errorEntradaAdquirente, mensajeErrorAdquirente, type ResultadoAdquirenteDian,
} from '@/app/utils/facturacion/adquirenteDian';
import type { Adquirente } from '@/app/types/facturacionServicios';

/** Datos con que se abre el alta del tercero. EN: Third-party creation prefill. */
export type PrefillTercero = ReturnType<typeof borradorTerceroDesdeDian>;

/** Adquirente de la factura desde un tercero recién creado (misma forma que la búsqueda del catálogo). */
export const adquirenteDesdeTerceroAdmin = (t: TerceroAdmin): Adquirente => ({
  id: adminEntityId(t),
  nombre: t.razonSocial || t.nombreCompleto,
  documento: `${t.tipoDocumento} ${t.numeroDocumento}`,
  email: t.email,
});

/**
 * @param onSeleccion Recibe el adquirente confirmado para la factura.
 */
export function useConsultaAdquirenteDian(onSeleccion: (a: Adquirente) => void) {
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState('13');
  const [numero, setNumero] = useState('');
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAdquirenteDian | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Alta del tercero abierta con estos datos (null = cerrada). */
  const [alta, setAlta] = useState<PrefillTercero | null>(null);
  const controlador = useRef<AbortController | null>(null);

  // Al desmontar se cancela la consulta en curso.
  useEffect(() => () => controlador.current?.abort(), []);

  const consultar = useCallback(async () => {
    const invalido = errorEntradaAdquirente(tipo, numero);
    if (invalido) { setError(invalido); return; }
    controlador.current?.abort();
    const c = new AbortController();
    controlador.current = c;
    setCargando(true); setError(null); setResultado(null);
    try {
      const r = await consultarAdquirenteDian(tipo, numero.trim(), c.signal);
      if (!c.signal.aborted) setResultado(r);
    } catch (e: unknown) {
      if (c.signal.aborted) return;
      setError(mensajeErrorAdquirente((e as { codigo?: string })?.codigo, extractApiErrorMessage(e)));
    } finally {
      if (controlador.current === c) setCargando(false);
    }
  }, [tipo, numero]);

  /** Usa el tercero del catálogo que coincide con el documento consultado. */
  const usarExistente = useCallback(() => {
    const t = resultado?.terceroExistente;
    if (!t?.activo) return;
    onSeleccion({ id: t.id, nombre: t.nombre, documento: t.documento, email: t.email });
    setAbierto(false); setResultado(null); setNumero('');
  }, [resultado, onSeleccion]);

  /** Abre el alta con los datos de la DIAN (o solo el documento cuando no hubo respuesta: registro manual). */
  const registrar = useCallback(() => {
    const base = resultado ?? { tipoDocumento: tipo, numeroDocumento: numero.trim().replace(/[\s.]/g, ''), nombre: '', email: '' };
    setAlta(borradorTerceroDesdeDian({ ...base, nombre: resultado?.encontrado ? resultado.nombre : '', email: resultado?.encontrado ? resultado.email : '' }));
  }, [resultado, tipo, numero]);

  /** El alta terminó: el tercero nuevo queda seleccionado para la factura. */
  const terceroCreado = useCallback((t: TerceroAdmin) => {
    setAlta(null);
    onSeleccion(adquirenteDesdeTerceroAdmin(t));
    setAbierto(false); setResultado(null); setNumero('');
  }, [onSeleccion]);

  return {
    abierto, setAbierto, tipo, setTipo, numero, setNumero, cargando, resultado, error,
    consultar, usarExistente, registrar, alta, cerrarAlta: () => setAlta(null), terceroCreado,
  };
}
