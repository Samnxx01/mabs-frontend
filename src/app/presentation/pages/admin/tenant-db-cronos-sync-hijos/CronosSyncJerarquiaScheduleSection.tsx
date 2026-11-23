import { CronHoraDiaria } from './CronHoraDiaria';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Zonas horarias ofrecidas; Bogotá (Colombia) es la predeterminada. Cualquier otra IANA guardada se muestra como «Otra». */
const ZONAS = [
  { valor: 'America/Bogota', etiqueta: 'Bogotá, Colombia (UTC-5) — predeterminada' },
  { valor: 'UTC', etiqueta: 'UTC' },
  { valor: 'America/Mexico_City', etiqueta: 'Ciudad de México' },
  { valor: 'America/Lima', etiqueta: 'Lima, Perú' },
  { valor: 'America/New_York', etiqueta: 'Nueva York' },
  { valor: 'Europe/Madrid', etiqueta: 'Madrid, España' },
];

export interface CronosSyncJerarquiaScheduleSectionProps {
  cronExpresionSubidaJerarquia: string;
  zonaHoraria: string;
  onZonaHorariaChange: (value: string) => void;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function CronosSyncJerarquiaScheduleSection({
  cronExpresionSubidaJerarquia,
  zonaHoraria,
  onZonaHorariaChange,
  disabled,
  onChange,
}: CronosSyncJerarquiaScheduleSectionProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Programación cron (hijo → padre)</CardTitle>
        <CardDescription>
          Independiente del cron de padre→hijos. Ejemplo: <code className="rounded bg-muted px-1 py-0.5 text-xs">0 4 * * *</code> cada día a las 04:00 en la zona horaria elegida (por defecto hora de Bogotá, Colombia).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor="cron-asc-zona">Zona horaria del cron</Label>
        <select
          id="cron-asc-zona"
          value={ZONAS.some((z) => z.valor === zonaHoraria) ? zonaHoraria : '__otra'}
          disabled={disabled}
          onChange={(e) => { if (e.target.value !== '__otra') onZonaHorariaChange(e.target.value); }}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
        >
          {ZONAS.map((z) => <option key={z.valor} value={z.valor}>{z.etiqueta}</option>)}
          <option value="__otra">Otra (IANA): {zonaHoraria}</option>
        </select>
        <p className="text-xs text-muted-foreground">
          El servidor interpreta la hora y la expresión cron en esta zona, sin depender del reloj/UTC del servidor.
        </p>
        <CronHoraDiaria id="hora-copia-padre" expresion={cronExpresionSubidaJerarquia} zonaHoraria={zonaHoraria} disabled={disabled} onChange={onChange} />
        <Label htmlFor="cron-asc-expresion">Expresión cron</Label>
        <Input
          id="cron-asc-expresion"
          className="font-mono text-sm"
          autoComplete="off"
          spellCheck={false}
          value={cronExpresionSubidaJerarquia}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      </CardContent>
    </Card>
  );
}
