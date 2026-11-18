import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Link2, Loader2, ShoppingBag, Sparkles } from 'lucide-react';
import GeneradorEnlaceVentasModals from './components/GeneradorEnlaceVentasModals';
import {
    GeneradorEnlaceAccesoMembresia,
    GeneradorEnlaceMarco,
    GeneradorEnlaceResultadoCard,
} from './components/GeneradorEnlaceComun';
import {
    generarEnlaceConAttribution,
    buildShortAttributionUrl,
    type ReferralAttributionResult,
} from '@/app/services/referralAttributionService';

type GeneradorEnlaceVentasProps = {
    originId?: string | null;
    originName?: string | null;
    compact?: boolean;
    /** Vista de cliente (Perfil): sin marco de página ni botones de parametrización de administración. */
    embebido?: boolean;
};

type LinkDestination = 'home' | 'productos' | 'referidos';

/** Acceso al generador: con la membresía inactiva o vencida no se muestra y se ofrece renovarla. */
export default function GeneradorEnlaceVentas(props: GeneradorEnlaceVentasProps): React.ReactElement {
    return (
        <GeneradorEnlaceAccesoMembresia nombre="generador de enlaces de ventas">
            <GeneradorEnlaceVentasContenido {...props} />
        </GeneradorEnlaceAccesoMembresia>
    );
}

function GeneradorEnlaceVentasContenido({
    originId = null,
    originName = null,
    compact = false,
    embebido = false,
}: GeneradorEnlaceVentasProps): React.ReactElement {
    const [emailCliente, setEmailCliente] = useState('');
    const [guestSessionId, setGuestSessionId] = useState('');
    const [destination, setDestination] = useState<LinkDestination>(originId ? 'productos' : 'home');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ReferralAttributionResult | null>(null);

    const originType = originId ? 'producto' : 'membresia';

    useEffect(() => {
        setDestination(originId ? 'productos' : 'home');
    }, [originId]);

    const generatedLink = useMemo(() => {
        if (!result?.codigoReferido) return '';
        return buildShortAttributionUrl(result.codigoReferido, destination);
    }, [destination, result]);

    const handleGenerate = async (): Promise<void> => {
        setLoading(true);
        try {
            const response = await generarEnlaceConAttribution({
                emailCliente: emailCliente.trim() || undefined,
                guestSessionId: guestSessionId.trim() || undefined,
                originType,
                originId: originId || undefined,
                redirectTo: destination,
                attributionSource: 'generador_enlace_ventas',
            });

            setResult(response);
            toast.success(response.msg || 'Enlace de venta con attribution generado correctamente.');
        } catch (error) {
            const message = error instanceof Error
                ? error.message
                : 'No fue posible generar el enlace de venta con attribution.';
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    const content = (
        <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
            <Card className="border-slate-200 shadow-sm">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Link2 className="h-5 w-5 text-primary" />
                        <CardTitle>Generador de enlace de ventas</CardTitle>
                    </div>
                    <CardDescription className="mt-1.5">
                        Crea un enlace independiente con attribution session para Pipeline B.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                    <div className="rounded-2xl border border-slate-200 bg-muted p-4">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary" className="gap-1">
                                <ShoppingBag className="h-3.5 w-3.5" />
                                {originType}
                            </Badge>
                            <Badge variant={originId ? 'default' : 'outline'}>
                                {originName || (originId ? 'Producto seleccionado' : 'Sin producto seleccionado')}
                            </Badge>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                            Si seleccionas un producto en DashboardVenta, este generador enviara `originType=producto` y su `originId`.
                        </p>
                    </div>

                    <div className={`grid gap-4 ${embebido ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
                        <div className="space-y-2">
                            <Label>Email del cliente</Label>
                            <Input
                                value={emailCliente}
                                onChange={(e) => setEmailCliente(e.target.value)}
                                placeholder="cliente@correo.com"
                            />
                        </div>
                        {!embebido && (
                            <div className="space-y-2">
                                <Label>Guest session manual</Label>
                                <Input
                                    value={guestSessionId}
                                    onChange={(e) => setGuestSessionId(e.target.value)}
                                    placeholder="Opcional. Si lo dejas vacio se genera automatico."
                                />
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label>Destino del enlace</Label>
                            <Select
                                value={destination}
                                onValueChange={(value) => setDestination(value as LinkDestination)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Selecciona destino" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="home">Home publico</SelectItem>
                                    <SelectItem value="productos">Productos / Pipeline B</SelectItem>
                                    {!originId && <SelectItem value="referidos">Membresia / referidos</SelectItem>}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <Alert className="border-info/20 bg-info/10 text-info-foreground">
                        <Sparkles className="h-4 w-4" />
                        <AlertTitle>Navigate parametrizado</AlertTitle>
                        <AlertDescription>
                            En venta/producto no se crea relacion al generar el link: la relacion sponsor-hijo nace cuando Wompi confirma PAYMENT_APPROVED.
                        </AlertDescription>
                    </Alert>

                    <div className="flex justify-end">
                        <Button className="gap-2" onClick={() => void handleGenerate()} disabled={loading}>
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
                            Generar enlace de ventas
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
                    { label: 'Relacion', value: result?.relacionId || (originId ? 'Se creara al aprobar el pago' : 'Sin generar') },
                ]}
            />
        </div>
    );

    if (compact) {
        return (
            <div className="space-y-4">
                <div className="flex justify-end">
                    <GeneradorEnlaceVentasModals />
                </div>
                {content}
            </div>
        );
    }

    return (
        <GeneradorEnlaceMarco
            titulo="generadorenlaceVentas"
            descripcion="Generador independiente para enlaces de venta con attribution session y trazabilidad del sponsor."
            acciones={embebido ? undefined : <GeneradorEnlaceVentasModals />}
            embebido={embebido}
        >
            {content}
        </GeneradorEnlaceMarco>
    );
}
