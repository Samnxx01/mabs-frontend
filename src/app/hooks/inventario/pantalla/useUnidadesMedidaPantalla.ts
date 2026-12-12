/** @module Unidades de medida y sus tipos: dialogo, alta, edicion, inactivacion y eliminacion. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import { unidadMedidaDraftInicial } from "@/app/services/inventario/inventarioFormulariosService";
import inventarioService, { type InventarioTipoUnidadMedida, type InventarioUnidadMedida } from "@/app/services/inventarioService";
import type { SkuForm, UnidadMedidaDraft } from "@/app/types/inventarioProductosPresentacion";

/** Mantiene valida la unidad del formulario de SKU cuando se crea, inactiva o elimina una. */
export function useUnidadesMedidaPantalla(setSaving: Dispatch<SetStateAction<boolean>>, setSkuForm: Dispatch<SetStateAction<SkuForm>>) {
    const [unidadesMedida, setUnidadesMedida] = useState<InventarioUnidadMedida[]>([]);
    const [unidadModalOpen, setUnidadModalOpen] = useState(false);
    const [unidadMedidaDraft, setUnidadMedidaDraft] = useState<UnidadMedidaDraft>(unidadMedidaDraftInicial);
    const [unidadDeleteTarget, setUnidadDeleteTarget] = useState<InventarioUnidadMedida | null>(null);
    const [unidadDeleteBusy, setUnidadDeleteBusy] = useState(false);
    const [tiposUnidadMedida, setTiposUnidadMedida] = useState<InventarioTipoUnidadMedida[]>([]);
    const abrirModalUnidadMedida = (): void => {
        setUnidadMedidaDraft(unidadMedidaDraftInicial);
        setUnidadModalOpen(true);
    };
    const editarUnidadMedida = (unidad: InventarioUnidadMedida): void => {
        const rel = unidad.unidadBaseRelacionada;
        const relId = rel && typeof rel === 'object' && '_id' in rel && rel._id
            ? String(rel._id)
            : '';
        setUnidadMedidaDraft({
            _id: unidad._id,
            codigo: unidad.codigo,
            nombre: unidad.nombre,
            tipoUnidad: unidad.tipoUnidad || 'UNIDAD',
            descripcion: unidad.descripcion || '',
            estado: unidad.estado,
            esUnidadBaseInventario: unidad.esUnidadBaseInventario !== false,
            unidadBaseRelacionadaId: relId,
            factorConversionHaciaBase: unidad.factorConversionHaciaBase != null && Number.isFinite(Number(unidad.factorConversionHaciaBase))
                ? String(unidad.factorConversionHaciaBase)
                : '',
        });
    };
    const guardarUnidadMedida = async (): Promise<void> => {
        let payload: ReturnType<typeof inventarioCatalogos.prepararUnidadMedida>;
        try {
            payload = inventarioCatalogos.prepararUnidadMedida(unidadMedidaDraft);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const saved = unidadMedidaDraft._id
                ? await inventarioService.actualizarUnidadMedida(unidadMedidaDraft._id, payload)
                : await inventarioService.crearUnidadMedida(payload as Omit<InventarioUnidadMedida, '_id'>);
            setUnidadesMedida((prev) => {
                const exists = prev.some((unidad) => unidad._id === saved._id);
                const next = exists ? prev.map((unidad) => (unidad._id === saved._id ? saved : unidad)) : [...prev, saved];
                return next.sort((a, b) => a.nombre.localeCompare(b.nombre));
            });
            if (saved.estado) {
                setSkuForm((prev) => ({ ...prev, unidadMedida: saved.codigo }));
            }
            setUnidadMedidaDraft(unidadMedidaDraftInicial);
            toast.success(unidadMedidaDraft._id ? 'Unidad actualizada.' : 'Unidad creada.');
        }
        catch (error) {
            console.error('Error guardando unidad de medida:', error);
            toast.error('No se pudo guardar la unidad de medida.');
        }
        finally {
            setSaving(false);
        }
    };
    const crearTipoUnidadMedida = async (payload: {
        codigo?: string;
        nombre: string;
        descripcion?: string;
    }): Promise<InventarioTipoUnidadMedida> => {
        const saved = await inventarioService.crearTipoUnidadMedida(payload);
        setTiposUnidadMedida((prev) => {
            const exists = prev.some((tipo) => tipo._id === saved._id || tipo.codigo === saved.codigo);
            const next = exists ? prev.map((tipo) => (tipo._id === saved._id || tipo.codigo === saved.codigo ? saved : tipo)) : [...prev, saved];
            return next.sort((a, b) => a.nombre.localeCompare(b.nombre));
        });
        setUnidadMedidaDraft((prev) => ({ ...prev, tipoUnidad: saved.codigo }));
        return saved;
    };
    const inactivarUnidadMedida = async (unidad: InventarioUnidadMedida): Promise<void> => {
        if (!unidad.estado)
            return;
        try {
            setSaving(true);
            const updated = await inventarioService.actualizarUnidadMedida(unidad._id, { estado: false });
            setUnidadesMedida((prev) => {
                const next = prev
                    .map((u) => (u._id === updated._id ? { ...u, ...updated } : u))
                    .sort((a, b) => a.nombre.localeCompare(b.nombre));
                setSkuForm((p) => {
                    if (p.unidadMedida !== unidad.codigo)
                        return p;
                    const first = next.find((x) => x.estado);
                    return { ...p, unidadMedida: first?.codigo ?? 'UNIDAD' };
                });
                return next;
            });
            setUnidadMedidaDraft((d) => (d._id === unidad._id ? { ...d, estado: false } : d));
            toast.success('Unidad inactivada.');
        }
        catch (error) {
            console.error('Error inactivando unidad de medida:', error);
            const msg = error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo inactivar la unidad.';
            toast.error(msg);
            throw error;
        }
        finally {
            setSaving(false);
        }
    };
    const confirmarEliminarUnidadMedida = async (): Promise<void> => {
        if (!unidadDeleteTarget)
            return;
        try {
            setUnidadDeleteBusy(true);
            await inventarioService.eliminarUnidadMedida(unidadDeleteTarget._id);
            setUnidadesMedida((prev) => {
                const next = prev.filter((u) => u._id !== unidadDeleteTarget._id);
                setSkuForm((p) => {
                    if (p.unidadMedida !== unidadDeleteTarget.codigo)
                        return p;
                    const first = next.find((x) => x.estado);
                    return { ...p, unidadMedida: first?.codigo ?? 'UNIDAD' };
                });
                return next;
            });
            setUnidadMedidaDraft((d) => (d._id === unidadDeleteTarget._id ? unidadMedidaDraftInicial : d));
            setUnidadDeleteTarget(null);
            toast.success('Unidad eliminada.');
        }
        catch (error) {
            console.error('Error eliminando unidad de medida:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar la unidad.');
        }
        finally {
            setUnidadDeleteBusy(false);
        }
    };
    return {
        unidadesMedida,
        setUnidadesMedida,
        unidadModalOpen,
        setUnidadModalOpen,
        unidadMedidaDraft,
        setUnidadMedidaDraft,
        unidadDeleteTarget,
        setUnidadDeleteTarget,
        unidadDeleteBusy,
        tiposUnidadMedida,
        setTiposUnidadMedida,
        abrirModalUnidadMedida,
        editarUnidadMedida,
        guardarUnidadMedida,
        crearTipoUnidadMedida,
        inactivarUnidadMedida,
        confirmarEliminarUnidadMedida,
    };
}
