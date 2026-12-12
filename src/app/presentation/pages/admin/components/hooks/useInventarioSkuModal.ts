// Estado y cálculos del modal de SKU de inventario.
import { generarCodigoBarrasDesdeSkú, normalizarCodigoBarrasAlfanumerico } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';
import productosService, { type ProductoPrecioHistorialItem } from '@/app/services/productosService';
import type { SkuForm } from '@/app/types/inventarioProductosPresentacion';
import { useMemo, useState } from 'react';
import { calcularDisponibleVenta } from '@/app/services/inventario/disponibleVenta';
import { toast } from 'react-toastify';

/**
 * Reglas del formulario de SKU: código de barras (generación y duplicados), reserva de stock e historial de precio.
 * @param p Datos del formulario controlado por el padre.
 */
export function useInventarioSkuModal({ mode, productoId, form, codigosBarrasExistentes, excluirCodigoBarras, onFormChange }: { mode: 'create' | 'edit'; productoId: string | null; form: SkuForm; codigosBarrasExistentes: string[]; excluirCodigoBarras: string; onFormChange: (form: SkuForm) => void }) {
  const esEdicion = mode === 'edit';
  const [ayudaVisible, setAyudaVisible] = useState(false);
  const [historialOpen, setHistorialOpen] = useState(false);
  const [historialLoading, setHistorialLoading] = useState(false);
  const [historial, setHistorial] = useState<ProductoPrecioHistorialItem[]>([]);
  const update = (field: keyof SkuForm, value: string): void => {
    onFormChange({ ...form, [field]: value });
  };
  const abrirHistorial = async (): Promise<void> => {
    if (!productoId) return;
    setHistorialOpen(true);
    setHistorialLoading(true);
    try {
      const resp = await productosService.obtenerHistorialPrecioProducto(productoId);
      setHistorial(resp.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cargar el historial de precio.');
      setHistorial([]);
    } finally {
      setHistorialLoading(false);
    }
  };
  const codigoExcluido = normalizarCodigoBarrasAlfanumerico(excluirCodigoBarras);
  const codigosExistentesSet = useMemo(
    () => new Set(
      codigosBarrasExistentes
        .map((codigo) => normalizarCodigoBarrasAlfanumerico(codigo))
        .filter((codigo) => codigo && codigo !== codigoExcluido),
    ),
    [codigosBarrasExistentes, codigoExcluido],
  );
  const codigoNormalizado = normalizarCodigoBarrasAlfanumerico(form.codigoBarras);
  const codigoDuplicado = codigoNormalizado.length >= 8 && codigosExistentesSet.has(codigoNormalizado);
  const stockKardexNum = Number(form.stockKardex || 0);
  const stockMinimoNum = Number(form.stockMinimo || 0);
  const disponibleVenta = calcularDisponibleVenta(stockKardexNum, stockMinimoNum);
  const stockMinimoExcedeKardex = esEdicion && stockMinimoNum > stockKardexNum;
  const generarCodigoBarras = (): void => {
    const candidato = generarCodigoBarrasDesdeSkú(form.sku, codigosExistentesSet);
    update('codigoBarras', candidato);
  };

  return {
    esEdicion,
    ayudaVisible,
    setAyudaVisible,
    historialOpen,
    setHistorialOpen,
    historialLoading,
    historial,
    update,
    abrirHistorial,
    codigoDuplicado,
    stockKardexNum,
    disponibleVenta,
    stockMinimoExcedeKardex,
    generarCodigoBarras,
  };
}
