import { useState } from 'react';
import { Network } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useArbolReferidosVouchers } from '@/app/hooks/membresia/useArbolReferidosVouchers';
import type { RespuestaArbol } from '@/app/services/referidos/redComisionesTipos';
import { ArbolReferidosVista } from '@/app/presentation/components/referidos/ArbolReferidosComisiones';

function RelacionReferidosContenido() {
    const estado = useArbolReferidosVouchers<RespuestaArbol>(true);
    const { data: datos, cargando, error } = estado;
    return (
        <div className="space-y-4">
            <div className="rounded-lg border border-border p-4 text-sm" aria-live="polite">
                <p className="font-semibold">Tu padre referidor directo</p>
                {cargando ? <p>Cargando referidor…</p> : error ? <p>{error}</p> : datos?.referidor ? (
                    <p>{datos.referidor.nombre !== datos.referidor.correo && `${datos.referidor.nombre} · `}{datos.referidor.correo}</p>
                ) : <p>No tienes un referidor registrado.</p>}
            </div>
            <p className="text-sm text-muted-foreground">
                Tu red comienza contigo. Quien ingresa con tu enlace es tu referido directo;
                las personas que él invita aparecen debajo de él. Las comisiones se distribuyen
                según los niveles configurados y no cambian el padre directo de cada persona.
            </p>
            <ArbolReferidosVista estado={estado} desdePerfil />
        </div>
    );
}

export default function RelacionReferidosModal() {
    const [abierto, setAbierto] = useState(false);
    return (
        <>
            <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setAbierto(true)}>
                <Network className="h-4 w-4" /> Mi relación de referidos
            </Button>
            <Dialog open={abierto} onOpenChange={setAbierto}>
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Mi relación de referidos</DialogTitle>
                        <DialogDescription>Tu referidor directo y la red que nace de tus invitaciones.</DialogDescription>
                    </DialogHeader>
                    {abierto && <RelacionReferidosContenido />}
                </DialogContent>
            </Dialog>
        </>
    );
}
