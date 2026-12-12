/** @module Tipos de movimiento de kardex: lista, dialogo de parametrizacion y etiqueta de cada movimiento. */
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { MovimientoForm, tipoMovimientoDraftInicial } from "@/app/services/inventario/inventarioFormulariosService";
import { filtrarTiposMovimientoKardexEntrada, idTipoMovimiento } from "@/app/services/inventario/inventarioTipoMovimientoKardex";
import inventarioService, { type InventarioMovimiento, type InventarioTipoMovimiento } from "@/app/services/inventarioService";
import type { TipoMovimientoDraft } from "@/app/types/inventarioProductosPresentacion";

/** Al guardar un tipo de entrada activo queda elegido en el formulario de movimiento. */
export function useTiposMovimientoPantalla(setSaving: Dispatch<SetStateAction<boolean>>, setMovimientoForm: Dispatch<SetStateAction<MovimientoForm>>) {
    const [tiposMovimiento, setTiposMovimiento] = useState<InventarioTipoMovimiento[]>([]);
    const [tipoModalOpen, setTipoModalOpen] = useState(false);
    const [tipoMovimientoDraft, setTipoMovimientoDraft] = useState<TipoMovimientoDraft>(tipoMovimientoDraftInicial);
    const tiposMovimientoActivos = useMemo(() => tiposMovimiento.filter((tipo) => tipo.estado), [tiposMovimiento]);
    const tiposMovimientoEntradaActivos = useMemo(() => filtrarTiposMovimientoKardexEntrada(tiposMovimientoActivos), [tiposMovimientoActivos]);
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
    const getTipoMovimientoLabel = (mov: InventarioMovimiento): string => {
        const config = mov.tipoMovimientoConfigId;
        if (typeof config === 'object' && config?.nombre) {
            return config.codigo === 'SALIDA_VENTA_CARRITO'
                ? `${config.nombre} (Pipeline B)`
                : config.nombre;
        }
        const documentoTipo = String(mov.documentoRelacionado?.tipo || '').toUpperCase();
        if (mov.tipoMovimiento === 'ENTRADA' && (mov.motivo === 'COMPRA' || documentoTipo === 'COMPROBANTE_ENTRADA')) {
            return 'Entrada por compra';
        }
        if (mov.tipoMovimiento === 'SALIDA' && ['VENTA_CARRITO', 'WOMPI_VENTA_CARRITO'].includes(documentoTipo)) {
            return 'Salida por venta de carrito';
        }
        return mov.tipoMovimiento;
    };
    return {
        tiposMovimiento,
        setTiposMovimiento,
        tipoModalOpen,
        setTipoModalOpen,
        tipoMovimientoDraft,
        setTipoMovimientoDraft,
        tiposMovimientoActivos,
        tiposMovimientoEntradaActivos,
        abrirModalTiposMovimiento,
        editarTipoMovimiento,
        guardarTipoMovimiento,
        eliminarTipoMovimiento,
        getTipoMovimientoLabel,
    };
}
