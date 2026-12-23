import { type BackendProducto } from '@/app/services/productosService';
import { type MetodoPagoPadre } from '@/app/services/metodoPagoService';

/** Tipos, constantes y utilidades de VentaManualModal, separados del componente y de su hook. */
export type Linea = { productoId: string; cantidad: number; colorPantone?: string };

export type ImpuestoLinea = {
  productoId: string; precioUnitario: number; descuentoLinea: number; baseImponible: number; aplicaImpuesto: boolean;
  detalleImpuestos: Array<{ codigo?: string; nombre?: string; tarifa?: number; valor: number }>;
  totalImpuestos: number; totalConImpuestos: number;
};

export type ReferidorBypass = { id: string; nombre: string; correo: string; rol?: string; politica: { codigo: string; decision: string } };

export type CiudadCatalogo = { ciudadId: string; nombre: string };

export type DepartamentoCatalogo = { departamentoId: string; nombre: string; ciudades: CiudadCatalogo[] };

export type TipoDocumentoCatalogo = { id: string; codigo: string; nombre: string; validacion?: { minLength: number; maxLength: number; soloNumeros: boolean; descripcion: string } };

export type Props = { open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => Promise<void> | void };


export const idProducto = (p: BackendProducto): string => String(p.id || p.iud || p._id || '');

export const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

export const nombreCortoMetodoPago = (metodo: MetodoPagoPadre): string => {
  const nombre = String(metodo.nombreMetodoPago || '').trim();
  return nombre.length <= 42 ? nombre : String(metodo.codigo || metodo.catalogoMetodoCodigo || nombre);
};

export const esDocumentoEmpresa = (tipo: TipoDocumentoCatalogo): boolean => {
  const texto = `${tipo.codigo} ${tipo.nombre}`.toUpperCase();
  return texto.includes('NIT') || tipo.codigo === '31';
};

export const esMetodoEfectivo = (metodo: MetodoPagoPadre | undefined): boolean => {
  if (!metodo) return false;
  return [metodo.codigo, metodo.catalogoMetodoCodigo, metodo.pasarelaPago]
    .some((valor) => String(valor || '').trim().toUpperCase() === 'EFECTIVO');
};

/** Tipos de documento que corresponden a la persona: NIT para jurídica y los demás para natural. */
export const tiposDocumentoDePersona = (
  tipos: TipoDocumentoCatalogo[],
  tipoPersona: 'NATURAL' | 'JURIDICA',
): TipoDocumentoCatalogo[] => tipos.filter((tipo) => tipoPersona === 'JURIDICA' ? esDocumentoEmpresa(tipo) : !esDocumentoEmpresa(tipo));

/** Productos cuyo nombre o SKU contiene el texto buscado; sin texto devuelve todos. */
export const filtrarProductosPorTexto = (productos: BackendProducto[], texto: string | undefined): BackendProducto[] => {
  const q = String(texto || '').trim().toLocaleLowerCase('es');
  return productos.filter((p) => !q || `${p.nombre} ${p.sku}`.toLocaleLowerCase('es').includes(q));
};

/** Tarifas de la línea en texto, por ejemplo "19%, 8%". */
export const textoTarifas = (impuesto: ImpuestoLinea | undefined): string | undefined =>
  impuesto?.detalleImpuestos.map((item) => `${Number(item.tarifa || 0)}%`).join(', ');
