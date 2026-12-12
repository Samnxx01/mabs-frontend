// Reglas puras de los catálogos de libro fiscal (códigos y nombres). Sin React ni HTTP.
import type { InventarioLibroFiscalCatalogoHijo } from '@/app/services/inventarioService';

/** Registro vacío para el formulario de alta. */
export const registroLibroFiscalVacio = (): InventarioLibroFiscalCatalogoHijo => ({
  codigo: '',
  nombre: '',
  descripcion: '',
  activo: true,
});

/** Normaliza el borrador: código en mayúsculas y textos sin espacios sobrantes. */
export const normalizarRegistroLibroFiscal = (borrador: InventarioLibroFiscalCatalogoHijo): InventarioLibroFiscalCatalogoHijo => ({
  ...borrador,
  codigo: borrador.codigo.trim().toUpperCase(),
  nombre: borrador.nombre.trim(),
  descripcion: String(borrador.descripcion || '').trim(),
});

/** Inserta o actualiza (por código) un registro; los nuevos quedan ordenados por código. */
export const agregarRegistroLibroFiscal = (
  rows: InventarioLibroFiscalCatalogoHijo[],
  next: InventarioLibroFiscalCatalogoHijo,
): InventarioLibroFiscalCatalogoHijo[] => {
  const exists = rows.some((row) => row.codigo === next.codigo);
  return exists
    ? rows.map((row) => (row.codigo === next.codigo ? { ...row, ...next } : row))
    : [...rows, next].sort((a, b) => a.codigo.localeCompare(b.codigo));
};

/** Invierte el estado activo del registro indicado. */
export const alternarActivoLibroFiscal = (
  rows: InventarioLibroFiscalCatalogoHijo[],
  codigo: string,
): InventarioLibroFiscalCatalogoHijo[] => rows.map((item) => item.codigo === codigo ? { ...item, activo: !item.activo } : item);
