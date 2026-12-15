import { useLimpiarCacheButton } from "@/app/hooks/publicas/useLimpiarCacheButton";
import React from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";


/**
 * Limpieza completa del navegador (sesión, cookies, storage, caché y service workers). Antes de ejecutar
 * muestra el detalle del proceso y pide confirmación.
 */
const LimpiarCacheButton: React.FC = () => {
  const {
    abierto,
    setAbierto,
    limpiando,
    handleLimpiar,
  } = useLimpiarCacheButton();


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