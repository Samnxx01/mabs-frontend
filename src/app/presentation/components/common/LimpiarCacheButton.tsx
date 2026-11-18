import React, { useState } from 'react';
import { Eraser } from 'lucide-react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { logout } from '@/app/services/authService';
import { clearSessionCaches } from '@/app/services/routeService';

/** Borra todas las cookies visibles desde JS probando las variantes de dominio y ruta con que pudieron crearse. */
const borrarCookies = (): void => {
    const host = window.location.hostname;
    const partes = host.split('.');
    const dominios = ['', host, `.${host}`];
    for (let i = 1; i < partes.length - 1; i += 1) dominios.push(`.${partes.slice(i).join('.')}`);
    const rutas = ['/', window.location.pathname.replace(/\/[^/]*$/, '') || '/'];
    document.cookie.split(';').forEach((c) => {
        const nombre = c.split('=')[0].trim();
        if (!nombre) return;
        dominios.forEach((d) => rutas.forEach((r) => {
            document.cookie = `${nombre}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=${r}${d ? `; domain=${d}` : ''}`;
        }));
    });
};

/**
 * Limpieza completa del navegador (sesión, cookies, storage, caché y service workers). Antes de ejecutar
 * muestra el detalle del proceso y pide confirmación.
 */
const LimpiarCacheButton: React.FC = () => {
    const [abierto, setAbierto] = useState(false);
    const [limpiando, setLimpiando] = useState(false);

    const handleLimpiar = async () => {
        if (limpiando) return;
        setLimpiando(true);
        try {
            // 1) La sesión vive en una cookie httpOnly: solo el backend puede borrarla.
            try { await logout(); } catch { /* si ya expiró, se sigue limpiando en local */ }
            clearSessionCaches();
            // 2) Datos locales y cookies visibles desde JS.
            try { window.localStorage.clear(); } catch { /* storage bloqueado */ }
            try { window.sessionStorage.clear(); } catch { /* storage bloqueado */ }
            try {
                const dbs = await (indexedDB as IDBFactory & { databases?: () => Promise<{ name?: string }[]> }).databases?.();
                dbs?.forEach((db) => { if (db.name) indexedDB.deleteDatabase(db.name); });
            } catch { /* no soportado */ }
            borrarCookies();
            // 3) Caché y service workers.
            if (typeof caches !== 'undefined') {
                const keys = await caches.keys();
                await Promise.all(keys.map((key) => caches.delete(key)));
            }
            if ('serviceWorker' in navigator) {
                const registros = await navigator.serviceWorker.getRegistrations();
                await Promise.all(registros.map((registro) => registro.unregister()));
            }
            toast.success('Caché, cookies y sesión limpiadas. Recargando...');
            setTimeout(() => { window.location.href = '/'; }, 600);
        } catch {
            toast.error('No se pudo limpiar la caché');
            setLimpiando(false);
        }
    };

    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => setAbierto(true)}
                disabled={limpiando}
                title="Limpiar caché"
                aria-label="Limpiar caché"
                className="h-9 gap-1.5 px-3 text-sm font-medium"
            >
                <Eraser className="h-4 w-4" />
                <span className="hidden lg:inline">{limpiando ? 'Limpiando...' : 'Limpiar caché'}</span>
            </Button>

            <AlertDialog open={abierto} onOpenChange={(v) => { if (!limpiando) setAbierto(v); }}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>¿Limpiar caché, cookies y sesión?</AlertDialogTitle>
                        <AlertDialogDescription asChild>
                            <div className="space-y-3 text-left text-sm">
                                <p>Esto es lo que se va a ejecutar, en orden:</p>
                                <ol className="list-decimal space-y-1 pl-5">
                                    <li>Cerrar tu sesión en el servidor (se invalida la cookie de acceso).</li>
                                    <li>Borrar cookies del sitio, localStorage, sessionStorage e IndexedDB.</li>
                                    <li>Eliminar la caché del navegador (archivos e imágenes guardados).</li>
                                    <li>Desregistrar los service workers.</li>
                                    <li>Volver al inicio; tendrás que iniciar sesión de nuevo.</li>
                                </ol>
                                <p className="text-xs text-muted-foreground">
                                    Los carritos o borradores guardados solo en este navegador se perderán al limpiar.
                                </p>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={limpiando}>Cancelar</AlertDialogCancel>
                        <Button onClick={() => { void handleLimpiar(); }} disabled={limpiando}>
                            {limpiando ? 'Limpiando...' : 'Limpiar ahora'}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
};

export default LimpiarCacheButton;
