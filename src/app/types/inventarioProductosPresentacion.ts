import type { TipoUnidadMedida } from '@/app/services/inventarioService';
import type { ImagenCardConfig } from '@/app/utils/imagenCard';
import type { ImagenCircularConfig, ImagenEntidad } from '@/app/utils/imagenCategoria';
/** Contratos de formularios compartidos; no dependen de componentes visuales. */
export type DocumentoSoporte = {
    tipo: string;
    numero: string;
};
export type InventarioProveedorDraft = {
    nombre: string;
    nit: string;
    correo: string;
    telefono: string;
    direccion: string;
    tipoProveedorId: string;
    paisId: string;
    departamentoId: string;
    ciudadId: string;
    aplicaIva: boolean;
    responsabilidadesFiscales: string[];
};
export type SkuForm = {
    sku: string;
    codigoBarras: string;
    nombre: string;
    precio: string;
    tipo: string;
    unidadMedida: string;
    stockMinimo: string;
    /** Cantidad total en kardex (todas las bodegas). Solo lectura en UI. */
    stockKardex: string;
    descripcion: string;
};
export type TipoProductoDraft = {
    afectaInventario?: boolean;
    nombre: string;
    codigo: string;
};
export type TipoMovimientoDraft = {
    _id?: string;
    codigo: string;
    nombre: string;
    descripcion: string;
    naturaleza: 'ENTRADA' | 'SALIDA';
    estado: boolean;
};
export type UnidadMedidaDraft = {
    _id?: string;
    codigo: string;
    nombre: string;
    tipoUnidad: TipoUnidadMedida | '';
    descripcion: string;
    estado: boolean;
    esUnidadBaseInventario: boolean;
    unidadBaseRelacionadaId: string;
    factorConversionHaciaBase: string;
};
export interface ProductoImagenCardTarget {
    relacionId: string;
    nombre: string;
    imagenCard?: ImagenCardConfig | null;
}
export interface CategoriaImagenTarget {
    entidad: ImagenEntidad;
    itemId: string;
    nombre: string;
    imagenCard?: Partial<ImagenCircularConfig> | null;
}
