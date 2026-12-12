/** @module Configuracion del inventario editable desde la pantalla: moneda y control de duplicados del kardex. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import inventarioService, { type InventarioConfig, type MonedaInventarioConfig } from "@/app/services/inventarioService";

/** El borrador del control de duplicados se toma de la configuracion al abrir el dialogo. */
export function useConfigKardexPantalla(setSaving: Dispatch<SetStateAction<boolean>>) {
    const [config, setConfig] = useState<InventarioConfig | null>(null);
    const [kardexControlModalOpen, setKardexControlModalOpen] = useState(false);
    const [kardexControlAyudaOpen, setKardexControlAyudaOpen] = useState(false);
    const [kardexOmitirControlDuplicadoDraft, setKardexOmitirControlDuplicadoDraft] = useState(false);
    const guardarMonedaInventario = async (payload: MonedaInventarioConfig): Promise<void> => {
        try {
            setSaving(true);
            const data = await inventarioService.actualizarMonedaInventario(payload);
            setConfig(data);
            toast.success('Moneda de inventario actualizada.');
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la moneda de inventario.');
            throw error;
        }
        finally {
            setSaving(false);
        }
    };
    const abrirModalKardexControlDuplicado = (): void => {
        setKardexOmitirControlDuplicadoDraft(config?.kardex?.omitirControlDuplicado === true);
        setKardexControlModalOpen(true);
    };
    const abrirAyudaKardexControlDuplicado = (): void => {
        setKardexControlAyudaOpen(true);
    };
    const guardarConfigKardexControlDuplicado = async (): Promise<void> => {
        setSaving(true);
        try {
            const data = await inventarioService.actualizarConfigKardex({
                omitirControlDuplicado: kardexOmitirControlDuplicadoDraft,
            });
            setConfig(data);
            setKardexControlModalOpen(false);
            toast.success(kardexOmitirControlDuplicadoDraft
                ? 'Control de duplicados desactivado (omitir = true).'
                : 'Control de duplicados activo (omitir = false).');
        }
        catch (error) {
            console.error('Error guardando config kardex:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la configuración.');
        }
        finally {
            setSaving(false);
        }
    };
    return {
        config,
        setConfig,
        kardexControlModalOpen,
        setKardexControlModalOpen,
        kardexControlAyudaOpen,
        setKardexControlAyudaOpen,
        kardexOmitirControlDuplicadoDraft,
        setKardexOmitirControlDuplicadoDraft,
        guardarMonedaInventario,
        abrirModalKardexControlDuplicado,
        abrirAyudaKardexControlDuplicado,
        guardarConfigKardexControlDuplicado,
    };
}
