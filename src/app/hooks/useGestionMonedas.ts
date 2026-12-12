/**
 * @module
 * Modelo de presentacion de Gestionmonedas.
 * Administra cargas, indicadores y mensajes; delega catalogos, resumen y actualizacion de datos a gestionmonedasService.
 */
import { listarMonedasNormalizadas, inicializarMonedasBase, actualizarEstadoMonedaEnLista, resumenMonedas } from '@/app/services/admin/gestionmonedasService';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { type MonedaRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { putApi } from '@/app/services/admin/gestionmonedasService';
type MensajeTipo = 'success' | 'error';
interface Mensaje { tipo: MensajeTipo; texto: string }

/**
 * Services: gestionmonedasService. Llama al montar, tras crear y por realtime. Dependencias: listarMonedas estable.
 * Entrega: monedas, resumen, loading* y mensaje. Limpia: la suscripcion realtime; el temporizador del mensaje no se cancela.
 */
export function useGestionMonedas() {

    const [monedas, setMonedas] = useState<MonedaRow[]>([]);
    const [loadingLista, setLoadingLista] = useState(false);
    const [loadingCrear, setLoadingCrear] = useState(false);
    const [loadingToggle, setLoadingToggle] = useState<string | null>(null);
    const [mensaje, setMensaje] = useState<Mensaje | null>(null);

    const mostrarMensaje = (tipo: MensajeTipo, texto: string) => {
        setMensaje({ tipo, texto });
        if (tipo === 'success') toast.success(texto);
        else toast.error(texto);
        setTimeout(() => setMensaje(null), 4500);
    };

    const listarMonedas = useCallback(async () => {
        setLoadingLista(true);
        try {
            const rows = await listarMonedasNormalizadas();
            if (rows) setMonedas(rows);
        } catch (err: unknown) {
            mostrarMensaje('error', (err as { message?: string } | null)?.message || 'Error al listar monedas.');
        } finally {
            setLoadingLista(false);
        }
    }, []);

    const crearMonedas = async () => {
        setLoadingCrear(true);
        try {
            mostrarMensaje('success', await inicializarMonedasBase());
            await listarMonedas();
        } catch (err: unknown) {
            mostrarMensaje('error', (err as { message?: string } | null)?.message || 'Error al crear monedas base.');
        } finally {
            setLoadingCrear(false);
        }
    };

    const toggleEstado = async (
        id: string,
        campo: 'estadoMoneda' | 'activosInventory' | 'activoWompi',
        estadoActual: boolean
    ) => {
        setLoadingToggle(`${id}-${campo}`);
        try {
            await putApi(id, campo, estadoActual);
            setMonedas(prev => actualizarEstadoMonedaEnLista(prev, id, campo, !estadoActual));
            mostrarMensaje('success', `Moneda ${!estadoActual ? 'activada' : 'desactivada'} correctamente.`);
        } catch (err: unknown) {
            mostrarMensaje('error', (err as { message?: string } | null)?.message || 'Error al actualizar estado.');
        } finally {
            setLoadingToggle(null);
        }
    };

    // eslint-disable-next-line react-hooks/set-state-in-effect -- listarMonedas es también la recarga pública y por tiempo real y marca loading al iniciar; al montar la lectura debe arrancar aquí.
    useEffect(() => { listarMonedas(); }, [listarMonedas]);
    // Tiempo real: si las monedas cambian en otra sesión, la lista se actualiza sola.
    useParametrizacionRealtime(['enlace-ventas', 'membresia-parametrizacion'], listarMonedas);

    const { activas, activasInventory, activasWompi } = resumenMonedas(monedas);

    
    return { monedas, loadingLista, loadingCrear, loadingToggle, mensaje, listarMonedas, crearMonedas, toggleEstado, activas, activasInventory, activasWompi };
}
