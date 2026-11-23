import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { HelpCircle, Palette } from 'lucide-react';
import { COLOR_META } from '../../hooks/dashboardTipos';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardAyudaPaletaDialog); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardAyudaPaletaDialog({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { abrirModalPaleta, ayudaPaletaOpen, setAyudaPaletaOpen } = ctx;
  return (
      <Dialog open={ayudaPaletaOpen} onOpenChange={setAyudaPaletaOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" />
              Guia de colores — ¿que cambia cada uno?
            </DialogTitle>
            <DialogDescription>
              Cada color de la paleta controla variables CSS especificas (<code className="font-mono text-xs">--primary</code>, <code className="font-mono text-xs">--accent</code>, etc.)
              que Tailwind aplica en toda la interfaz. Los swatches muestran el color activo en este momento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {/* Mini preview visual de la app */}
            <div className="rounded-lg border border-border overflow-hidden text-xs">
              <div className="flex items-center gap-2 px-3 py-2" style={{ backgroundColor: `hsl(var(--card))` }}>
                <div className="w-5 h-5 rounded-full" style={{ backgroundColor: `hsl(var(--primary))` }} />
                <span className="font-semibold" style={{ color: `hsl(var(--primary))` }}>Navbar / Logo</span>
                <div className="ml-auto flex gap-1.5">
                  <div className="px-2 py-0.5 rounded text-[10px] flex items-center" style={{ backgroundColor: `hsl(var(--button))`, color: `hsl(var(--button-foreground))` }}>Boton</div>
                  <div className="px-2 py-0.5 rounded text-[10px]" style={{ backgroundColor: `hsl(var(--accent))`, color: `hsl(var(--primary))` }}>Badge</div>
                </div>
              </div>
              <div className="flex gap-2 p-3" style={{ backgroundColor: `hsl(var(--background))` }}>
                <div className="w-28 rounded p-2 space-y-1 shrink-0" style={{ backgroundColor: `hsl(var(--card))`, border: `1px solid hsl(var(--muted))` }}>
                  <div className="h-2 rounded w-3/4" style={{ backgroundColor: `hsl(var(--primary))` }} />
                  <div className="h-1.5 rounded w-full" style={{ backgroundColor: `hsl(var(--muted))` }} />
                  <div className="h-1.5 rounded w-5/6" style={{ backgroundColor: `hsl(var(--muted))` }} />
                  <div className="h-1.5 rounded w-2/3" style={{ backgroundColor: `hsl(var(--accent))` }} />
                </div>
                <div className="flex-1 rounded p-2" style={{ backgroundColor: `hsl(var(--card))`, border: `1px solid hsl(var(--muted))` }}>
                  <div className="h-1.5 rounded w-1/3 mb-2" style={{ backgroundColor: `hsl(var(--primary))` }} />
                  <div className="h-5 rounded mb-1.5 w-full" style={{ backgroundColor: `hsl(var(--muted))`, border: `1px solid hsl(var(--muted))` }} />
                  <div className="flex gap-1 mt-2">
                    <div className="h-4 px-2 rounded text-[9px] flex items-center" style={{ backgroundColor: `hsl(var(--button))`, color: `hsl(var(--button-foreground))` }}>Guardar</div>
                    <div className="h-4 px-2 rounded text-[9px] flex items-center border" style={{ borderColor: `hsl(var(--primary) / 0.2)`, color: `hsl(var(--primary))` }}>Cancelar</div>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              Preview generado con los colores activos en este momento
            </p>

            <div className="border-t border-border" />

            {/* Tabla explicativa */}
            {COLOR_META.map(({ key, label, cssVar, afecta, elementos, noAfecta }) => (
              <div key={key} className="flex gap-3 p-3 rounded-lg border border-border">
                {/* Swatch con color real actual */}
                <div className="shrink-0 flex flex-col items-center gap-1">
                  <div
                    className="w-10 h-10 rounded-lg border border-border shadow-sm"
                    style={{ backgroundColor: `hsl(var(${cssVar}))` }}
                  />
                  <code className="text-[9px] text-muted-foreground font-mono">{cssVar}</code>
                </div>

                {/* Descripcion */}
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold">{label}</p>
                    <Badge variant="outline" className="text-[10px] font-mono">{key}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{afecta}</p>
                  <ul className="space-y-0.5">
                    {elementos.map((el) => (
                      <li key={el} className="text-xs flex items-start gap-1.5">
                        <span className="mt-1 shrink-0 w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: `hsl(var(${cssVar}))` }} />
                        {el}
                      </li>
                    ))}
                  </ul>
                  <p className="rounded-md bg-muted/50 px-2 py-1.5 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">No modifica:</span>{' '}
                    {noAfecta.replace(/^No /, '')}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter className="border-t border-border pt-3">
            <Button variant="outline" onClick={() => setAyudaPaletaOpen(false)}>Cerrar</Button>
            <Button onClick={() => { setAyudaPaletaOpen(false); void abrirModalPaleta(); }}>
              <Palette className="h-4 w-4 mr-2" />
              Ir a configurar colores
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
