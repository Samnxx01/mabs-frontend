import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Facebook, Instagram, Linkedin, MessageCircle, Share2, Twitter, Youtube } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import {
    completarRedes,
    obtenerRedesSocialesPublico,
    REDES_SOCIALES,
    type RedSocial,
    type RedesSociales,
} from '@/app/services/redesSocialesService';
import ParametrizacionRedesSociales from '../ParametrizacionRedesSociales';

const ICONOS: Record<RedSocial, { icono: LucideIcon; nombre: string }> = {
    facebook: { icono: Facebook, nombre: 'Facebook' },
    instagram: { icono: Instagram, nombre: 'Instagram' },
    twitter: { icono: Twitter, nombre: 'X (Twitter)' },
    youtube: { icono: Youtube, nombre: 'YouTube' },
    linkedin: { icono: Linkedin, nombre: 'LinkedIn' },
    whatsapp: { icono: MessageCircle, nombre: 'WhatsApp' },
};

/** Tarjeta del Dashboard admin para parametrizar las URL de las redes sociales del footer. */
export default function RedesSocialesDashboardCard() {
    const { user } = useAuth();
    const soloConsulta = Boolean(
        (user as any)?.herenciaTenantCancelada
        || ((user as any)?.hayPrincipalEnMiRol && !(user as any)?.usuarioPrincipalRol),
    );
    const [redes, setRedes] = useState<RedesSociales>(() => completarRedes());
    const [open, setOpen] = useState(false);

    const cargar = useCallback(async () => {
        try {
            const res = await obtenerRedesSocialesPublico();
            setRedes(completarRedes(res?.redes));
        } catch {
            /* sin datos: la tarjeta muestra el estado vacío */
        }
    }, []);

    useEffect(() => { void cargar(); }, [cargar]);

    const configuradas = REDES_SOCIALES.filter((red) => redes[red]);

    return (
        <Card className="shadow-lg border-border">
            <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2">
                        <Share2 className="h-5 w-5 text-primary" />
                        <CardTitle>Redes sociales del footer</CardTitle>
                    </div>
                    <Button
                        size="sm"
                        onClick={() => setOpen(true)}
                        disabled={soloConsulta}
                        title={soloConsulta ? 'Solo el usuario principal (padre) de tu rol y tenant puede administrar: tu acceso es de consulta.' : undefined}
                    >
                        <Share2 className="h-4 w-4 mr-2" />
                        Configurar redes
                    </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                    Define la URL de cada red social. Solo las que tengan URL se muestran como ícono en el pie de página público.
                </p>
            </CardHeader>
            <CardContent>
                {configuradas.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Aún no hay redes configuradas; el footer no muestra íconos.</p>
                ) : (
                    <div className="flex flex-wrap gap-4">
                        {configuradas.map((red) => {
                            const { icono: Icono, nombre } = ICONOS[red];
                            return (
                                <a
                                    key={red}
                                    href={redes[red]}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 text-sm hover:text-primary"
                                    title={redes[red]}
                                >
                                    <Icono className="h-5 w-5" /> {nombre}
                                </a>
                            );
                        })}
                    </div>
                )}
            </CardContent>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between gap-2 pr-8">
                            <DialogTitle>Redes sociales del footer</DialogTitle>
                            <AuditoriaCrudButton
                                entidad="REDES_SOCIALES"
                                entidadId="REDES_FOOTER"
                                titulo="Auditoría de redes sociales del footer"
                                compact={false}
                            />
                        </div>
                        <DialogDescription>
                            Pega la URL completa de cada red. Déjala vacía para ocultar su ícono.
                        </DialogDescription>
                    </DialogHeader>
                    <ParametrizacionRedesSociales onGuardado={() => { void cargar(); setOpen(false); }} />
                </DialogContent>
            </Dialog>
        </Card>
    );
}
