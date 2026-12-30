/**
 * Modal «Secuencias de notas»: prefijo, ancho del número y número desde el que continúa, para notas crédito y débito.
 * Sin lógica: el estado, la validación y la vista previa llegan de `useSecuenciasNota`.
 * EN: Purchase-note numbering dialog (presentational).
 */
import { Hash, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSecuenciasNota } from '@/app/hooks/compras/useSecuenciasNota';
import type { NaturalezaNota } from '@/app/utils/compras/secuenciaNota';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_SECUENCIAS_NOTA } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

const NATURALEZAS: Array<{ clave: NaturalezaNota; titulo: string }> = [
  { clave: 'CREDITO', titulo: 'Nota crédito' },
  { clave: 'DEBITO', titulo: 'Nota débito' },
];

interface Props {
  abierto: boolean;
  onCerrar: () => void;
}

export default function SecuenciasNotaDialog({ abierto, onCerrar }: Props): React.ReactElement {
  const s = useSecuenciasNota(abierto);
  return (
    <Dialog open={abierto} onOpenChange={(v) => { if (!v) onCerrar(); }}>
      <DialogContent className="max-w-2xl bg-background text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Hash className="h-5 w-5" />Secuencia de notas crédito y débito</DialogTitle>
          <DialogDescription>
            Define cómo se numeran las notas internas. La numeración solo avanza: no se puede volver a un número ya usado.
            Las notas de ajuste a documento soporte conservan la numeración de su resolución DIAN.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-secuencias-nota" tema="secuencias de notas" bloques={AYUDA_SECUENCIAS_NOTA} />
        {s.cargando ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Cargando secuencias…</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {NATURALEZAS.map(({ clave, titulo }) => {
              const f = s.formularios[clave];
              const sec = s.secuencias[clave];
              const errores = s.errores(clave);
              const previa = s.vistaPrevia(clave);
              return (
                <section key={clave} className="space-y-3 rounded-lg border p-4">
                  <header>
                    <h3 className="font-semibold">{titulo}</h3>
                    <p className="text-xs text-muted-foreground">
                      Último número usado: {sec?.ultimoUsado ?? 0}{sec && !sec.parametrizada ? ' · valores por defecto' : ''}
                    </p>
                    {sec?.actualizadoPorNombre ? <p className="text-xs text-muted-foreground">Último cambio por {sec.actualizadoPorNombre}</p> : null}
                  </header>
                  <div className="space-y-1">
                    <Label htmlFor={`prefijo-${clave}`}>Prefijo</Label>
                    <Input id={`prefijo-${clave}`} maxLength={10} value={f.prefijo} onChange={(e) => s.cambiar(clave, 'prefijo', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`longitud-${clave}`}>Ancho del número (dígitos)</Label>
                    <Input id={`longitud-${clave}`} type="number" min={1} max={12} value={f.longitud} onChange={(e) => s.cambiar(clave, 'longitud', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`desde-${clave}`}>Continuar desde (opcional)</Label>
                    <Input id={`desde-${clave}`} type="number" min={(sec?.ultimoUsado ?? 0) + 1} placeholder={String((sec?.ultimoUsado ?? 0) + 1)} value={f.continuarDesde} onChange={(e) => s.cambiar(clave, 'continuarDesde', e.target.value)} />
                  </div>
                  <p className="text-sm">Próxima nota: <span className="font-mono font-semibold">{previa ?? '—'}</span></p>
                  {errores.length ? <ul className="list-disc pl-4 text-xs text-destructive">{errores.map((e) => <li key={e}>{e}</li>)}</ul> : null}
                  <Button className="w-full" disabled={errores.length > 0 || s.guardando !== null} onClick={() => void s.guardar(clave)}>
                    {s.guardando === clave ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Guardar
                  </Button>
                </section>
              );
            })}
          </div>
        )}
        {s.error ? <p className="text-sm text-destructive">{s.error}</p> : null}
        {s.mensaje ? <p className="text-sm text-emerald-700">{s.mensaje}</p> : null}
      </DialogContent>
    </Dialog>
  );
}
