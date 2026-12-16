import React, { useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import GeneradorEnlaceVentas from '@/app/presentation/pages/admin/generadorenlaceVentas';
import GeneradorEnlaceReferidos from '@/app/presentation/pages/admin/generadorenlaceReferidos';
import RelacionReferidosModal from './RelacionReferidosModal';
import MisComisionesVentasModal from '@/app/presentation/pages/admin/components/MisComisionesVentasModal';

export type GeneradorEnlaceTipo = 'ventas' | 'referidos';

const CONTENIDO: Record<GeneradorEnlaceTipo, { titulo: string; resumen: string; pasos: string[] }> = {
    ventas: {
        titulo: 'Generador de enlace de ventas',
        resumen: 'Crea un enlace para que otra persona compre productos y la venta quede atribuida a ti.',
        pasos: [
            'Opcional: escribe el correo del cliente al que le compartirás el enlace.',
            'Elige el destino: Home público, Productos o Membresía.',
            'Pulsa «Generar enlace de ventas» y copia el enlace corto (?at=MABS-…).',
            'Cuando quien lo abre compra y el pago se aprueba, la venta y la relación quedan registradas a tu nombre.',
        ],
    },
    referidos: {
        titulo: 'Generador de enlace de referidos',
        resumen: 'Crea un enlace para invitar a alguien a adquirir la membresía como tu referido.',
        pasos: [
            'Opcional: escribe el correo de la persona que invitas.',
            'Pulsa «Generar enlace de referidos» y copia el enlace.',
            'Al abrirlo, la persona llega al checkout de membresía con tu código de atribución.',
            'La membresía se activa cuando el pago queda aprobado.',
        ],
    },
};

/** Sección del Perfil que muestra un generador de enlace (ventas o referidos) con su botón de ayuda. */
export default function GeneradorEnlaceSeccion({ tipo }: { tipo: GeneradorEnlaceTipo }): React.ReactElement {
    const [ayudaAbierta, setAyudaAbierta] = useState(false);
    const info = CONTENIDO[tipo];

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg md:text-xl font-semibold text-foreground">{info.titulo}</h2>
                <div className="flex flex-wrap items-center justify-end gap-2">
                {tipo === 'referidos' && <RelacionReferidosModal />}
                {tipo === 'ventas' && <MisComisionesVentasModal />}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setAyudaAbierta(true)}
                    aria-label={`Ayuda: ${info.titulo}`}
                >
                    <CircleHelp className="h-4 w-4" /> Ayuda
                </Button>
                </div>
            </div>

            {tipo === 'ventas' ? <GeneradorEnlaceVentas embebido /> : <GeneradorEnlaceReferidos embebido />}

            <Dialog open={ayudaAbierta} onOpenChange={setAyudaAbierta}>
                <DialogContent className="sm:max-w-md bg-card border-border">
                    <DialogHeader>
                        <DialogTitle className="text-foreground">{info.titulo}</DialogTitle>
                        <DialogDescription>{info.resumen}</DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal space-y-2 pl-5 text-sm text-foreground">
                        {info.pasos.map((paso) => <li key={paso}>{paso}</li>)}
                    </ol>
                    <p className="text-xs text-muted-foreground">
                        Necesitas una membresía activa para generar enlaces.
                    </p>
                </DialogContent>
            </Dialog>
        </div>
    );
}
