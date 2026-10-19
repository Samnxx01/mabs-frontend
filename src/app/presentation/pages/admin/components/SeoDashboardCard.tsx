import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import SeoAyudaButton from '@/app/presentation/components/common/SeoAyudaButton';
import ParametrizacionSeo from '../ParametrizacionSeo';

/** Tarjeta del Dashboard admin para parametrizar el SEO (dominio, verificación, sitemap y rutas bloqueadas). */
export default function SeoDashboardCard() {
    const { user } = useAuth();
    const soloConsulta = Boolean(
        (user as any)?.herenciaTenantCancelada
        || ((user as any)?.hayPrincipalEnMiRol && !(user as any)?.usuarioPrincipalRol),
    );
    const [open, setOpen] = useState(false);

    return (
        <Card className="shadow-lg border-border">
            <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2">
                        <Globe className="h-5 w-5 text-primary" />
                        <CardTitle>SEO y buscadores</CardTitle>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <SeoAyudaButton />
                        <AuditoriaCrudButton entidad="SEO_CONFIG" entidadId="SEO_PUBLICO" compact={false} titulo="Auditoría de la configuración SEO" />
                        <Button
                            size="sm"
                            onClick={() => setOpen(true)}
                            disabled={soloConsulta}
                            title={soloConsulta ? 'Solo el usuario principal (padre) de tu rol y tenant puede administrar: tu acceso es de consulta.' : undefined}
                        >
                            <Globe className="h-4 w-4 mr-2" />
                            Configurar SEO
                        </Button>
                    </div>
                </div>
                <p className="text-sm text-muted-foreground">
                    Define el dominio, la verificación de Google y Bing, las páginas del sitemap y las rutas que no deben indexarse.
                    El nombre, la descripción y el logo salen del perfil corporativo.
                </p>
            </CardHeader>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between gap-2 pr-8">
                            <DialogTitle>SEO y buscadores</DialogTitle>
                            <SeoAyudaButton etiqueta="Ayuda y enlaces" />
                        </div>
                        <DialogDescription>
                            Los cambios se aplican a robots.txt, sitemap.xml y a las etiquetas del sitio sin reiniciar el servidor.
                        </DialogDescription>
                    </DialogHeader>
                    <ParametrizacionSeo onGuardado={() => setOpen(false)} />
                </DialogContent>
            </Dialog>
        </Card>
    );
}
