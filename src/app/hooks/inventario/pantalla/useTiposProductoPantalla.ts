/** @module Tipos de producto desde el formulario de SKU: dialogo, alta, edicion y desactivacion. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import productosService, { type BackendTipoProducto, type TipoProductoPayload } from "@/app/services/productosService";
import type { SkuForm, TipoProductoDraft } from "@/app/types/inventarioProductosPresentacion";

/** El tipo guardado queda elegido en el formulario de SKU. */
export function useTiposProductoPantalla(setSaving: Dispatch<SetStateAction<boolean>>, setSkuForm: Dispatch<SetStateAction<SkuForm>>) {
    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);
    const [tipoProductoModalOpen, setTipoProductoModalOpen] = useState(false);
    const [tipoProductoDraft, setTipoProductoDraft] = useState<TipoProductoDraft>({ nombre: '', codigo: '' });
    const [tipoProductoEditandoId, setTipoProductoEditandoId] = useState<string | null>(null);
    const abrirModalTipoProducto = (): void => {
        setTipoProductoEditandoId(null);
        setTipoProductoDraft({ nombre: '', codigo: '' });
        setTipoProductoModalOpen(true);
        void productosService.listarTiposProducto()
            .then((tiposActivos) => setTiposProducto(tiposActivos))
            .catch((error) => {
            console.error('Error actualizando tipos de producto:', error);
            toast.error('No se pudieron actualizar los tipos de producto.');
        });
    };
    const crearTipoProductoInventario = async (): Promise<void> => {
        if (!tipoProductoDraft.nombre.trim() || tipoProductoDraft.afectaInventario === undefined)
            return;
        try {
            setSaving(true);
            const payload = {
                afectaInventario: tipoProductoDraft.afectaInventario,
                nombre: tipoProductoDraft.nombre.trim(),
                codigo: tipoProductoDraft.codigo.trim() || undefined,
            } as TipoProductoPayload;
            const saved = tipoProductoEditandoId
                ? await productosService.actualizarTipoProducto(tipoProductoEditandoId, payload)
                : await productosService.crearTipoProducto(payload);
            setTiposProducto((prev) => [
                ...prev.filter((tipo) => String(tipo.iud || tipo._id || tipo.id || '') !== tipoProductoEditandoId),
                saved,
            ].sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''))));
            setSkuForm((prev) => ({ ...prev, tipo: saved.codigo ?? prev.tipo }));
            toast.success(tipoProductoEditandoId ? 'Tipo modificado correctamente.' : 'Tipo creado correctamente.');
            setTipoProductoEditandoId(null);
            setTipoProductoDraft({ nombre: '', codigo: '' });
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tipo de producto.');
        }
        finally {
            setSaving(false);
        }
    };
    const editarTipoProductoInventario = (tipo: BackendTipoProducto): void => {
        const id = String(tipo.iud || tipo._id || tipo.id || '');
        if (!id)
            return;
        setTipoProductoEditandoId(id);
        setTipoProductoDraft({ nombre: tipo.nombre || '', codigo: tipo.codigo || '', afectaInventario: tipo.afectaInventario });
    };
    const cancelarEdicionTipoProducto = (): void => {
        setTipoProductoEditandoId(null);
        setTipoProductoDraft({ nombre: '', codigo: '' });
    };
    const eliminarTipoProductoInventario = async (tipo: BackendTipoProducto): Promise<void> => {
        const id = String(tipo.iud || tipo._id || tipo.id || '');
        if (!id)
            return;
        if (!window.confirm('¿Desactivar el tipo de producto "' + tipo.nombre + '"?'))
            return;
        try {
            setSaving(true);
            await productosService.eliminarTipoProducto(id);
            setTiposProducto((prev) => prev.filter((item) => String(item.iud || item._id || item.id || '') !== id));
            setSkuForm((prev) => prev.tipo === tipo.codigo ? { ...prev, tipo: '' } : prev);
            if (tipoProductoEditandoId === id)
                cancelarEdicionTipoProducto();
            toast.success('Tipo de producto desactivado correctamente.');
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo desactivar el tipo de producto.');
        }
        finally {
            setSaving(false);
        }
    };
    return {
        tiposProducto,
        setTiposProducto,
        tipoProductoModalOpen,
        setTipoProductoModalOpen,
        tipoProductoDraft,
        setTipoProductoDraft,
        tipoProductoEditandoId,
        abrirModalTipoProducto,
        crearTipoProductoInventario,
        editarTipoProductoInventario,
        cancelarEdicionTipoProducto,
        eliminarTipoProductoInventario,
    };
}
