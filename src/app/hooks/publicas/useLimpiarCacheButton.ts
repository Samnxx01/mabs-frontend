import { useState } from "react";
import { toast } from "react-toastify";
import { limpiarNavegador } from "@/app/services/sesion/limpiarNavegador";

/** Estado y efectos de LimpiarCacheButton; conserva orden, consultas y mensajes de la vista original. */


/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
export function useLimpiarCacheButton() {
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
  return { abierto, setAbierto, limpiando, handleLimpiar };
}
