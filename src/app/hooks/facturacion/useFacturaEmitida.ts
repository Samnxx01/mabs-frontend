/** Seguimiento DIAN de la factura recién emitida: historial, estado vigente, XML y (re)transmisión. */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  descargarArchivoTrazabilidad, listarTrazabilidadPorFactura, reenviarTransmisionDian, type DianTrazabilidadEvento,
} from '@/app/services/dianService';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import type { FacturaEmitida } from '@/app/types/facturacionServicios';

const masReciente = (a: DianTrazabilidadEvento, b: DianTrazabilidadEvento): number => Date.parse(b.createdAt) - Date.parse(a.createdAt);

export function useFacturaEmitida(factura: FacturaEmitida) {
  const [eventos, setEventos] = useState<DianTrazabilidadEvento[]>([]);
  const [estadoReenvio, setEstadoReenvio] = useState('');
  const [version, setVersion] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enVuelo = useRef(false);

  useEffect(() => {
    let activo = true;
    listarTrazabilidadPorFactura(factura.id)
      .then((res) => {
        if (!activo) return;
        setEventos([...(Array.isArray(res?.data) ? res.data : [])].sort(masReciente));
        setError(null);
      })
      .catch((e: unknown) => { if (activo) setError(extractApiErrorMessage(e)); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [factura.id, version]);

  const actualizar = useCallback(() => { setCargando(true); setVersion((v) => v + 1); }, []);

  const ejecutar = useCallback(async (accion: () => Promise<void>) => {
    if (enVuelo.current) return;
    enVuelo.current = true;
    setOcupado(true);
    setError(null);
    try {
      await accion();
    } catch (e) {
      setError(extractApiErrorMessage(e));
    } finally {
      enVuelo.current = false;
      setOcupado(false);
    }
  }, []);

  const transmitir = useCallback(() => ejecutar(async () => {
    const res = await reenviarTransmisionDian(factura.id);
    setEstadoReenvio(res?.data?.transmission?.status ?? '');
    actualizar();
  }), [ejecutar, factura.id, actualizar]);

  const conArchivo = eventos.find((e) => e.archivosDisponibles);
  const descargarXml = useCallback(() => ejecutar(async () => {
    if (!conArchivo) return;
    const url = URL.createObjectURL(await descargarArchivoTrazabilidad(conArchivo.iud, 'xml'));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `factura-${(factura.numero || 'electronica').replace(/[^a-zA-Z0-9_-]/g, '_')}.xml`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }), [ejecutar, conArchivo, factura.numero]);

  // El historial manda sobre la respuesta de la emisión, que es anterior a la transmisión.
  const estado = eventos.find((e) => e.estadoNuevo)?.estadoNuevo || estadoReenvio || factura.estadoTransmision;

  return { eventos, estado, hayXml: Boolean(conArchivo), cargando, ocupado, error, actualizar, transmitir, descargarXml };
}
