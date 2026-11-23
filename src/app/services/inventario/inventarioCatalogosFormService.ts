/** Validaciones y payloads de catalogos y ajustes de inventario. No modifica estado ni ejecuta HTTP. */
import type { InventarioProveedorDraft, UnidadMedidaDraft } from '@/app/types/inventarioProductosPresentacion';
import type { AjustePayload, InventarioUnidadMedida } from '../inventarioService';
import type { BodegaFormState } from './inventarioFormulariosService';
/** Valida el formulario y conserva el payload utilizado por guardarUnidadMedida. */
export function prepararUnidadMedida(unidadMedidaDraft: UnidadMedidaDraft) {
    if (!unidadMedidaDraft.codigo.trim() || !unidadMedidaDraft.nombre.trim()) {
        throw new Error('Codigo y nombre son obligatorios.');
    }
    if (!unidadMedidaDraft.tipoUnidad) {
        throw new Error('Seleccione el tipo de unidad.');
    }
    if (!unidadMedidaDraft.esUnidadBaseInventario) {
        if (!unidadMedidaDraft.unidadBaseRelacionadaId.trim()) {
            throw new Error('Seleccione la unidad base relacionada.');
        }
        const factorNum = Number(String(unidadMedidaDraft.factorConversionHaciaBase).replace(',', '.'));
        if (!Number.isFinite(factorNum) || factorNum <= 0) {
            throw new Error('Indique un factor de conversión válido mayor que 0.');
        }
    }
    const payload: Partial<Omit<InventarioUnidadMedida, '_id'>> & {
        unidadBaseRelacionadaId?: string;
    } = {
        codigo: unidadMedidaDraft.codigo.trim(),
        nombre: unidadMedidaDraft.nombre.trim(),
        descripcion: unidadMedidaDraft.descripcion.trim(),
        tipoUnidad: unidadMedidaDraft.tipoUnidad,
        estado: unidadMedidaDraft.estado,
        esUnidadBaseInventario: unidadMedidaDraft.esUnidadBaseInventario,
    };
    if (!unidadMedidaDraft.esUnidadBaseInventario) {
        payload.unidadBaseRelacionadaId = unidadMedidaDraft.unidadBaseRelacionadaId.trim();
        payload.factorConversionHaciaBase = Number(String(unidadMedidaDraft.factorConversionHaciaBase).replace(',', '.'));
    }
    return payload;
}
/** Valida el formulario y conserva el payload utilizado por guardarProveedorCompra. */
export function prepararProveedorCompra(draft: InventarioProveedorDraft) {
    if (!draft.nombre.trim() || !draft.nit.trim()) {
        throw new Error('Nombre y NIT son obligatorios.');
    }
    return {
        nombre: draft.nombre.trim(),
        nit: draft.nit.trim(),
        correo: draft.correo.trim() || undefined,
        telefono: draft.telefono.trim() || undefined,
        direccion: draft.direccion.trim() || undefined,
        aplicaIva: draft.aplicaIva,
        tipoProveedorId: draft.tipoProveedorId || undefined,
        paisId: draft.paisId || undefined,
        departamentoId: draft.departamentoId || undefined,
        ciudadId: draft.ciudadId || undefined,
        responsabilidadesFiscales: draft.responsabilidadesFiscales,
    };
}
/** Valida el formulario y conserva el payload utilizado por solicitarAjuste. */
export function prepararSolicitudAjuste(ajusteForm: AjustePayload) {
    if (!ajusteForm.recepcionCompraId?.trim() || !ajusteForm.sku.trim() || !ajusteForm.bodega.trim()
        || !ajusteForm.tipoAjusteCodigo?.trim() || !ajusteForm.cantidad || ajusteForm.cantidad <= 0) {
        throw new Error('Comprobante, SKU, bodega, tipo de ajuste y cantidad son obligatorios.');
    }
    if (String(ajusteForm.causal || '').trim().toUpperCase() === 'TRASLADO') {
        if (!ajusteForm.bodegaDestino?.trim()) {
            throw new Error('Seleccione la bodega destino del traslado.');
        }
        if (ajusteForm.bodegaDestino.trim() === ajusteForm.bodega.trim()) {
            throw new Error('La bodega destino debe ser diferente a la bodega origen.');
        }
    }
    return {
        ...ajusteForm,
        sku: ajusteForm.sku.trim(),
        bodega: ajusteForm.bodega.trim(),
        bodegaDestino: ajusteForm.bodegaDestino?.trim() || undefined,
        cantidad: Number(ajusteForm.cantidad),
        costoUnitarioReferencia: Number(ajusteForm.costoUnitarioReferencia || 0),
    };
}
/** Valida el formulario y conserva el payload utilizado por guardarBodegaForm. */
export function prepararBodegaInventario(bodegaForm: BodegaFormState, bodegaCiudades: {
    ciudadId: string;
    nombre_ciudad: string;
}[]) {
    if (!bodegaForm.nombre.trim()) {
        throw new Error('El nombre de la bodega es obligatorio.');
    }
    if (!bodegaForm.depId || !bodegaForm.ciudadId) {
        throw new Error('Selecciona departamento y ciudad de la bodega.');
    }
    const municipiosPayload = (() => {
        const ids = [...new Set([bodegaForm.ciudadId, ...bodegaForm.municipiosExtra])];
        return ids.map((id) => {
            const row = bodegaCiudades.find((c) => String(c.ciudadId) === String(id));
            return { ciudadId: String(id), nombre: row?.nombre_ciudad ?? String(id) };
        });
    })();
    return municipiosPayload;
}
