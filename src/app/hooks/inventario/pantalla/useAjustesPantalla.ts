/** @module Ajustes de inventario: listado paginado, solicitud y aprobacion o rechazo. */
import { useState, type Dispatch, type SetStateAction } from "react";
import { toast } from "react-toastify";
import { useAjustesPaginados } from "@/app/hooks/inventario/useAjustesPaginados";
import * as inventarioCatalogos from '@/app/services/inventario/inventarioCatalogosFormService';
import { ajusteInicial } from "@/app/services/inventario/inventarioFormulariosService";
import inventarioService, { type AjusteInventario, type AjustePayload, type EstadoAjuste, getAjusteInventarioId } from "@/app/services/inventarioService";
import type { ComprobantesEntradaPantalla } from "./useComprobantesEntradaPantalla";
import type { StockKardexPantalla } from "./useStockKardexPantalla";

interface AjustesPantallaOpciones {
    setSaving: Dispatch<SetStateAction<boolean>>;
    setStockActual: StockKardexPantalla['setStockActual'];
    setComprobantesEntradaMov: ComprobantesEntradaPantalla['setComprobantesEntradaMov'];
}

/** Aprobar o rechazar tambien refresca stock y comprobantes. */
export function useAjustesPantalla({ setSaving, setStockActual, setComprobantesEntradaMov }: AjustesPantallaOpciones) {
    const [ajustes, setAjustes] = useState<AjusteInventario[]>([]);
    const [ajusteForm, setAjusteForm] = useState<AjustePayload>(ajusteInicial);
    const [ajusteFiltro, setAjusteFiltro] = useState<EstadoAjuste | ''>('');
    // La lista de ajustes viene paginada; los pendientes los cuenta el backend sobre todo el filtro, no sobre la página.
    const ajustesPaginacion = useAjustesPaginados();
    const refreshAjustes = async (estado: EstadoAjuste | '' = ajusteFiltro): Promise<void> => {
        // Conserva la página actual (p. ej. al refrescar por socket); solo vuelve a la 1 si cambió el filtro.
        setAjustes(await ajustesPaginacion.cargar(estado));
    };
    const solicitarAjuste = async (): Promise<void> => {
        let preparado: ReturnType<typeof inventarioCatalogos.prepararSolicitudAjuste>;
        try {
            preparado = inventarioCatalogos.prepararSolicitudAjuste(ajusteForm);
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : 'No se pudo validar el formulario.');
            return;
        }
        try {
            setSaving(true);
            const { data: created, msg } = await inventarioService.solicitarAjuste(preparado);
            setAjustes((prev) => [created, ...prev]);
            void refreshAjustes();
            setAjusteForm(ajusteInicial);
            toast.success(msg || 'Solicitud enviada. Queda en espera de aprobación.');
        }
        catch (error) {
            console.error('Error solicitando ajuste:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo solicitar el ajuste.');
        }
        finally {
            setSaving(false);
        }
    };
    const cambiarEstadoAjuste = async (ajuste: AjusteInventario, accion: 'aprobar' | 'rechazar'): Promise<void> => {
        const ajusteId = getAjusteInventarioId(ajuste);
        if (!ajusteId) {
            toast.error('No se pudo identificar el ajuste. Recargue la lista e intente de nuevo.');
            return;
        }
        try {
            setSaving(true);
            const resultado = accion === 'aprobar'
                ? await inventarioService.aprobarAjuste(ajusteId)
                : await inventarioService.rechazarAjuste(ajusteId, 'Rechazado desde panel de inventario');
            setAjustes((prev) => prev.map((item) => (getAjusteInventarioId(item) === ajusteId ? resultado.data : item)));
            void refreshAjustes();
            // El ajuste ya cambió de estado: si falla la relectura no se anuncia que la acción falló.
            try {
                const [stock, comprobantesActualizados] = await Promise.all([
                    inventarioService.stockActual(),
                    inventarioService.listarComprobantesEntradaMovimientos(),
                ]);
                setStockActual(stock);
                setComprobantesEntradaMov(comprobantesActualizados);
            }
            catch (error) {
                console.error('Ajuste actualizado; no se pudieron actualizar las listas:', error);
            }
            toast.success(resultado.msg
                || (accion === 'aprobar' ? 'Ajuste aprobado y movimiento registrado en kardex.' : 'Ajuste rechazado correctamente.'));
        }
        catch (error) {
            console.error('Error cambiando ajuste:', error);
            toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo actualizar el ajuste.');
        }
        finally {
            setSaving(false);
        }
    };
    const paginacionAjustes = {
        pagina: ajustesPaginacion.pagina,
        tamanoPagina: ajustesPaginacion.tamano,
        total: ajustesPaginacion.total,
        filas: ajustes.length,
        cargando: ajustesPaginacion.cargando,
        onPaginaChange: (pagina: number): void => { void ajustesPaginacion.cargar(ajusteFiltro, pagina).then(setAjustes); },
        onTamanoChange: (tamano: number): void => { void ajustesPaginacion.cargar(ajusteFiltro, 1, tamano).then(setAjustes); },
    };
    return {
        ajustes,
        setAjustes,
        ajusteForm,
        setAjusteForm,
        ajusteFiltro,
        setAjusteFiltro,
        pendientes: ajustesPaginacion.pendientes,
        cargarAjustes: ajustesPaginacion.cargar,
        paginacionAjustes,
        refreshAjustes,
        solicitarAjuste,
        cambiarEstadoAjuste,
    };
}
