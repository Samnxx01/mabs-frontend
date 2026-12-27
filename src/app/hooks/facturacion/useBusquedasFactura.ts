/** Lecturas de la pantalla de emisión: adquirentes, conceptos activos y medios de pago. Descarta respuestas obsoletas. */
import { useEffect, useState } from 'react';
import { useDebouncedValue } from '@/app/hooks/compras/useDebouncedValue';
import { listarConceptosFacturacion } from '@/app/services/facturacion/conceptoFacturacionService';
import metodoPagoService from '@/app/services/metodoPagoService';
import terceroService from '@/app/services/terceroService';
import { adminEntityId } from '@/app/utils/adminEntityId';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import { LIMITES_CONCEPTO } from '@/app/utils/facturacionServicios';
import type { Adquirente, ConceptoFacturacion } from '@/app/types/facturacionServicios';

interface Resultado<T> { clave: string | null; datos: T[]; error: string | null }

/** Consulta por clave; `clave` null no consulta. */
function useConsulta<T>(clave: string | null, consultar: (clave: string) => Promise<T[]>) {
  const [resultado, setResultado] = useState<Resultado<T>>({ clave: null, datos: [], error: null });
  useEffect(() => {
    if (clave === null) return undefined;
    let activo = true;
    consultar(clave)
      .then((datos) => { if (activo) setResultado({ clave, datos, error: null }); })
      .catch((e: unknown) => { if (activo) setResultado({ clave, datos: [], error: extractApiErrorMessage(e) }); });
    return () => { activo = false; };
    // `consultar` es una función de módulo estable.
  }, [clave, consultar]);
  const vigente = clave !== null && resultado.clave === clave;
  return { datos: vigente ? resultado.datos : [], error: vigente ? resultado.error : null, cargando: clave !== null && !vigente };
}

const buscarAdquirentes = async (q: string): Promise<Adquirente[]> => {
  const { data } = await terceroService.listarAdminPaginado({ q, estado: 'true', page: 1, limit: 20 });
  return data.map((t) => ({
    id: adminEntityId(t),
    nombre: t.razonSocial || t.nombreCompleto,
    documento: `${t.tipoDocumento} ${t.numeroDocumento}`,
    email: t.email,
  }));
};

const buscarConceptos = async (q: string): Promise<ConceptoFacturacion[]> =>
  (await listarConceptosFacturacion({ page: 1, limit: 50, q, activo: true })).data;

const listarMedios = async (): Promise<Array<{ valor: string; etiqueta: string }>> =>
  (await metodoPagoService.listarPadres())
    .filter((m) => m.estado !== false)
    .map((m) => ({ valor: adminEntityId(m), etiqueta: m.nombreMetodoPago }));

export function useBusquedaAdquirente() {
  const [texto, setTexto] = useState('');
  const q = useDebouncedValue(texto.trim());
  const consulta = useConsulta(q.length >= 2 ? q : null, buscarAdquirentes);
  return { texto, setTexto, ...consulta };
}

export function useBusquedaConceptos() {
  const [texto, setTexto] = useState('');
  const q = useDebouncedValue(texto.trim().slice(0, LIMITES_CONCEPTO.busqueda));
  const consulta = useConsulta(q, buscarConceptos);
  return { texto, setTexto, ...consulta };
}

export const useMediosPago = () => useConsulta('activos', listarMedios);
