import { Fragment } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Palette } from 'lucide-react';
import { esColorHex } from '@/app/utils/ColorUtils';
import { GRUPOS_COLOR } from '@/app/utils/coloresOpcionales';
import { FUENTES_APP } from '@/app/services/coloresAppService';
import { COLOR_META } from '../../hooks/dashboardTipos';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardPaletaDialog); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardPaletaDialog({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { cerrarModalPaleta, valorDe, handleColorChange, guardarYActivarPaleta, paletaModalOpen, paletaColores, paletaLoading, paletaSaving } = ctx;
  return (
      <Dialog open={paletaModalOpen} onOpenChange={(open) => { if (!open) cerrarModalPaleta(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-primary" />
              Paleta de colores de la aplicacion
            </DialogTitle>
            <DialogDescription>
              Cada color controla variables CSS especificas que afectan toda la interfaz.
              El preview es en vivo — la pagina se actualiza mientras eliges.
              Al guardar, los colores se propagan a todos los usuarios via Socket.
            </DialogDescription>
          </DialogHeader>

          {paletaLoading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-5 py-2">
              {/* Separador */}
              <div className="border-t border-border" />

              {/* Color pickers con descripcion */}
              <div className="space-y-4">
                {COLOR_META.map(({ key, label, afecta, opcional, grupo }, indice) => (
                  <Fragment key={key}>
                  {grupo && grupo !== COLOR_META[indice - 1]?.grupo ? (
                    <div className="space-y-1 border-t border-border pt-4">
                      <h4 className="text-sm font-semibold text-foreground">{GRUPOS_COLOR[grupo].titulo}</h4>
                      <p className="text-xs text-muted-foreground">{GRUPOS_COLOR[grupo].descripcion}</p>
                    </div>
                  ) : null}
                  <div className="flex items-start gap-4 rounded-lg border border-border bg-card p-3 text-card-foreground">
                    {/* Swatch + picker */}
                    <div className="flex flex-col items-center gap-2 shrink-0">
                      <div
                        className={`w-12 h-12 rounded-lg border-2 shadow-sm ${esColorHex(valorDe(key)) ? 'border-border' : 'border-dashed border-muted-foreground/50'}`}
                        style={{ backgroundColor: esColorHex(valorDe(key)) ? valorDe(key) : undefined }}
                      />
                      <input
                        type="color"
                        value={esColorHex(valorDe(key)) ? valorDe(key) : '#000000'}
                        onChange={(e) => handleColorChange(key, e.target.value)}
                        className="w-10 h-7 cursor-pointer rounded border border-border"
                        title={`Seleccionar ${label}`}
                      />
                    </div>

                    {/* Info */}
                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold">{label}</p>
                        <Badge variant="outline" className="text-xs font-mono">{key}</Badge>
                        <code className="text-xs text-muted-foreground font-mono">{valorDe(key) || 'sin definir'}</code>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{afecta}</p>
                      <div className="flex items-center gap-2">
                        <Input
                          value={valorDe(key)}
                          onChange={(e) => handleColorChange(key, e.target.value)}
                          className="mt-1 h-7 font-mono text-xs text-foreground placeholder:text-muted-foreground"
                          placeholder={opcional ? 'Sin definir (usa el tema)' : '#000000'}
                          maxLength={7}
                        />
                        {opcional && valorDe(key) ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="mt-1 h-7 shrink-0 px-2 text-xs"
                            onClick={() => handleColorChange(key, '')}
                          >
                            Quitar
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  </Fragment>
                ))}
              </div>

              <div className="rounded-lg border border-border bg-card p-3 text-card-foreground">
                <Label htmlFor="fuente-global-dashboard">Fuente global de la aplicación</Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  Se aplica en vistas públicas, administración, modales, formularios y botones.
                </p>
                <Select
                  value={paletaColores.FONT_FAMILY}
                  onValueChange={(fuente) => handleColorChange('FONT_FAMILY', fuente)}
                >
                  <SelectTrigger id="fuente-global-dashboard" className="mt-3" style={{ fontFamily: paletaColores.FONT_FAMILY }}>
                    <SelectValue placeholder="Selecciona una fuente" />
                  </SelectTrigger>
                  <SelectContent>
                    {FUENTES_APP.map((fuente) => (
                      <SelectItem key={fuente} value={fuente} style={{ fontFamily: fuente }}>
                        {fuente} — Texto de ejemplo
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

            </div>
          )}

          <DialogFooter className="flex gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={cerrarModalPaleta} disabled={paletaSaving}>
              Cancelar
            </Button>
            <Button onClick={() => void guardarYActivarPaleta()} disabled={paletaSaving || paletaLoading}>
              {paletaSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Palette className="mr-2 h-4 w-4" />}
              Guardar y aplicar paleta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
