import { useEffect, useState } from 'react';
import { consultarBeneficioPipelineA, consultarBeneficiosOtorgados,
  type ListaBeneficiosOtorgados, type ReglaBeneficioPipelineA, type CatalogosBeneficioPipelineA } from '@/app/services/beneficioPipelineAService';

export type ParametrosBeneficio = { regla: ReglaBeneficioPipelineA | null; catalogos: CatalogosBeneficioPipelineA };

/** Parámetros guardados del beneficio y carga paginada de sus beneficiarios; cada apertura empieza en la primera página. */
export function useBeneficiosOtorgados(open: boolean) {
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<ListaBeneficiosOtorgados | null>(null);
  const [parametros, setParametros] = useState<ParametrosBeneficio | null>(null);
  const [loading, setLoading] = useState(false), [error, setError] = useState(''), [errorParametros, setErrorParametros] = useState('');

  useEffect(() => { if (!open) { setPagina(1); setLista(null); setParametros(null); } }, [open]);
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
  }, [open, pagina]);

  return { parametros, errorParametros, lista, loading, error, irAPagina: setPagina };
}
