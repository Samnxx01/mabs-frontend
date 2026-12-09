import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
type Modo = 'full' | 'incremental' | 'nuevos';
export interface CronosSyncJerarquiaModoSectionProps {
  modoSubidaJerarquia: Modo;
  disabled: boolean;
  onChange: (modo: Modo) => void;
}

const MODOS: Record<Modo, { titulo: string; detalle: string }> = {
  nuevos: { titulo: 'Solo nuevos', detalle: 'Inserta lo que no existe en el destino; lo existente no se modifica.' },
  incremental: { titulo: 'Incremental', detalle: 'Inserta lo nuevo y actualiza lo que el origen tenga más reciente.' },
  full: { titulo: 'Full', detalle: 'Reemplaza por _id con upsert (más pesado).' },
};

export function CronosSyncJerarquiaModoSection({
  modoSubidaJerarquia,
  disabled,
  onChange,
}: CronosSyncJerarquiaModoSectionProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Modo de copia hacia el padre</CardTitle>
        <CardDescription>
          Ningún modo borra documentos en el destino.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        {(['nuevos', 'incremental', 'full'] as const).map((m) => (
          <button
            key={m}
            type="button"
            disabled={disabled}
            onClick={() => onChange(m)}
            className={`flex flex-1 min-w-[140px] flex-col items-start gap-1 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:opacity-50
              ${modoSubidaJerarquia === m ? 'border-primary bg-primary/10 font-medium' : 'border-border bg-background hover:border-primary/40'}`}
          >
            <span className="flex items-center gap-2">
              {MODOS[m].titulo}
              {modoSubidaJerarquia === m && <Badge variant="secondary" className="text-[10px]">activo</Badge>}
            </span>
            <span className="text-xs font-normal text-muted-foreground">
              {MODOS[m].detalle}
            </span>
          </button>
        ))}
      </CardContent>
    </Card>
  );
}
