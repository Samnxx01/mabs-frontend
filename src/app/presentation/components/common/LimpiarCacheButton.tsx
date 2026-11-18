import React, { useState } from 'react';
import { Eraser } from 'lucide-react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';

/**
 * Limpia cachés del navegador sin cerrar la sesión del usuario:
 * - Cache Storage (assets/respuestas cacheadas)
 * - Service Workers registrados
 * Luego recarga la página. No toca localStorage/sessionStorage (token de sesión).
 */
const LimpiarCacheButton: React.FC = () => {
    const [limpiando, setLimpiando] = useState(false);

    const handleLimpiar = async () => {
        if (limpiando) return;
        setLimpiando(true);
        try {
            if (typeof caches !== 'undefined') {
                const keys = await caches.keys();
                await Promise.all(keys.map((key) => caches.delete(key)));
            }
            if ('serviceWorker' in navigator) {
                const registros = await navigator.serviceWorker.getRegistrations();
                await Promise.all(registros.map((registro) => registro.unregister()));
            }
            toast.success('Caché limpiada. Recargando...');
            setTimeout(() => window.location.reload(), 600);
        } catch {
            toast.error('No se pudo limpiar la caché');
            setLimpiando(false);
        }
    };

    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={() => { void handleLimpiar(); }}
            disabled={limpiando}
            title="Limpiar caché"
            aria-label="Limpiar caché"
            className="h-9 gap-1.5 px-3 text-sm font-medium"
        >
            <Eraser className="h-4 w-4" />
            <span className="hidden lg:inline">{limpiando ? 'Limpiando...' : 'Limpiar caché'}</span>
        </Button>
    );
};

export default LimpiarCacheButton;
