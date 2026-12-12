import type { useParametrosGobernanza } from '@/app/hooks/useParametrosGobernanza';
import { alternarEnConjunto } from '@/app/services/gobernanza/parametrosGobernanzaVistaUtil';
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

type EstadoGobernanza = ReturnType<typeof useParametrosGobernanza>;

/** Diálogo para aplicar al SA hijo las políticas y vistas que le faltan respecto al SA padre. */
export function GobernanzaDiffPadreDialog({ estado }: {
    estado: Pick<EstadoGobernanza, 'showDiffPadreModal' | 'setShowDiffPadreModal' | 'diffPadreData' | 'diffPoliticasSel'
        | 'setDiffPoliticasSel' | 'diffVistasSel' | 'setDiffVistasSel' | 'aplicandoDiffPadre' | 'aplicarDiffPoliticasPadre'>;
}) {
    const { showDiffPadreModal, setShowDiffPadreModal, diffPadreData, diffPoliticasSel, setDiffPoliticasSel, diffVistasSel,
        setDiffVistasSel, aplicandoDiffPadre, aplicarDiffPoliticasPadre } = estado;
    if (!showDiffPadreModal || !diffPadreData)
        return null;
    return (<Dialog open={showDiffPadreModal} onOpenChange={(open) => { if (!open)
        setShowDiffPadreModal(false); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Diff SA padre → hijo (padre: {diffPadreData.codigoPadre})
          </DialogTitle>
        </DialogHeader>
    
        {/* Sección políticas runtime */}
        <div className="mb-3">
          <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
            Políticas runtime faltantes ({diffPadreData.totalFaltantes})
          </p>
          {diffPadreData.faltanEnHijo.length === 0 ? (<p className="text-xs text-success">El hijo ya tiene todas las políticas del padre.</p>) : (<>
              <div className="flex gap-2 mb-1">
                <button type="button" className="text-xs underline" onClick={() => setDiffPoliticasSel(new Set(diffPadreData.faltanEnHijo.map((p) => p.id)))}>
                  Todas
                </button>
                <button type="button" className="text-xs underline" onClick={() => setDiffPoliticasSel(new Set())}>
                  Ninguna
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 border rounded p-2">
                {diffPadreData.faltanEnHijo.map((p) => (<label key={p.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input type="checkbox" checked={diffPoliticasSel.has(p.id)} onChange={(e) => {
                    setDiffPoliticasSel((prev) => alternarEnConjunto(prev, p.id, e.target.checked));
                }}/>
                    <span>
                      <strong>{p.codigo || p.id}</strong>
                      {p.dominio && <span className="text-muted-foreground"> · {p.dominio}</span>}
                      {p.efecto && <span className={p.efecto === 'ALLOW' ? ' text-success' : ' text-destructive'}> · {p.efecto}</span>}
                    </span>
                  </label>))}
              </div>
            </>)}
        </div>
    
        {/* Sección vistas (recurso) */}
        <div className="mb-3">
          <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
            Vistas faltantes en regla del hijo ({diffPadreData.totalVistasHijoLeFaltan ?? 0})
          </p>
          {(diffPadreData.faltanVistas ?? []).length === 0 ? (<p className="text-xs text-success">El hijo ya tiene todas las vistas del padre.</p>) : (<>
              <div className="flex gap-2 mb-1">
                <button type="button" className="text-xs underline" onClick={() => setDiffVistasSel(new Set((diffPadreData.faltanVistas ?? []).map((v) => v.id)))}>
                  Todas
                </button>
                <button type="button" className="text-xs underline" onClick={() => setDiffVistasSel(new Set())}>
                  Ninguna
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 border rounded p-2">
                {(diffPadreData.faltanVistas ?? []).map((v) => (<label key={v.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input type="checkbox" checked={diffVistasSel.has(v.id)} onChange={(e) => {
                    setDiffVistasSel((prev) => alternarEnConjunto(prev, v.id, e.target.checked));
                }}/>
                    <span>
                      <strong>{v.name || v.id}</strong>
                      {v.path && <span className="text-muted-foreground"> · {v.path}</span>}
                    </span>
                  </label>))}
              </div>
            </>)}
        </div>
    
        <div className="flex justify-end gap-2 mt-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setShowDiffPadreModal(false)}>
            Cancelar
          </Button>
          <Button type="button" size="sm" disabled={aplicandoDiffPadre || (!diffPoliticasSel.size && !diffVistasSel.size)} onClick={() => void aplicarDiffPoliticasPadre()}>
            {aplicandoDiffPadre ? <Loader2 className="mr-1 h-3 w-3 animate-spin"/> : null}
            Aplicar selección ({diffPoliticasSel.size}P + {diffVistasSel.size}V)
          </Button>
        </div>
      </DialogContent>
    </Dialog>);
}
