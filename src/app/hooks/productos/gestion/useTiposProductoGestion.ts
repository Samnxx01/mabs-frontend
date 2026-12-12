/** @module Dialogo de tipos de producto: crear, editar y desactivar. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { ProductRow, backendId, resolverCodigoTipoProducto, tiposPersistidosUnicos } from "@/app/services/admin/gestionProductosDatosService";
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";
import productosService, { type BackendTipoProducto, type TipoProductoPayload } from "@/app/services/productosService";
import { swalFire as Swal } from "@/lib/sweetalert";

interface TiposProductoOpciones {
    tiposProducto: BackendTipoProducto[];
    setTiposProducto: Dispatch<SetStateAction<BackendTipoProducto[]>>;
    setForm: Dispatch<SetStateAction<ProductRow>>;
}

/** Estado del dialogo de tipos. Actualiza la lista local sin recargar todo y deja el tipo guardado en el formulario. */
export function useTiposProductoGestion({ tiposProducto, setTiposProducto, setForm }: TiposProductoOpciones) {
    const [openTypeDialog, setOpenTypeDialog] = useState(false);
    const [typeSaving, setTypeSaving] = useState(false);
    const [tipoEditandoId, setTipoEditandoId] = useState<string | null>(null);
    const [typeForm, setTypeForm] = useState<TipoProductoPayload>({
        nombre: '',
        codigo: '',
        descripcion: '',
    });
    const closeTypeDialog = (): void => {
        setOpenTypeDialog(false);
        setTypeForm({
            nombre: '',
            codigo: '',
            descripcion: '',
        });
        setTipoEditandoId(null);
    };
    const onCreateType = async (): Promise<void> => {
        if (typeof typeForm.afectaInventario !== 'boolean') {
            toast.error('Selecciona si el tipo afecta inventario.');
            return;
        }
        if (!typeForm.nombre?.trim()) {
            toast.error('El nombre del tipo es obligatorio.');
            return;
        }
        try {
            setTypeSaving(true);
            const payload = {
                afectaInventario: typeForm.afectaInventario,
                nombre: typeForm.nombre,
                codigo: typeForm.codigo || undefined,
                descripcion: typeForm.descripcion || '',
            };
            const saved = tipoEditandoId
                ? await productosService.actualizarTipoProducto(tipoEditandoId, payload)
                : await productosService.crearTipoProducto(payload);
            const nextTipos = tiposPersistidosUnicos([
                ...tiposProducto.filter((tipo) => backendId(tipo) !== tipoEditandoId),
                saved,
            ])
                .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || '')));
            setTiposProducto(nextTipos);
            setForm((prev) => ({
                ...prev,
                tipo: resolverCodigoTipoProducto(saved.codigo || saved.nombre || '', nextTipos),
            }));
            toast.success(tipoEditandoId ? 'Tipo actualizado correctamente' : 'Tipo creado correctamente');
            setTypeForm({ nombre: '', codigo: '', descripcion: '' });
            setTipoEditandoId(null);
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo crear el tipo de producto.'));
        }
        finally {
            setTypeSaving(false);
        }
    };
    const editarTipoProducto = (tipo: BackendTipoProducto): void => {
        setTipoEditandoId(backendId(tipo));
        setTypeForm({
            nombre: tipo.nombre || '',
            codigo: tipo.codigo || '',
            afectaInventario: tipo.afectaInventario,
            descripcion: tipo.descripcion || '',
        });
    };
    const eliminarTipoProducto = async (tipo: BackendTipoProducto): Promise<void> => {
        const id = backendId(tipo);
        if (!id)
            return;
        const confirmacion = await Swal({
            title: '¿Desactivar tipo de producto?',
            text: tipo.nombre,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Desactivar',
            cancelButtonText: 'Cancelar',
        });
        if (!confirmacion.isConfirmed)
            return;
        try {
            setTypeSaving(true);
            await productosService.eliminarTipoProducto(id);
            setTiposProducto((prev) => prev.filter((item) => backendId(item) !== id));
            if (tipoEditandoId === id) {
                setTipoEditandoId(null);
                setTypeForm({ nombre: '', codigo: '', descripcion: '' });
            }
            toast.success('Tipo desactivado correctamente');
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudo desactivar el tipo.'));
        }
        finally {
            setTypeSaving(false);
        }
    };
    return {
        openTypeDialog,
        setOpenTypeDialog,
        typeSaving,
        tipoEditandoId,
        setTipoEditandoId,
        typeForm,
        setTypeForm,
        closeTypeDialog,
        onCreateType,
        editarTipoProducto,
        eliminarTipoProducto,
    };
}
