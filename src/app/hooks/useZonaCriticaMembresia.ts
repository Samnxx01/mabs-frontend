/**
 * @module
 * Modelo de presentacion de Zonacritica.
 * Administra selecciones, cargas y mensajes de las acciones confirmadas en la vista.
 * Reutiliza los catalogos de membresias y monedas y delega las bajas a zonacriticaService.
 */
import { normalizarPrecioDesdeCentavos } from '@/app/services/admin/membresiaEdicionService';
import { listarConfiguracionesMembresia } from '@/app/services/admin/membresiaConfiguracionService';
import { listarMonedasNormalizadas } from '@/app/services/admin/gestionmonedasService';
import { useState, useEffect, useCallback } from 'react';
import { findEntityByPublicId, type MembresiaPrecioRow, type MonedaRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { deleteApi, deleteApi2, deleteApi3 } from '@/app/services/admin/zonacriticaService';
type MensajeTipo = 'success' | 'error';
interface Mensaje { tipo: MensajeTipo; texto: string }

/**
 * Services: membresiaConfiguracionService, gestionmonedasService y zonacriticaService. Llama al montar y tras cada baja.
 * Entrega: precios, monedas, selecciones, loading* y mensaje; los errores de carga se ignoran. Limpia: NO EXISTE.
 */
export function useZonaCriticaMembresia() {

    // Precios de membresía
    const [precios, setPrecios] = useState<MembresiaPrecioRow[]>([]);
    // Las cargas nacen en true porque las lecturas arrancan al montar.
    const [loadingPrecios, setLoadingPrecios] = useState(true);
    const [idDesactivar, setIdDesactivar] = useState('');
    const [idEliminar, setIdEliminar] = useState('');
    const [loadingDesactivar, setLoadingDesactivar] = useState(false);
    const [loadingEliminar, setLoadingEliminar] = useState(false);

    // Monedas
    const [monedas, setMonedas] = useState<MonedaRow[]>([]);
    const [loadingMonedas, setLoadingMonedas] = useState(true);
    const [idMonedaEliminar, setIdMonedaEliminar] = useState('');
    const [loadingEliminarMoneda, setLoadingEliminarMoneda] = useState(false);

    const [mensaje, setMensaje] = useState<Mensaje | null>(null);

    const mostrarMensaje = (tipo: MensajeTipo, texto: string) => {
        setMensaje({ tipo, texto });
        setTimeout(() => setMensaje(null), 5000);
    };

    const leerPrecios = useCallback((): Promise<void> => listarConfiguracionesMembresia()
        .then((filas) => { setPrecios(filas); })
        .catch(() => { /* silencioso */ })
        .finally(() => { setLoadingPrecios(false); }), []);

    const leerMonedas = useCallback((): Promise<void> => listarMonedasNormalizadas()
        .then((rows) => { if (rows) setMonedas(rows); })
        .catch(() => { /* silencioso */ })
        .finally(() => { setLoadingMonedas(false); }), []);

    const cargarPrecios = useCallback(async () => {
        setLoadingPrecios(true);
        await leerPrecios();
    }, [leerPrecios]);

    const cargarMonedas = useCallback(async () => {
        setLoadingMonedas(true);
        await leerMonedas();
    }, [leerMonedas]);

    useEffect(() => {
        void leerPrecios();
        void leerMonedas();
    }, [leerPrecios, leerMonedas]);

    const handleDesactivar = async () => {
        if (!idDesactivar) return;
        setLoadingDesactivar(true);
        try {
            await deleteApi(idDesactivar);
            mostrarMensaje('success', 'Precio desactivado correctamente.');
            setIdDesactivar('');
            await cargarPrecios();
        } catch (err: unknown) {
            mostrarMensaje('error', (err as { message?: string } | null)?.message || 'Error al desactivar el precio.');
        } finally {
            setLoadingDesactivar(false);
        }
    };

    const handleEliminar = async () => {
        if (!idEliminar) return;
        setLoadingEliminar(true);
        try {
            await deleteApi2(idEliminar);
            mostrarMensaje('success', 'Precio eliminado permanentemente.');
            setIdEliminar('');
            await cargarPrecios();
        } catch (err: unknown) {
            mostrarMensaje('error', (err as { message?: string } | null)?.message || 'Error al eliminar el precio.');
        } finally {
            setLoadingEliminar(false);
        }
    };

    const handleEliminarMoneda = async () => {
        if (!idMonedaEliminar) return;
        setLoadingEliminarMoneda(true);
        try {
            await deleteApi3(idMonedaEliminar);
            mostrarMensaje('success', 'Moneda eliminada correctamente.');
            setIdMonedaEliminar('');
            await cargarMonedas();
        } catch (err: unknown) {
            mostrarMensaje('error', (err as { message?: string } | null)?.message || 'Error al eliminar la moneda.');
        } finally {
            setLoadingEliminarMoneda(false);
        }
    };

    const labelPrecio = (id: string) => {
        const p = findEntityByPublicId(precios, id);
        if (!p) return id;
        const precio = normalizarPrecioDesdeCentavos(p.precioMembresia);
        return `${p.nombreMembresia} — $${precio.toLocaleString('es-CO')}`;
    };
    const labelMoneda = (id: string) => {
        const m = findEntityByPublicId(monedas, id);
        return m ? m.monedas : id;
    };

    
    return { precios, loadingPrecios, idDesactivar, setIdDesactivar, idEliminar, setIdEliminar, loadingDesactivar, loadingEliminar, monedas, loadingMonedas, idMonedaEliminar, setIdMonedaEliminar, loadingEliminarMoneda, mensaje, cargarPrecios, cargarMonedas, handleDesactivar, handleEliminar, handleEliminarMoneda, labelPrecio, labelMoneda };
}
