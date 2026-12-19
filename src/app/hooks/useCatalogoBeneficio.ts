import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { consultarCatalogoBeneficio, crearElementoBeneficio, actualizarElementoBeneficio, eliminarElementoBeneficio,
  type NombreCatalogoBeneficio, type CatalogoBeneficio, type ElementoBeneficio, type ElementoBeneficioForm } from '@/app/services/beneficioPipelineAService';

const SIN_DATOS: CatalogoBeneficio = { elementos: [], disponibles: [] };

/** Estado del submodal de un catálogo del beneficio; `alCambiar` avisa al formulario para refrescar sus opciones. */
export function useCatalogoBeneficio(catalogo: NombreCatalogoBeneficio, open: boolean, alCambiar: () => void) {
  const [datos, setDatos] = useState<CatalogoBeneficio>(SIN_DATOS);
  const [form, setForm] = useState<ElementoBeneficioForm | null>(null);
  const [esNuevo, setEsNuevo] = useState(false), [porEliminar, setPorEliminar] = useState<string | null>(null);
  const [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');

  const cargar = useCallback(async () => {
    setLoading(true); setError('');
    try { setDatos({ ...SIN_DATOS, ...await consultarCatalogoBeneficio(catalogo) }); }
    catch (err) { setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.'); }
    finally { setLoading(false); }
  }, [catalogo]);
  useEffect(() => { if (open) { setForm(null); setPorEliminar(null); void cargar(); } }, [open, cargar]);

  const escribir = async (accion: () => Promise<unknown>, mensaje: string) => {
    if (busy) return;
    setBusy(true);
    try { await accion(); toast.success(mensaje); setForm(null); setPorEliminar(null); await cargar(); alCambiar(); }
    catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo guardar.'); }
    finally { setBusy(false); }
  };

  return {
    datos, form, esNuevo, porEliminar, loading, busy, error, setPorEliminar,
    nuevo: () => { setEsNuevo(true); setForm({ codigo: datos.disponibles[0] || '', label: '', descripcion: '', orden: datos.elementos.length, activo: true }); },
    editar: ({ enUso: _enUso, ...elemento }: ElementoBeneficio) => { setEsNuevo(false); setForm(elemento); },
    cancelar: () => setForm(null),
    cambiar: <K extends keyof ElementoBeneficioForm>(key: K, value: ElementoBeneficioForm[K]) => setForm(prev => prev && { ...prev, [key]: value }),
    guardar: () => form && escribir(() => (esNuevo ? crearElementoBeneficio(catalogo, form) : actualizarElementoBeneficio(catalogo, form)), 'Catálogo guardado.'),
    eliminar: (codigo: string) => escribir(() => eliminarElementoBeneficio(catalogo, codigo), 'Elemento eliminado.'),
  };
}
