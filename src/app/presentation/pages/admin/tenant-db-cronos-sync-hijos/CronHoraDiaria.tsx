import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function CronHoraDiaria({ id, expresion, disabled, onChange, zonaHoraria = 'America/Bogota' }: {
  id: string;
  zonaHoraria?: string;
  expresion: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const partes = expresion.trim().split(/\s+/);
  const diaria = partes.length === 5 && partes.slice(2).every((p) => p === '*')
    && /^\d{1,2}$/.test(partes[0]) && /^\d{1,2}$/.test(partes[1])
    && Number(partes[0]) < 60 && Number(partes[1]) < 24;
  const hora = diaria ? partes[1].padStart(2, '0') + ':' + partes[0].padStart(2, '0') : '';
  return (
    <div className="space-y-2 rounded-md border p-3">
      <Label htmlFor={id}>Programa aquí la hora de copia diaria</Label>
      <Input id={id} type="time" step={60} value={hora} disabled={disabled}
        className="max-w-48"
        onChange={(event) => {
          if (!event.target.value) return;
          const [h, m] = event.target.value.split(':');
          onChange(Number(m) + ' ' + Number(h) + ' * * *');
        }} />
      <p className="text-sm text-foreground" aria-live="polite">
        {diaria ? 'Todos los días a las ' + hora + ' (hora de ' + (zonaHoraria === 'America/Bogota' ? 'Bogotá, Colombia · UTC-5' : zonaHoraria) + ').' : 'Horario personalizado: usa la expresión cron de abajo o selecciona una hora diaria.'}
      </p>
      <p className="text-xs text-muted-foreground">
        Elegir una hora reemplaza la expresión cron por una frecuencia diaria. Activa el interruptor correspondiente y pulsa «Guardar configuración» al final de esta pestaña para aplicar los cambios.
      </p>
    </div>
  );
}
