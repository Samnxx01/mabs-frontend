import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { consultarEnlaceVentaConfig, guardarEnlaceVentaConfig, type CatalogosEnlaceVenta, type EnlaceVentaConfig } from '@/app/services/enlaceVentaConfigService';
const VACIO: EnlaceVentaConfig = { tipoPago: '', vigenciaAtribucionId: '', tipoProducto: '', metodoPago: '', metodosPago: [], monedaId: '', reglaContable: '', rolesCorporativosIds: [] };
export const CAMPOS: { key: Exclude<keyof EnlaceVentaConfig, 'metodosPago' | 'rolesCorporativosIds'>; catalogo: keyof CatalogosEnlaceVenta; label: string; required?: boolean }[] = [
  { key: 'vigenciaAtribucionId', catalogo: 'vigencias', label: 'Vigencia del enlace', required: true },
  { key: 'tipoProducto', catalogo: 'tiposProducto', label: 'Tipo de producto' },
  { key: 'metodoPago', catalogo: 'metodosPago', label: 'Método de pago' },
  { key: 'monedaId', catalogo: 'monedas', label: 'Moneda', required: true },
  { key: 'reglaContable', catalogo: 'reglasContables', label: 'Regla contable' },
];

export function useEnlaceVentaParametrizacion(open: boolean, onOpenChange: (open: boolean) => void) {
  const [dirty, setDirty] = useState(false);
  const [form, setForm] = useState<EnlaceVentaConfig>({ ...VACIO });
  const [catalogos, setCatalogos] = useState<CatalogosEnlaceVenta | null>(null);
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false);
  const [error, setError] = useState(''), [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    setDirty(false);
    setLoading(true); setError(''); setCatalogos(null);
    consultarEnlaceVentaConfig().then((data) => {
      if (vigente) { setCatalogos(data.catalogos); setForm({ ...VACIO, ...data.configuracion }); }
    }).catch((err: unknown) => {
      if (vigente) { const msg = err instanceof Error ? err.message : 'No fue posible cargar los datos.'; setError(msg); toast.error(msg); }
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, revision]);
  useParametrizacionRealtime(['enlace-ventas', 'metodos-pago'], () => setRevision((v) => v + 1), open && !saving, dirty);
  const invalido = !catalogos || CAMPOS.some(({ key, catalogo, required }) => key !== 'metodoPago' && ((required && !form[key]) || (form[key] && !catalogos[catalogo].some((item) => item.valor === form[key]))))
    || form.metodosPago.some(codigo => !catalogos?.metodosPago.some(item => item.valor === codigo));
  const guardar = async () => {
    if (invalido || saving) return;
    setSaving(true);
    try { await guardarEnlaceVentaConfig(form); toast.success('Parametrización del generador guardada.'); onOpenChange(false); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'No fue posible guardar.'); }
    finally { setSaving(false); }
  };
  const cambiarCampo = (key: Exclude<keyof EnlaceVentaConfig, 'metodosPago' | 'rolesCorporativosIds'>, value: string) => {
    setDirty(true); setForm(prev => ({ ...prev, [key]: value === '__vacio__' ? '' : value }));
  };
  const cambiarMetodos = (metodosPago: string[]) => {
    setDirty(true); setForm(prev => ({ ...prev, metodosPago, metodoPago: metodosPago.length === 1 ? metodosPago[0] : '' }));
  };
  const alternarMetodo = (codigo: string, checked: boolean) => cambiarMetodos(checked
    ? [...new Set([...form.metodosPago, codigo])] : form.metodosPago.filter(value => value !== codigo));
  const alternarRol = (id: string, checked: boolean) => {
    setDirty(true); setForm(prev => ({ ...prev, rolesCorporativosIds: checked
      ? [...new Set([...prev.rolesCorporativosIds, id])] : prev.rolesCorporativosIds.filter(value => value !== id) }));
  };
  return { alternarRol, form, catalogos, loading, saving, error, invalido, guardar, cambiarCampo, cambiarMetodos, alternarMetodo,
    recargar: () => setRevision(v => v + 1) };
}
