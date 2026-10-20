import { useState, useEffect, useCallback } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Twitter, Youtube, Linkedin, MessageCircle, Mail, Phone, Clock, Loader2 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { colorIconoFooter } from '@/app/utils/coloresOpcionales';
import {
    completarRedes,
    obtenerRedesSocialesPublico,
    REDES_SOCIALES,
    type RedSocial,
    type RedesSociales,
} from '@/app/services/redesSocialesService';

// `cssVar`: variable de la paleta con el color propio de cada ícono (COLOR_ICONO_*), sin valor por defecto.
const ICONOS_REDES: Record<RedSocial, { icono: LucideIcon; etiqueta: string; cssVar: string }> = {
    facebook: { icono: Facebook, etiqueta: 'Facebook', cssVar: '--icono-facebook' },
    instagram: { icono: Instagram, etiqueta: 'Instagram', cssVar: '--icono-instagram' },
    twitter: { icono: Twitter, etiqueta: 'X (Twitter)', cssVar: '--icono-twitter' },
    youtube: { icono: Youtube, etiqueta: 'YouTube', cssVar: '--icono-youtube' },
    linkedin: { icono: Linkedin, etiqueta: 'LinkedIn', cssVar: '--icono-linkedin' },
    whatsapp: { icono: MessageCircle, etiqueta: 'WhatsApp', cssVar: '--icono-whatsapp' },
};
import { apiFetch } from '@/app/services/api';
import {
    fetchPerfilCorporativoPublico,
    PERFIL_CORPORATIVO_UPDATED_EVENT,
} from '@/app/services/perfilCorporativoPublicoService';
import { useAuth } from '@/app/providers/AuthProvider';
import { getNavbarNavigationRoutes } from '@/app/services/routeService';
import { appendPublicAttributionToInternalPath } from '@/app/services/publicAttributionParams';
import type { FooterProps } from '@/types/components';

interface PerfilData {
    razon_social: string;
    descripcion: string;
    titulo: string;
    regisUsuario?: {
        correo?: string;
    };
    movil_corporativo?: number;
    direccion_empresa_relacion?: {
        telefono_empresa?: string;
        correo_empresa?: string;
        horario_atencion?: string;
        prefijo?: {
            prefijoTelefonicoPais?: string;
        };
    };
}

export default function Footer({ variant = 'default' }: FooterProps = {}): React.ReactElement {
    const isMinimal = variant === 'minimal';
    const { user, token } = useAuth();

    const [newsletterEmail, setNewsletterEmail] = useState('');
    const [newsletterBusy, setNewsletterBusy] = useState(false);
    const [newsletterMessage, setNewsletterMessage] = useState('');
    const suscribirNewsletter = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (newsletterBusy) return;
        setNewsletterBusy(true); setNewsletterMessage('');
        try {
            const result = await apiFetch('/api/publicidad/suscribir', { method: 'POST', body: { correo: newsletterEmail.trim().toLowerCase() }, logoutOn401: false });
            setNewsletterMessage(result.msg || 'Suscripción guardada.'); setNewsletterEmail('');
        } catch (error) { setNewsletterMessage(error instanceof Error ? error.message : 'No se pudo guardar la suscripción.'); }
        finally { setNewsletterBusy(false); }
    };
    const [loading, setLoading] = useState(true);
    const [perfil, setPerfil] = useState<PerfilData | null>(null);
    const [redes, setRedes] = useState<RedesSociales>(() => completarRedes());
    const [quickLinks, setQuickLinks] = useState<Array<{ path: string; label: string }>>([]);

    // Carga perfil publico al montar: no envia JWT
    useEffect(() => {
        let active = true;

        const fetchPublicPerfil = async () => {
            try {
                const [perfilRes, dynamicLinks] = await Promise.all([
                    fetchPerfilCorporativoPublico(),
                    getNavbarNavigationRoutes(false)
                ]);

                if (!active) return;

                if (Array.isArray(dynamicLinks) && dynamicLinks.length > 0) {
                    setQuickLinks(dynamicLinks.map((item) => ({
                        path: item.path,
                        label: item.label
                    })));
                }

                if (perfilRes?.ok && perfilRes?.perfil) {
                    setPerfil(perfilRes.perfil);
                }
            } catch (err) {
                console.error('Error al cargar perfil publico del footer:', err);
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchPublicPerfil();

        return () => {
            active = false;
        };
    }, []);

    // Si hay sesion/token, intenta perfil privado sin forzar logout en 401
    useEffect(() => {
        if (!user || !token) return;

        let active = true;

        const fetchPrivatePerfil = async () => {
            try {
                const [perfilRes, dynamicLinks] = await Promise.all([
                    apiFetch('/api/configuracion/listar/user/coporativo/perfil/publico', {
                        method: 'GET',
                        useAuth: true,
                        logoutOn401: false,
                    }),
                    getNavbarNavigationRoutes(true)
                ]);

                if (!active) return;

                if (Array.isArray(dynamicLinks) && dynamicLinks.length > 0) {
                    setQuickLinks(dynamicLinks.map((item) => ({
                        path: item.path,
                        label: item.label
                    })));
                }

                if (perfilRes?.ok && perfilRes?.perfil) {
                    setPerfil(perfilRes.perfil);
                }
            } catch (err) {
                console.error('Error al cargar perfil privado del footer, se mantiene publico:', err);
            }
        };

        fetchPrivatePerfil();

        return () => {
            active = false;
        };
    }, [user, token]);

    const cargarRedes = useCallback(() => {
        obtenerRedesSocialesPublico()
            .then((res) => setRedes(completarRedes(res?.redes)))
            .catch(() => { /* se conservan las redes que ya se muestran */ });
    }, []);

    useEffect(() => { cargarRedes(); }, [cargarRedes]);

    // El admin guardó cambios: el footer se actualiza en silencio, sin recargar.
    useContenidoPublicoEnVivo('redes-sociales', cargarRedes);

    // El perfil corporativo cambió: el servicio ya descartó su caché, aquí solo se vuelve a leer.
    const recargarPerfilPublico = useCallback(() => {
        if (user && token) return; // con sesión manda el perfil privado
        fetchPerfilCorporativoPublico()
            .then((res) => { if (res?.ok && res?.perfil) setPerfil(res.perfil); })
            .catch(() => { /* se conserva el perfil que ya se muestra */ });
    }, [user, token]);
    useEffect(() => {
        window.addEventListener(PERFIL_CORPORATIVO_UPDATED_EVENT, recargarPerfilPublico);
        return () => window.removeEventListener(PERFIL_CORPORATIVO_UPDATED_EVENT, recargarPerfilPublico);
    }, [recargarPerfilPublico]);

    const redesVisibles = REDES_SOCIALES.filter((red) => redes[red]);

    // Los enlaces salen del catálogo de rutas del backend; sin catálogo no se inventan enlaces.
    const linksToRender = quickLinks;

    const razonSocial = perfil?.razon_social;
    const descripcion =
        perfil?.descripcion;
    const correo =
        perfil?.direccion_empresa_relacion?.correo_empresa ||
        perfil?.regisUsuario?.correo 
    const telefono =
        perfil?.direccion_empresa_relacion?.telefono_empresa ||
        perfil?.movil_corporativo?.toString() ||
        '';
    const prefijo = perfil?.direccion_empresa_relacion?.prefijo?.prefijoTelefonicoPais;
    const horario = perfil?.direccion_empresa_relacion?.horario_atencion;

    if (isMinimal) {
        return (
            <footer className="bg-muted py-4 mt-8">
                <div className="container mx-auto px-4 text-center">
                    <p className="text-xs md:text-sm text-muted-foreground">
                        © {new Date().getFullYear()} {razonSocial}. Todos los derechos reservados.
                    </p>
                </div>
            </footer>
        );
    }

    if (loading) {
        return (
            <footer className="bg-muted/50 py-8 md:py-12">
                <div className="container mx-auto px-4 flex justify-center items-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
            </footer>
        );
    }

    return (
        <footer className="bg-muted/50 py-8 md:py-12">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
                    <div className="col-span-1 sm:col-span-2 lg:col-span-1">
                        <h6 className="text-lg md:text-xl font-bold mb-3 md:mb-4 text-foreground">{razonSocial}</h6>
    
                        {redesVisibles.length > 0 && (
                            <div className="flex gap-3 mt-4">
                                {redesVisibles.map((red) => {
                                    const { icono: Icono, etiqueta } = ICONOS_REDES[red];
                                    return (
                                        <a
                                            key={red}
                                            href={redes[red]}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            // Color del ícono parametrizado en la paleta (propio → general del footer → texto del tema).
                                            style={{ color: colorIconoFooter(ICONOS_REDES[red].cssVar, '--foreground') }}
                                            className="transition-colors p-2 hover:bg-primary/10 rounded-full"
                                            aria-label={etiqueta}
                                        >
                                            <Icono className="h-5 w-5" />
                                        </a>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="col-span-1">
                        <h6 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-foreground">Enlaces Rapidos</h6>
                        <nav className="flex flex-col gap-2 md:gap-2.5">
                            {linksToRender.map((link) => (
                                <Link key={`${link.path}-${link.label}`} to={appendPublicAttributionToInternalPath(link.path)} className="text-sm md:text-base text-muted-foreground hover:text-primary hover:underline transition-colors">
                                    {link.label}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    <div className="col-span-1">
                        <h6 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-foreground">Contacto</h6>
                        <div className="flex flex-col gap-3">
                            <div className="flex items-start gap-2">
                                <Mail
                                    className="h-4 w-4 md:h-5 md:w-5 mt-0.5 flex-shrink-0"
                                    style={{ color: colorIconoFooter('--icono-correo', '--muted-foreground') }}
                                />
                                <a
                                    href={`mailto:${correo}`}
                                    className="text-sm md:text-base text-muted-foreground hover:text-primary transition-colors break-all"
                                >
                                    {correo}
                                </a>
                            </div>
                            {telefono && (
                                <div className="flex items-start gap-2">
                                    <Phone
                                        className="h-4 w-4 md:h-5 md:w-5 mt-0.5 flex-shrink-0"
                                        style={{ color: colorIconoFooter('--icono-telefono', '--muted-foreground') }}
                                    />
                                    <a
                                        href={`tel:${prefijo ?? ''}${telefono}`}
                                        className="text-sm md:text-base text-muted-foreground hover:text-primary transition-colors"
                                    >
                                        {prefijo} {telefono}
                                    </a>
                                </div>
                            )}
                            <div className="flex items-start gap-2">
                                <Clock
                                    className="h-4 w-4 md:h-5 md:w-5 mt-0.5 flex-shrink-0"
                                    style={{ color: colorIconoFooter('--icono-horario', '--muted-foreground') }}
                                />
                                <p className="text-sm md:text-base text-muted-foreground">{horario}</p>
                            </div>
                        </div>
                    </div>

                    <div className="col-span-1 sm:col-span-2 lg:col-span-1">
                        <h6 className="text-base md:text-lg font-semibold mb-3 md:mb-4 text-foreground">Newsletter</h6>
                        <p className="text-sm md:text-base text-muted-foreground mb-3">Suscribete para recibir ofertas exclusivas</p>
                        <form onSubmit={suscribirNewsletter} className="flex flex-col sm:flex-row gap-2">
                            <input
                                type="email" required maxLength={254} aria-label="Correo para Newsletter" value={newsletterEmail} onChange={(e) => setNewsletterEmail(e.target.value)} disabled={newsletterBusy}
                                placeholder="Tu email"
                                className="flex-1 px-3 py-2 text-sm md:text-base border border-border rounded-md bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                            <button type="submit" disabled={newsletterBusy} className="px-4 py-2 text-sm md:text-base bg-button text-button-foreground rounded-md hover:bg-button/90 transition-colors whitespace-nowrap">
                                {newsletterBusy ? 'Guardando…' : 'Suscribirse'}
                            </button>
                        </form><p role="status" aria-live="polite" className="mt-2 text-sm">{newsletterMessage}</p>
                    </div>
                </div>

                <div className="border-t border-border mt-8 md:mt-12 pt-6">
                    <p className="text-xs md:text-sm text-muted-foreground text-center">
                        © {new Date().getFullYear()} {razonSocial}. Todos los derechos reservados.
                    </p>
                </div>
            </div>
        </footer>
    );
}

// PR hecho por Gustavo Pereira el 13-02-2026
