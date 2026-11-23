import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'migracionResult' | 'setMigracionResult'>;

/** Sección de la pantalla Gestión de Rutas (MigracionTiposNodoDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function MigracionTiposNodoDialog({ migracionResult, setMigracionResult }: Props) {
  return (
    <Dialog open={!!migracionResult} onOpenChange={(open) => { if (!open) setMigracionResult(null); }}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Resultado de migración</DialogTitle>
          <DialogDescription>{migracionResult?.message}</DialogDescription>
        </DialogHeader>
        {migracionResult && (
          <div className="space-y-3 py-2 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-md bg-muted p-3 text-center">
                <p className="text-2xl font-bold text-success">{migracionResult.actualizadas}</p>
                <p className="text-xs text-muted-foreground">Actualizadas</p>
              </div>
              <div className="rounded-md bg-muted p-3 text-center">
                <p className="text-2xl font-bold">{migracionResult.yaCorrectas}</p>
                <p className="text-xs text-muted-foreground">Ya correctas</p>
              </div>
              <div className="rounded-md bg-muted p-3 text-center">
                <p className="text-2xl font-bold text-muted-foreground">{migracionResult.sinTipoNodo}</p>
                <p className="text-xs text-muted-foreground">Sin tipo nodo</p>
              </div>
              <div className="rounded-md bg-muted p-3 text-center">
                <p className="text-2xl font-bold text-destructive">{migracionResult.sinCandidato.length}</p>
                <p className="text-xs text-muted-foreground">Sin candidato</p>
              </div>
            </div>
            {migracionResult.sinCandidato.length > 0 && (
              <div className="rounded-md border border-destructive/40 p-3 space-y-1">
                <p className="font-medium text-destructive text-xs">Rutas sin TipoNodoRuta coincidente:</p>
                {migracionResult.sinCandidato.map((r, i) => (
                  <p key={i} className="text-xs text-muted-foreground">• {r.path} <span className="text-foreground">({r.tipoNodo})</span></p>
                ))}
              </div>
            )}
            {migracionResult.detalle.length > 0 && (
              <div className="rounded-md border p-3 max-h-[160px] overflow-auto space-y-1">
                <p className="font-medium text-xs mb-1">Rutas actualizadas:</p>
                {migracionResult.detalle.map((r, i) => (
                  <p key={i} className="text-xs text-muted-foreground">• {r.path} → <span className="text-foreground">order {r.order}</span></p>
                ))}
              </div>
            )}
          </div>
        )}
        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <Button variant="outline" onClick={() => setMigracionResult(null)}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
