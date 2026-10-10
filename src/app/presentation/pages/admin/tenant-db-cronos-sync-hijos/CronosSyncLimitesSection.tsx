import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CronSyncHijosSettings } from '@/app/services/tenantDbService';

type CampoLimite = 'limiteOperacionSegundos' | 'limiteCorridaMinutos' | 'limiteLatenciaNodeMs';
const campos: { campo: CampoLimite; label: string; min: number; max: number }[] = [
  { campo: 'limiteOperacionSegundos', label: 'Tiempo máximo por operación (segundos)', min: 1, max: 300 },
  { campo: 'limiteCorridaMinutos', label: 'Duración máxima de la corrida (minutos)', min: 1, max: 120 },
  { campo: 'limiteLatenciaNodeMs', label: 'Retraso sostenido de Node (milisegundos)', min: 50, max: 5000 },
];
export function CronosSyncLimitesSection({ form, disabled, onChange }: {
  form: CronSyncHijosSettings;
  disabled: boolean;
  onChange: (campo: CampoLimite, valor: number) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Límites de la copia programada hijo → padre</CardTitle>
        <CardDescription>
          Ajusta cuándo cancelar la copia para reducir el impacto sobre la web. Aplica a todas las conexiones de esta programación.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          {campos.map(({ campo, label, min, max }) => (
            <div key={campo} className="space-y-2">
              <Label htmlFor={campo}>{label}</Label>
              <Input id={campo} type="number" min={min} max={max} step={1}
                value={Number.isNaN(form[campo]) ? '' : form[campo]} disabled={disabled}
                onChange={(e) => onChange(campo, e.target.valueAsNumber)} />
              <p className="text-xs text-muted-foreground">{min} a {max}.</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          El retraso de Node cancela tras tres mediciones consecutivas sobre el umbral. La cancelación es cooperativa; los lotes confirmados se conservan. Pulsa «Guardar configuración» para aplicar estos límites a la siguiente corrida.
        </p>
      </CardContent>
    </Card>
  );
}
