import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { toast } from 'react-toastify';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Copy, Orbit, RefreshCw } from 'lucide-react';
import { useMiMembresia } from '@/app/hooks/useMiMembresia';

/**
 * Piezas visuales compartidas por los generadores de enlace (ventas y referidos).
 * Cada generador sigue siendo un componente independiente con su propia lógica; aquí solo vive el diseño común
 * para que ambos se vean igual.
 */

export async function copiarValor(value: string, label: string): Promise<void> {
    try {
        await navigator.clipboard.writeText(value);
        toast.success(`${label} copiado correctamente.`);
    } catch {
        toast.error(`No fue posible copiar ${label.toLowerCase()}.`);
    }
}

export function ResultBox({ label, value }: { label: string; value: string }): React.ReactElement {
    return (
        <div className="rounded-2xl border border-slate-200 bg-muted p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-foreground">{label}</p>
            <p className="mt-2 break-all text-sm font-medium text-foreground">{value}</p>
        </div>
    );
}

/** Tarjeta derecha: enlace generado (copiable) y las cajas con los datos de la sesión de atribución. */
export function GeneradorEnlaceResultadoCard({
    enlace,
    cajas,
}: {
    enlace: string;
    cajas: Array<{ label: string; value: string }>;
}): React.ReactElement {
    return (
        <Card className="border-slate-200 shadow-sm">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Orbit className="h-5 w-5 text-foreground" />
                    <CardTitle className="text-foreground">Resultado de attribution</CardTitle>
                </div>
                <CardDescription>
                    Usa estos datos para compartir el enlace, probar checkout y rastrear la sesion capturada.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label>Enlace generado</Label>
                    <div className="flex gap-2">
                        <Input
                            value={enlace || 'Aun no has generado ningun enlace.'}
                            readOnly
                            className="font-mono text-xs"
                        />
                        <Button
                            variant="outline"
                            size="icon"
                            disabled={!enlace}
                            onClick={() => void copiarValor(enlace, 'Enlace')}
                        >
                            <Copy className="h-4 w-4" />
                        </Button>
                    </div>
                    <p className="text-xs text-foreground">
                        Enlace corto con código de atribución (`?at=MABS-…`). Al abrirlo el sistema carga guestSessionId, ref y origen automáticamente.
                    </p>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                    {cajas.map((caja) => <ResultBox key={caja.label} label={caja.label} value={caja.value} />)}
                </div>
            </CardContent>
        </Card>
    );
}

/**
 * Acceso a un generador: con la membresía inactiva o vencida no se muestra y se ofrece renovarla.
 * `children` solo se renderiza cuando la membresía está activa.
 */
export function GeneradorEnlaceAccesoMembresia({
    nombre,
    children,
}: {
    nombre: string;
    children: React.ReactNode;
}): React.ReactElement {
    const { cargando, inactiva, datos } = useMiMembresia();

    if (cargando) {
        return (
            <div className="flex items-center justify-center gap-2 p-8 text-sm text-foreground">
                <Precarga variante="linea" mensaje="Verificando tu membresía" />
            </div>
        );
    }

    if (inactiva) {
        const enlace = datos?.renovacion?.disponible ? datos.renovacion.enlace : null;
        return (
            <div className="flex-1 p-4 md:p-6 lg:p-8">
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Membresía inactiva</AlertTitle>
                    <AlertDescription className="space-y-3">
                        <p>No puedes usar el {nombre} mientras tu membresía esté inactiva. Renuévala para volver a generar enlaces.</p>
                        {enlace
                            ? <Button size="sm" className="gap-2" onClick={() => window.location.assign(enlace)}><RefreshCw className="h-4 w-4" /> Renovar ahora</Button>
                            : <p className="text-xs">{datos?.renovacion?.motivo || 'La renovación no está disponible por ahora. Contacta a soporte.'}</p>}
                    </AlertDescription>
                </Alert>
            </div>
        );
    }

    return <>{children}</>;
}

/** Marco de página compartido: encabezado con etiqueta Attribution, título, descripción y acciones opcionales. */
export function GeneradorEnlaceMarco({
    titulo,
    descripcion,
    acciones,
    embebido = false,
    children,
}: {
    titulo: string;
    descripcion: string;
    acciones?: React.ReactNode;
    /** Dentro de otra pantalla (p. ej. Perfil): sin encabezado ni fondo de página; la pantalla anfitriona pone el suyo. */
    embebido?: boolean;
    children: React.ReactNode;
}): React.ReactElement {
    if (embebido) return <div className="space-y-6">{children}</div>;
    return (
        <div className="flex-1 space-y-8 bg-gradient-to-b from-slate-50 via-background to-slate-100 p-4 md:p-6 lg:p-8">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div className="space-y-2">
                    <div className="inline-flex items-center gap-2 rounded-full border border-info/20 bg-info/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.2em] text-foreground">
                        <Orbit className="h-3.5 w-3.5" />
                        Attribution
                    </div>
                    <h1 className="text-3xl font-semibold tracking-tight text-foreground">{titulo}</h1>
                    <p className="max-w-3xl text-sm text-foreground">{descripcion}</p>
                </div>
                {acciones}
            </div>
            {children}
        </div>
    );
}
