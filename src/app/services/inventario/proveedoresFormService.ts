/**
 * Reglas puras de la pantalla de proveedores: búsqueda, validación, payload de guardado y textos derivados.
 */
import type { InventarioProveedor } from '@/app/services/inventarioService';
import type { InventarioProveedorDraft } from '@/app/types/inventarioProductosPresentacion';

/** Filtra por nombre, NIT, correo, teléfono o dirección (sin distinguir mayúsculas). */
export const filtrarProveedores = (proveedores: InventarioProveedor[], search: string): InventarioProveedor[] => {
  const term = search.trim().toLowerCase();
  if (!term) return proveedores;
  return proveedores.filter((proveedor) => [
    proveedor.nombre,
    proveedor.nit,
    proveedor.correo,
    proveedor.telefono,
    proveedor.direccion,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(term));
};

/** Primer error de los campos obligatorios al crear, o null. */
export const validarProveedor = (draft: InventarioProveedorDraft): string | null => {
  if (!draft.nombre.trim()) return 'El nombre del proveedor es obligatorio.';
  if (!draft.nit.trim()) return 'El NIT del proveedor es obligatorio.';
  return null;
};

/**
 * Payload de creación y actualización. Las responsabilidades fiscales viven en otra colección, pero viajan en el
 * mismo payload: el backend las persiste en la misma transacción. Vacío significa «sin cambios», nunca borrado.
 */
export const construirPayloadProveedor = (draft: InventarioProveedorDraft) => ({
  nombre: draft.nombre.trim(),
  nit: draft.nit.trim(),
  correo: draft.correo.trim(),
  telefono: draft.telefono.trim(),
  direccion: draft.direccion.trim(),
  aplicaIva: draft.aplicaIva,
  tipoProveedorId: draft.tipoProveedorId || undefined,
  paisId: draft.paisId || undefined,
  departamentoId: draft.departamentoId || undefined,
  ciudadId: draft.ciudadId || undefined,
  responsabilidadesFiscales: draft.responsabilidadesFiscales,
});

/** Mensaje del error sin el prefijo de estado «[400] », o el texto por defecto. */
export const mensajeErrorProveedor = (error: unknown, porDefecto: string): string =>
  error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : porDefecto;

/** Nombre del tipo de proveedor (campo plano o referencia poblada). */
export const nombreTipoProveedor = (proveedor: InventarioProveedor): string | undefined => {
  const tipo = proveedor.tipoProveedorId;
  return proveedor.tipoProveedorNombre || (typeof tipo === 'object' ? tipo?.nombre : undefined);
};

/** Ciudad, departamento y país en una sola línea. */
export const ubicacionProveedor = (proveedor: InventarioProveedor): string =>
  [proveedor.ciudadNombre, proveedor.departamentoNombre, proveedor.paisNombre].filter(Boolean).join(', ');
