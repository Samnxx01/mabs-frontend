import React, { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Link2, Loader2, Sparkles, Users } from 'lucide-react';
import {
    GeneradorEnlaceAccesoMembresia,
    GeneradorEnlaceMarco,
    GeneradorEnlaceResultadoCard,
} from './components/GeneradorEnlaceComun';
import {
    generarEnlaceConAttribution,
    buildReferralShareUrl,
    type ReferralAttributionResult,
} from '@/app/services/referralAttributionService';

/**
 * Generador de enlaces de REFERIDOS (Pipeline A, checkout de membresía).
 * Componente independiente del de ventas: no envía `attributionSource` (el backend usa `referidos`), el origen es
 * siempre `membresia` y el destino siempre el checkout de referidos. Comparte con ventas solo el diseño
 * (./components/GeneradorEnlaceComun).
 */
export default function GeneradorEnlaceReferidos(): React.ReactElement {
    return (
        <GeneradorEnlaceAccesoMembresia nombre="generador de enlaces de referidos">
            <GeneradorEnlaceReferidosContenido />
        </GeneradorEnlaceAccesoMembresia>
    );
}

function GeneradorEnlaceReferidosContenido(): React.ReactElement {
    const [emailCliente, setEmailCliente] = useState('');
    const [guestSessionId, setGuestSessionId] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ReferralAttributionResult | null>(null);

    const generatedLink = useMemo(() => (result ? buildReferralShareUrl(result, 'referidos') : ''), [result]);

    const handleGenerate = async (): Promise<void> => {
        setLoading(true);
        try {
            const response = await generarEnlaceConAttribution({
                emailCliente: emailCliente.trim() || undefined,
                guestSessionId: guestSessionId.trim() || undefined,
                originType: 'membresia',
                redirectTo: 'referidos',
            });
            setResult(response);
            toast.success(response.msg || 'Enlace de referido generado correctamente.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'No fue posible generar el enlace de referido.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <GeneradorEnlaceMarco
            titulo="generadorenlaceReferidos"
            descripcion="Generador independiente para enlaces de referidos (membresía) con attribution session y trazabilidad del sponsor."
        >
            <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader>
                        <div className="flex items-center gap-2">
                            <Link2 className="h-5 w-5 text-primary" />
                            <CardTitle>Generador de enlace de referidos</CardTitle>
                        </div>
                        <CardDescription className="mt-1.5">
                            Crea un enlace independiente con attribution session para Pipeline A.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="rounded-2xl border border-slate-200 bg-muted p-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge variant="secondary" className="gap-1">
                                    <Users className="h-3.5 w-3.5" />
                                    membresia
                                </Badge>
                                <Badge variant="default">Checkout de membresía</Badge>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                                Este generador siempre envía `originType=membresia` y lleva al checkout de referidos.
                            </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label>Email del cliente</Label>
                                <Input
                                    value={emailCliente}
                                    onChange={(e) => setEmailCliente(e.target.value)}
                                    placeholder="cliente@correo.com"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Guest session manual</Label>
                                <Input
                                    value={guestSessionId}
                                    onChange={(e) => setGuestSessionId(e.target.value)}
                                    placeholder="Opcional. Si lo dejas vacio se genera automatico."
                                />
                            </div>
                        </div>

                        <Alert className="border-info/20 bg-info/10 text-info-foreground">
                            <Sparkles className="h-4 w-4" />
                            <AlertTitle>Relación de referido</AlertTitle>
                            <AlertDescription>
                                Al generar el enlace se crea la sesión de atribución y la relación sponsor-referido; la membresía se activa cuando el pago queda aprobado.
                            </AlertDescription>
                        </Alert>

                        <div className="flex justify-end">
                            <Button className="gap-2" onClick={() => void handleGenerate()} disabled={loading}>
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                                Generar enlace de referidos
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <GeneradorEnlaceResultadoCard
                    enlace={generatedLink}
                    cajas={[
                        { label: 'Attribution ID', value: result?.attributionId || 'Sin generar' },
                        { label: 'Guest Session ID', value: result?.guestSessionId || 'Sin generar' },
                        { label: 'Codigo', value: result?.codigoReferido || 'Sin generar' },
                        { label: 'Relacion', value: result?.relacionId || 'Sin relacion creada aun' },
                    ]}
                />
            </div>
        </GeneradorEnlaceMarco>
    );
}
