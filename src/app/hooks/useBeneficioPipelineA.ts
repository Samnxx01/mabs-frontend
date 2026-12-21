import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { consultarBeneficioPipelineA, guardarBeneficioPipelineA, consultarExistentesBeneficioPipelineA, confirmarBeneficioPipelineA,
  type ReglaBeneficioPipelineA, type CatalogosBeneficioPipelineA, type LecturaBeneficio } from '@/app/services/beneficioPipelineAService';
const VACIO: ReglaBeneficioPipelineA = { codigo: '', nombre: 'Activación por referidos', activo: false, meta: 2,
  alcance: '', condiciones: ['PAGADOS'], efectos: ['CONTAR_VINCULADOS'], duracionHoras: 720, maxRenovaciones: null, montoMinimoVentas: null };
/** Valor con el que se propone la meta de ventas al marcar el efecto. */
const MONTO_VENTAS_SUGERIDO = 150000;
const SIN_CATALOGOS: CatalogosBeneficioPipelineA = { pipelines: [], condiciones: [], efectos: [], niveles: [] };
export function useBeneficioPipelineA(open: boolean) {
  const [form, setForm] = useState<ReglaBeneficioPipelineA>({ ...VACIO });
  const [recibidos, setCatalogos] = useState<CatalogosBeneficioPipelineA>(SIN_CATALOGOS);
  // Una lista que el backend no envíe queda vacía en lugar de romper la página.
  const catalogos: CatalogosBeneficioPipelineA = { ...SIN_CATALOGOS, ...recibidos };
  const [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [dirty, setDirty] = useState(false);
  const [configurado, setConfigurado] = useState(false), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  // Pipeline cuyos efectos se están viendo; cambiar de vista no modifica la regla.
  const [vista, setVista] = useState('');
  const [lectura, setLectura] = useState<LecturaBeneficio | null>(null);
  const [resultado, setResultado] = useState<{ evaluados: number; otorgados: number } | null>(null);
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setLoading(true); setError(''); setDirty(false); setLectura(null); setResultado(null);
    consultarBeneficioPipelineA().then(data => {
      if (!vigente) return;
      const listas = { ...SIN_CATALOGOS, ...data.catalogos };
      const gen1 = listas.niveles.find(nivel => nivel.generacion === 1)?.id || '';
      const pipelineA = listas.pipelines.find(p => p.nombre === 'PIPELINE_A')?.id || '';
      setCatalogos(listas); setConfigurado(Boolean(data.regla));
      setVista(data.regla?.codigo || pipelineA);
      setForm(data.regla ? { ...data.regla, condiciones: data.regla.condiciones || [], efectos: data.regla.efectos || [], maxRenovaciones: data.regla.maxRenovaciones ?? null, montoMinimoVentas: data.regla.montoMinimoVentas ?? null }
        : { ...VACIO, codigo: pipelineA, alcance: gen1 });
    })
      .catch(err => { if (vigente) setError(err instanceof Error ? err.message : 'No se pudo cargar el beneficio.'); })
      .finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, revision]);
  const cambiar = <K extends keyof ReglaBeneficioPipelineA>(key: K, value: ReglaBeneficioPipelineA[K]) => {
    setForm(prev => ({ ...prev, [key]: value })); setDirty(true); setLectura(null); setResultado(null);
  };
  const alternar = (campo: 'condiciones' | 'efectos', codigo: string, marcado: boolean) => {
    const resto = form[campo].filter(c => c !== codigo);
    cambiar(campo, marcado ? [...resto, codigo] : resto);
    if (marcado && codigo === 'META_VENTAS' && form.montoMinimoVentas === null) cambiar('montoMinimoVentas', MONTO_VENTAS_SUGERIDO);
  };
  const verPipeline = (id: string) => {
    setVista(id);
    // Si la regla no tiene un pipeline vigente, el elegido pasa a ser el suyo.
    if (!catalogos.pipelines.some(p => p.id === form.codigo)) cambiar('codigo', id);
  };
  // Refresca solo las listas, sin descartar lo que se esté editando; desmarca opciones que ya no existen.
  const refrescarCatalogos = async () => {
    try {
      const data = await consultarBeneficioPipelineA();
      const listas = { ...SIN_CATALOGOS, ...data.catalogos };
      setCatalogos(listas);
      const vigentes = (codigos: string[], opciones: { codigo: string }[]) => codigos.filter(c => opciones.some(o => o.codigo === c));
      setForm(prev => ({ ...prev, condiciones: vigentes(prev.condiciones, listas.condiciones), efectos: vigentes(prev.efectos, listas.efectos) }));
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo actualizar el catálogo.'); }
  };
  const topeValido = !form.efectos.includes('REPETIR_AL_VENCER') || form.maxRenovaciones === null
    || (Number.isInteger(form.maxRenovaciones) && form.maxRenovaciones >= 1 && form.maxRenovaciones <= 1000);
  const montoValido = !form.efectos.includes('META_VENTAS')
    || (Number.isInteger(form.montoMinimoVentas) && Number(form.montoMinimoVentas) >= 1 && Number(form.montoMinimoVentas) <= 1e12);
  const completo = Boolean(topeValido && montoValido && form.nombre.trim() && form.alcance && form.condiciones.length && catalogos.pipelines.some(p => p.id === form.codigo));
  const guardar = async () => {
    if (busy) return;
    setBusy(true);
    try { await guardarBeneficioPipelineA(form); setDirty(false); setConfigurado(true); setLectura(null); setResultado(null); toast.success('Beneficio guardado.'); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar.'); }
    finally { setBusy(false); }
  };
  const consultarExistentes = async (pagina = 1) => {
    if (busy || dirty || !configurado || !form.activo) return;
    setBusy(true);
    try {
      setResultado(null);
      const nueva = await consultarExistentesBeneficioPipelineA(pagina);
      setLectura(nueva);
      const avisos = nueva.filas.filter(fila => fila.alerta).length;
      if (avisos) toast.warning(avisos === 1 ? 'Hay 1 aviso de renovaciones en esta consulta.' : `Hay ${avisos} avisos de renovaciones en esta consulta.`);
    }
    catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo consultar.'); }
    finally { setBusy(false); }
  };
  const porActivar = lectura?.filas.filter(fila => fila.elegible) || [];
  const confirmar = async () => {
    if (busy || dirty || !lectura || !porActivar.length) return;
    setBusy(true);
    try {
      const activadas = await confirmarBeneficioPipelineA(porActivar.map(fila => fila.usuarioId));
      setResultado(activadas);
      const aviso = `Membresías activadas por beneficio: ${activadas.otorgados} de ${activadas.evaluados}.`;
      if (activadas.otorgados) toast.success(aviso); else toast.warning(aviso);
      // Los activados salen de la lista: se vuelve a leer la misma página; si falla, se retira la lectura anterior.
      setLectura(await consultarExistentesBeneficioPipelineA(lectura.pagina).catch(() => null));
    }
    catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo activar.'); }
    finally { setBusy(false); }
  };
  const cancelarLectura = () => { setLectura(null); setResultado(null); };
  return { vista, verPipeline, form, catalogos, completo, loading, busy, dirty, configurado, error, lectura, porActivar, resultado, cambiar, alternar, guardar,
    consultarExistentes, confirmar, cancelarLectura, refrescarCatalogos, recargar: () => setRevision(v => v + 1) };
}
