import Precarga from '@/app/presentation/components/common/Precarga';
import type { VigenciaAtribucionRow } from '@/app/services/admin/parametrizacionMembresiaApi';
import { opcionesTipoPagoPlan, TIPO_PAGO_ANTERIOR, opcionesTipoProducto, seleccionMetodosPago, alternarMetodoPago } from '@/app/services/admin/membresiaEdicionService';
import { normalizarPrecioDesdeCentavos, type MetodoPagoOption } from '@/app/services/admin/membresiaEdicionService';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { type BackendTipoProducto } from '@/app/services/productosService';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronsUpDown, CircleHelp } from 'lucide-react';

/** Tipos, utilidades y piezas auxiliares de ConfiguracionMembresia, separados del componente. */
export const PRESETS_DURACION_PAGO: { label: string; horas: number }[] = [
    { label: 'Diario', horas: 24 },
    { label: 'Quincenal', horas: 15 * 24 },
    { label: 'Mensual', horas: 30 * 24 },
    { label: 'Anual', horas: 365 * 24 },
];

export const formatearDuracion = (horas: number | null | undefined): string => {
    if (!horas || horas <= 0) return 'Sin vigencia definida';
    if (!Number.isInteger(horas)) return `${Math.round(horas * 60)} min`;
    if (horas % 24 === 0) {
        const dias = horas / 24;
        return `${dias} ${dias === 1 ? 'día' : 'días'} (${horas} h)`;
    }
    return `${horas} h`;
};

export const fmt = (n: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(
        normalizarPrecioDesdeCentavos(n)
    );

export const fmtFecha = (iso: string) =>
    new Date(iso).toLocaleDateString('es-CO', { year: 'numeric', month: 'short', day: 'numeric' });

export function FieldWrapper({
    label, required, hint, action, children,
}: {
    label: string; required?: boolean; hint?: string; action?: React.ReactNode; children: React.ReactNode;
}) {
    return (
        <div className="min-w-0 space-y-1.5">
            {/* La acción (p. ej. "Parametrizar…") va en la fila de la etiqueta para que todos los selectores queden alineados. */}
            <div className="flex min-h-6 items-center justify-between gap-2">
                <Label className="text-xs font-medium text-foreground flex items-center gap-1">
                    {label}
                    {required && <span className="text-destructive">*</span>}
                    {hint && (
                        <Badge variant="outline" className="text-[10px] font-normal ml-1 py-0">
                            {hint}
                        </Badge>
                    )}
                </Label>
                {action}
            </div>
            {children}
        </div>
    );
}

export function WidgetHelpButton({
    title,
    description,
    steps,
    secciones = [],
}: {
    title: string;
    description: string;
    steps: string[];
    /** Detalle adicional agrupado por tema; el contenido se desplaza si no cabe. */
    secciones?: { titulo: string; puntos: string[] }[];
}) {
    return (
        <Popover>
            <PopoverTrigger asChild>
                <GovernedButton actionId="membership.help"
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 shrink-0 gap-1.5 px-2.5 text-xs"
                    aria-label={`Ayuda: ${title}`}
                >
                    <CircleHelp className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Ayuda</span>
                </GovernedButton>
            </PopoverTrigger>
            <PopoverContent align="end" className={`${secciones.length ? 'w-96 max-h-[70vh] overflow-y-auto' : 'w-80'} max-w-[calc(100vw-2rem)]`}>
                <PopoverHeader>
                    <PopoverTitle className="text-sm">{title}</PopoverTitle>
                        <div className="space-y-3 pt-1 text-xs leading-relaxed text-muted-foreground">
                            <p>{description}</p>
                            <ol className="list-decimal space-y-1.5 pl-4">
                                {steps.map(step => <li key={step}>{step}</li>)}
                            </ol>
                            {secciones.map(seccion => <section key={seccion.titulo} className="space-y-1">
                                <h4 className="font-semibold text-foreground">{seccion.titulo}</h4>
                                <ul className="list-disc space-y-1 pl-4">{seccion.puntos.map(punto => <li key={punto}>{punto}</li>)}</ul>
                            </section>)}
                        </div>
                </PopoverHeader>
            </PopoverContent>
        </Popover>
    );
}

/** Tipo de pago del plan: se elige del catálogo de vigencias, que define cuánto dura la membresía. */
export function SelectTipoPago({ tipoPagos, vigenciaMembresiaId, vigencias, onChange }: {
    tipoPagos: string;
    vigenciaMembresiaId: string;
    vigencias: VigenciaAtribucionRow[];
    onChange: (vigenciaId: string) => void;
}) {
    const seleccion = opcionesTipoPagoPlan(vigencias, { tipoPagos, vigenciaMembresiaId });
    return (
        <Select value={seleccion.value} onValueChange={v => onChange(v === TIPO_PAGO_ANTERIOR ? '' : v)}>
            <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Seleccionar del catálogo" /></SelectTrigger>
            <SelectContent>
                {seleccion.options.map(opcion => <SelectItem key={opcion.value} value={opcion.value}>{opcion.label}</SelectItem>)}
            </SelectContent>
        </Select>
    );
}

export function SelectTipoProducto({
    value,
    onChange,
    options,
}: {
    value: string;
    onChange: (v: string) => void;
    options: BackendTipoProducto[];
}) {
    const seleccion = opcionesTipoProducto(options, value);
    return (
        <Select value={seleccion.value || '__none__'} onValueChange={v => onChange(v === '__none__' ? '' : v)}>
            <SelectTrigger id="select-tipo-producto-membresia" className="h-9 text-sm">
                <SelectValue placeholder="Seleccionar tipo" />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value="__none__">Sin tipo de producto</SelectItem>
                {seleccion.options.map(tipo => <SelectItem key={tipo.value} value={tipo.value}>{tipo.label}</SelectItem>)}
            </SelectContent>
        </Select>
    );
}

export function SelectMetodoPago({
    value,
    onChange,
    options,
    loading,
}: {
    value: string[];
    onChange: (v: string[]) => void;
    options: MetodoPagoOption[];
    loading: boolean;
}) {
    const { opcionesVisibles, seleccionados, etiqueta } = seleccionMetodosPago(options, value);
    const alternar = (codigo: string) => onChange(alternarMetodoPago(value, codigo));

    return (
        <Popover>
            <PopoverTrigger asChild>
                <GovernedButton actionId="membership.payment-methods.open" type="button" variant="outline" role="combobox" disabled={loading} className="h-9 w-full justify-between px-3 text-sm font-normal">
                    <span className="truncate">{loading ? <Precarga variante="linea" mensaje="Cargando" /> : etiqueta}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </GovernedButton>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-1">
                <GovernedButton actionId="membership.payment-methods.clear" type="button" variant="ghost" size="sm" className="w-full justify-start" onClick={() => onChange([])}>
                    <Check className={`mr-2 h-4 w-4 ${value.length === 0 ? 'opacity-100' : 'opacity-0'}`} />
                    Sin método de pago
                </GovernedButton>
                {opcionesVisibles.map((metodo) => (
                    <GovernedButton actionId="membership.payment-methods.select" key={metodo.codigo} type="button" variant="ghost" size="sm" className="w-full justify-start" onClick={() => alternar(metodo.codigo)}>
                        <Check className={`mr-2 h-4 w-4 ${seleccionados.has(metodo.codigo) ? 'opacity-100' : 'opacity-0'}`} />
                        <span className="truncate">{metodo.nombre}</span>
                    </GovernedButton>
                ))}
            </PopoverContent>
        </Popover>
    );
}
