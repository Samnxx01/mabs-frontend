import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import { MovimientoForm, tipoMovimientoDraftInicial, unidadMedidaDraftInicial } from "@/app/services/inventario/inventarioFormulariosService";
import { idTipoMovimiento } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import inventarioService, { type InventarioTipoMovimiento, type InventarioTipoUnidadMedida, type InventarioUnidadMedida } from "@/app/services/inventarioService";
import productosService, { type BackendTipoProducto, type TipoProductoPayload } from "@/app/services/productosService";
import type { SkuForm, TipoMovimientoDraft, TipoProductoDraft, UnidadMedidaDraft } from "@/app/types/inventarioProductosPresentacion";
import { useState } from "react";
import { toast } from "react-toastify";
import type { Dispatch, SetStateAction } from 'react';

interface Options {
    setSaving: Dispatch<SetStateAction<boolean>>;
    setTiposMovimiento: Dispatch<SetStateAction<InventarioTipoMovimiento[]>>;
    setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>;
    setSkuForm: Dispatch<SetStateAction<SkuForm>>;
    setUnidadesMedida: Dispatch<SetStateAction<InventarioUnidadMedida[]>>;
}

/** Caso de uso de catalogos; conserva las operaciones y respuestas del dominio. */
export function useInventarioCatalogos({ setSaving, setTiposMovimiento, setMovimientoForm, setSkuForm, setUnidadesMedida }: Options) {

    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);

    const [tipoProductoModalOpen, setTipoProductoModalOpen] = useState(false);

    const [tipoProductoDraft, setTipoProductoDraft] = useState<TipoProductoDraft>({ nombre: '', codigo: '' });

    const [tipoProductoEditandoId, setTipoProductoEditandoId] = useState<string | null>(null);

    const [tipoModalOpen, setTipoModalOpen] = useState(false);

    const [tipoMovimientoDraft, setTipoMovimientoDraft] = useState<TipoMovimientoDraft>(tipoMovimientoDraftInicial);

    const [unidadModalOpen, setUnidadModalOpen] = useState(false);

    const [unidadMedidaDraft, setUnidadMedidaDraft] = useState<UnidadMedidaDraft>(unidadMedidaDraftInicial);

    const [unidadDeleteTarget, setUnidadDeleteTarget] = useState<InventarioUnidadMedida | null>(null);

    const [unidadDeleteBusy, setUnidadDeleteBusy] = useState(false);

    const [tiposUnidadMedida, setTiposUnidadMedida] = useState<InventarioTipoUnidadMedida[]>([]);

    const abrirModalTiposMovimiento = (): void => {
        setTipoMovimientoDraft(tipoMovimientoDraftInicial);
        setTipoModalOpen(true);
    };

    const editarTipoMovimiento = (tipo: InventarioTipoMovimiento): void => {
        setTipoMovimientoDraft({
            _id: idTipoMovimiento(tipo) || undefined,
            codigo: tipo.codigo,
            nombre: tipo.nombre,
            descripcion: tipo.descripcion || '',
            naturaleza: tipo.naturaleza,
            estado: tipo.estado,
        });
    };

    const guardarTipoMovimiento = async (): Promise<void> => {
        if (!tipoMovimientoDraft.codigo.trim() || !tipoMovimientoDraft.nombre.trim()) {
            toast.error('Codigo y nombre son obligatorios.');
            return;
        }
        try {
            setSaving(true);
            const saved = tipoMovimientoDraft._id
                ? await inventarioService.actualizarTipoMovimiento(tipoMovimientoDraft._id, tipoMovimientoDraft)
                : await inventarioService.crearTipoMovimiento(tipoMovimientoDraft);
            setTiposMovimiento((prev) => {
                const savedId = idTipoMovimiento(saved);
                const exists = prev.some((tipo) => idTipoMovimiento(tipo) === savedId);
                const next = exists
                    ? prev.map((tipo) => (idTipoMovimiento(tipo) === savedId ? saved : tipo))
                    : [...prev, saved];
                return next.sort((a, b) => a.naturaleza.localeCompare(b.naturaleza) || a.nombre.localeCompare(b.nombre));
            });
            setMovimientoForm((prev) => ({
                ...prev,
                tipo: 'ENTRADA',
                tipoMovimientoConfigId: saved.naturaleza === 'ENTRADA' && saved.estado
                    ? idTipoMovimiento(saved)
                    : prev.tipoMovimientoConfigId,
            }));
            setTipoMovimientoDraft(tipoMovimientoDraftInicial);
            toast.success(tipoMovimientoDraft._id ? 'Tipo actualizado.' : 'Tipo creado.');
        }
        catch (error) {
            console.error('Error guardando tipo de movimiento:', error);
            toast.error('No se pudo guardar el tipo de movimiento.');
        }
        finally {
            setSaving(false);
        }
    };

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

    const eliminarTipoMovimiento = async (tipo: InventarioTipoMovimiento): Promise<void> => {
        const id = idTipoMovimiento(tipo);
        if (!id)
            return;
        if (!window.confirm(`Confirma eliminar el tipo de movimiento "${tipo.nombre}".`))
            return;
        try {
            setSaving(true);
            await inventarioService.eliminarTipoMovimiento(id);
            setTiposMovimiento((prev) => prev.filter((tipo) => idTipoMovimiento(tipo) !== id));
            setTipoMovimientoDraft(tipoMovimientoDraftInicial);
            toast.success('Tipo de movimiento eliminado.');
        }
        catch (error) {
            console.error('Error eliminando tipo de movimiento:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo eliminar el tipo de movimiento.');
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
        tipoModalOpen,
        setTipoModalOpen,
        tipoMovimientoDraft,
        setTipoMovimientoDraft,
        unidadModalOpen,
        setUnidadModalOpen,
        unidadMedidaDraft,
        setUnidadMedidaDraft,
        unidadDeleteTarget,
        setUnidadDeleteTarget,
        unidadDeleteBusy,
        tiposUnidadMedida,
        setTiposUnidadMedida,
        abrirModalTiposMovimiento,
        editarTipoMovimiento,
        guardarTipoMovimiento,
        abrirModalTipoProducto,
        crearTipoProductoInventario,
        editarTipoProductoInventario,
        cancelarEdicionTipoProducto,
        eliminarTipoProductoInventario,
        abrirModalUnidadMedida,
        editarUnidadMedida,
        guardarUnidadMedida,
        crearTipoUnidadMedida,
        inactivarUnidadMedida,
        confirmarEliminarUnidadMedida,
        eliminarTipoMovimiento
    };
}
