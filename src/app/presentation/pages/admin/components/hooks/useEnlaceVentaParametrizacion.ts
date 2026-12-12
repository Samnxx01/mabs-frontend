import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { consultarEnlaceVentaConfig, guardarEnlaceVentaConfig, type CatalogosEnlaceVenta, type EnlaceVentaConfig } from '@/app/services/enlaceVentaConfigService';

const VACIO: EnlaceVentaConfig = { tipoPago: '', vigenciaAtribucionId: '', tipoProducto: '', metodoPago: '', monedaId: '', reglaContable: '' };

/** Selectores del formulario, en el orden en que se muestran. */
export const CAMPOS: { key: keyof EnlaceVentaConfig; catalogo: keyof CatalogosEnlaceVenta; label: string; required?: boolean }[] = [
  { key: 'tipoPago', catalogo: 'tiposPago', label: 'Tipo de pago' },
  { key: 'vigenciaAtribucionId', catalogo: 'vigencias', label: 'Vigencia del enlace', required: true },
  { key: 'tipoProducto', catalogo: 'tiposProducto', label: 'Tipo de producto' },
  { key: 'metodoPago', catalogo: 'metodosPago', label: 'Método de pago' },
  { key: 'monedaId', catalogo: 'monedas', label: 'Moneda', required: true },
  { key: 'reglaContable', catalogo: 'reglasContables', label: 'Regla contable' },
];

/**
 * Estado y acciones del modal que parametriza el enlace de ventas, con sus catálogos al día.
 * Con cambios sin guardar nunca se reemplaza la selección del usuario.
 * @param open Si el modal está abierto.
 * @param onOpenChange Abre o cierra el modal.
 * @returns Formulario, catálogos, banderas y acciones.
 */
export function useEnlaceVentaParametrizacion(open: boolean, onOpenChange: (open: boolean) => void) {
  const [dirty, setDirty] = useState(false);
  const [form, setForm] = useState<EnlaceVentaConfig>({ ...VACIO });
  const [catalogos, setCatalogos] = useState<CatalogosEnlaceVenta | null>(null);
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false);
  const [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const sucio = useRef(dirty);
  useEffect(() => { sucio.current = dirty; }, [dirty]);

  // Al abrir o recargar: reinicio durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, revision], () => {
    if (open) { setDirty(false); setLoading(true); setError(''); setCatalogos(null); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    let vigente = true;
    consultarEnlaceVentaConfig().then((data) => {
      if (vigente) { setCatalogos(data.catalogos); setForm({ ...VACIO, ...data.configuracion }); }
    }).catch((err: unknown) => {
      if (vigente) { const msg = err instanceof Error ? err.message : 'No fue posible cargar los datos.'; setError(msg); toast.error(msg); }
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [open, revision]);

  useParametrizacionRealtime(['enlace-ventas', 'metodos-pago'], () => setRevision((v) => v + 1), open && !saving, dirty);

  // Cambió una vigencia: se actualizan las opciones en silencio sin reemplazar lo que se esté eligiendo.
  useEventoRealtime('vigenciasAtribucion', () => {
    if (!open || saving || loading) return;
    void consultarEnlaceVentaConfig()
      .then((data) => {
        setCatalogos(data.catalogos);
        if (!sucio.current) setForm({ ...VACIO, ...data.configuracion });
      })
      .catch(() => undefined);
  });

  const invalido = !catalogos || CAMPOS.some(({ key, catalogo, required }) => (required && !form[key]) || (form[key] && !catalogos[catalogo].some((item) => item.valor === form[key])));

  const cambiar = (key: keyof EnlaceVentaConfig, valor: string) => {
    setDirty(true);
    setForm((prev) => ({ ...prev, [key]: valor }));
  };
  const recargar = () => setRevision((v) => v + 1);
  const guardar = async () => {
    if (invalido || saving) return;
    setSaving(true);
    try { await guardarEnlaceVentaConfig(form); toast.success('Parametrización del generador guardada.'); onOpenChange(false); }
    catch (err: unknown) { toast.error(err instanceof Error ? err.message : 'No fue posible guardar.'); }
    finally { setSaving(false); }
  };

  return { form, catalogos, loading, saving, error, invalido, cambiar, recargar, guardar };
}
