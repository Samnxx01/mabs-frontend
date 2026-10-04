import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Shield, Users, Zap, Target, Eye, Building2, Loader2 } from 'lucide-react';
import { apiFetch } from "@/app/services/api";
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';

interface EmpresaData {
    razon_social: string;
    titulo: string;
    descripcion: string;
    mision: string;
    vision: string;
}

export default function SobreNosotros() {
    // Sin valores de respaldo: solo se muestra lo que viene del perfil corporativo.
    const [empresa, setEmpresa] = useState<EmpresaData>({
        razon_social: '',
        titulo: '',
        descripcion: '',
        mision: '',
        vision: '',
    });

    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [perfilResult, logoResult] = await Promise.allSettled([
                    apiFetch('/api/configuracion/listar/coporativo/perfil/publico', {
                        method: 'GET',
                        useAuth: false,
                        logoutOn401: false,
                    }),
                    fetchSplashLogo(false),
                ]);

                if (perfilResult.status === 'fulfilled' && perfilResult.value?.ok && perfilResult.value?.perfil) {
                    const p = perfilResult.value.perfil;
                    setEmpresa({
                        razon_social: p.razon_social || '',
                        titulo: p.titulo || '',
                        descripcion: p.descripcion || '',
                        mision: p.descripcion_mision_empresa || '',
                        vision: p.descripcion_vision_empresa || '',
                    });
                } else if (perfilResult.status === 'rejected') {
                    console.warn('No se pudo cargar el perfil corporativo publico.');
                }

                if (logoResult.status === 'fulfilled') {
                    setLogoUrl(resolveSplashLogoUrl(logoResult.value?.logo));
                } else {
                    setLogoUrl(null);
                    if (logoResult.status === 'rejected') {
                        console.warn('No se pudo cargar el logo, se usara el icono por defecto.');
                    }
                }
            } catch (error) {
                console.error('Error cargando datos de Sobre Nosotros:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    return (
        <div className="min-h-screen bg-background">
            <section className="relative bg-gradient-to-br from-primary/10 via-background to-background py-20 md:py-32">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="text-center space-y-6">
                        {empresa.razon_social && (
                            <h1 className="text-4xl md:text-6xl font-bold text-foreground tracking-tight">
                                {empresa.titulo ? `${empresa.razon_social},` : empresa.razon_social}
                                {empresa.titulo && (
                                    <span className="block text-primary mt-2">{empresa.titulo}</span>
                                )}
                            </h1>
                        )}
                    </div>
                </div>
            </section>

            <section className="py-16 md:py-24 bg-muted/30">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="grid md:grid-cols-2 gap-12 items-center">
                        <div className="space-y-6">
                            <h2 className="text-3xl md:text-4xl font-bold text-foreground">Quienes Somos</h2>
                            {empresa.descripcion && (
                                <div className="space-y-4 text-muted-foreground leading-relaxed text-lg">
                                    <p>{empresa.descripcion}</p>
                                </div>
                            )}
                            <div className="space-y-4 pt-4">
                                {empresa.mision && <Card className="border-l-4 border-l-primary">
                                    <CardContent className="p-4">
                                        <div className="flex items-start gap-3">
                                            <Target className="h-6 w-6 text-primary mt-1" />
                                            <div>
                                                <h3 className="font-semibold text-foreground mb-1">Mision</h3>
                                                <p className="text-sm text-muted-foreground">{empresa.mision}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>}
                                {empresa.vision && <Card className="border-l-4 border-l-primary">
                                    <CardContent className="p-4">
                                        <div className="flex items-start gap-3">
                                            <Eye className="h-6 w-6 text-primary mt-1" />
                                            <div>
                                                <h3 className="font-semibold text-foreground mb-1">Vision</h3>
                                                <p className="text-sm text-muted-foreground">{empresa.vision}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>}
                            </div>
                        </div>

                        <div className="relative flex justify-center">
                            <div className="aspect-square w-full max-w-md rounded-2xl bg-white shadow-xl flex items-center justify-center p-8 overflow-hidden border border-border/50">
                                {loading ? (
                                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                                ) : logoUrl ? (
                                    <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                                ) : (
                                    <Building2 className="h-32 w-32 text-primary/20" />
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}

// PR hecho por Gustavo Pereira el 13-02-2026
