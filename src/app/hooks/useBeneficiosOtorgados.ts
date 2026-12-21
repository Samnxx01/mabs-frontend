import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { cancelarBeneficioOtorgado, consultarBeneficioPipelineA, consultarBeneficiosOtorgados, consultarVentasBeneficio,
  type VentasBeneficio, type ListaBeneficiosOtorgados, type ReglaBeneficioPipelineA, type CatalogosBeneficioPipelineA } from '@/app/services/beneficioPipelineAService';

export type ParametrosBeneficio = { regla: ReglaBeneficioPipelineA | null; catalogos: CatalogosBeneficioPipelineA };

/** Parámetros guardados del beneficio y carga paginada de sus beneficiarios; cada apertura empieza en la primera página. */
export function useBeneficiosOtorgados(open: boolean) {
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<ListaBeneficiosOtorgados | null>(null);
  const [parametros, setParametros] = useState<ParametrosBeneficio | null>(null);
  const [loading, setLoading] = useState(false), [error, setError] = useState(''), [errorParametros, setErrorParametros] = useState('');

  const [revision, setRevision] = useState(0);
  // Ventas ya consultadas, por beneficio; `ocupado` es el beneficio con una petición en curso.
  const [ventas, setVentas] = useState<Record<string, VentasBeneficio>>({});
  const [ocupado, setOcupado] = useState('');

  useEffect(() => { if (!open) { setPagina(1); setLista(null); setParametros(null); setVentas({}); } }, [open]);
  // Se lee lo guardado, no lo que esté sin guardar en el formulario.
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setErrorParametros('');
    consultarBeneficioPipelineA()
      .then(data => { if (vigente) setParametros(data); })
      .catch(err => { if (vigente) setErrorParametros(err instanceof Error ? err.message : 'No se pudieron cargar los parámetros.'); });
    return () => { vigente = false; };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setLoading(true); setError('');
    consultarBeneficiosOtorgados(pagina)
      .then(data => { if (vigente) setLista(data); })
      .catch(err => { if (vigente) { setLista(null); setError(err instanceof Error ? err.message : 'No se pudo cargar el listado.'); } })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, pagina, revision]);

  /** Muestra las ventas del beneficio o, si ya se ven, las oculta. */
  const alternarVentas = async (id: string) => {
    if (ocupado) return;
    if (ventas[id]) { setVentas(({ [id]: _oculta, ...resto }) => resto); return; }
    setOcupado(id);
    try {
      const detalle = await consultarVentasBeneficio(id);
      setVentas(previas => ({ ...previas, [id]: detalle }));
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudieron consultar las ventas.'); }
    finally { setOcupado(''); }
  };
  const cancelar = async (id: string) => {
    if (ocupado) return;
    setOcupado(id);
    try { await cancelarBeneficioOtorgado(id); toast.success('Beneficio cancelado. La membresía quedó inactiva.'); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo cancelar el beneficio.'); }
    // También tras un error: otro administrador pudo cancelarlo antes.
    finally { setOcupado(''); setRevision(v => v + 1); }
  };

  return { parametros, errorParametros, lista, loading, error, irAPagina: setPagina, ventas, ocupado, alternarVentas, cancelar };
}
