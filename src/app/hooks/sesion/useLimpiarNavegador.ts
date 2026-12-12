/**
 * Confirmación y ejecución de la limpieza completa del navegador.
 */
import { useState } from 'react';
import { toast } from 'react-toastify';
import { limpiarNavegador } from '@/app/services/sesion/limpiarNavegador';

export function useLimpiarNavegador() {
    const [abierto, setAbierto] = useState(false);
    const [limpiando, setLimpiando] = useState(false);

    const handleLimpiar = async () => {
        if (limpiando) return;
        setLimpiando(true);
        try {
            await limpiarNavegador();
            toast.success('Caché, cookies y sesión limpiadas. Recargando...');
            setTimeout(() => { window.location.href = '/'; }, 600);
        } catch {
            toast.error('No se pudo completar la limpieza de sesión. Revisa la conexión e intenta de nuevo.');
            setLimpiando(false);
        }
    };

    /** Abre la confirmación. */
    const pedirConfirmacion = () => setAbierto(true);
    /** El diálogo no se puede cerrar mientras la limpieza está en curso. */
    const cambiarApertura = (v: boolean) => { if (!limpiando) setAbierto(v); };

    return { abierto, limpiando, pedirConfirmacion, cambiarApertura, handleLimpiar };
}
