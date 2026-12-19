import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { unidadDuracionPago } from '@/app/services/admin/membresiaEdicionService';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Loader2, Trash2 } from 'lucide-react';
import { PRESETS_DURACION_PAGO, formatearDuracion, FieldWrapper } from '../ConfiguracionMembresiaPartes';
import type { ConfiguracionMembresiaEstado } from '@/app/hooks/useConfiguracionMembresia';

type Props = Pick<ConfiguracionMembresiaEstado, 'seleccionarDuracionPago' | 'duracionPagoValor' | 'cambiarDuracionPago' | 'tiposPago' | 'modalTipoPago' | 'setModalTipoPago' | 'tipoPagoDraft' | 'setTipoPagoDraft' | 'duracionUnidad' | 'setDuracionUnidad' | 'guardandoTipoPago' | 'eliminandoTipoPagoCodigo' | 'guardarTipoPago' | 'eliminarTipoPago'>;

/** Sección de configuración de membresías (MembresiaTipoPagoDialog); solo pinta con el estado que le entrega `useConfiguracionMembresia`. */
export function MembresiaTipoPagoDialog({ seleccionarDuracionPago, duracionPagoValor, cambiarDuracionPago, tiposPago, modalTipoPago, setModalTipoPago, tipoPagoDraft, setTipoPagoDraft, duracionUnidad, setDuracionUnidad, guardandoTipoPago, eliminandoTipoPagoCodigo, guardarTipoPago, eliminarTipoPago }: Props) {
  return (
      <Dialog open={modalTipoPago} onOpenChange={setModalTipoPago}>
          <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                  <DialogTitle>Parametrizar tipos de pago</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                  <FieldWrapper label="Nombre" required>
                      <Input
                          value={tipoPagoDraft.nombre}
                          onChange={e => setTipoPagoDraft(p => ({ ...p, nombre: e.target.value }))}
                          placeholder="Ej: Mensual"
                      />
                  </FieldWrapper>
                  <FieldWrapper label="Descripción">
                      <Input
                          value={tipoPagoDraft.descripcion || ''}
                          onChange={e => setTipoPagoDraft(p => ({ ...p, descripcion: e.target.value }))}
                      />
                  </FieldWrapper>
                  <FieldWrapper
                      label="Duración de vigencia"
                      hint="opcional"
                  >
                      <div className="flex flex-wrap gap-1.5">
                          {PRESETS_DURACION_PAGO.map(preset => (
                              <GovernedButton actionId="membership.payment-types.refresh"
                                  type="button"
                                  key={preset.label}
                                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${tipoPagoDraft.duracionHoras === preset.horas
                                      ? 'border-primary bg-primary/10 text-primary'
                                      : 'border-border text-muted-foreground hover:bg-muted'
                                      }`}
                                  onClick={() => seleccionarDuracionPago(preset.horas)}
                              >
                                  {preset.label} · {preset.horas % 24 === 0 ? `${preset.horas / 24} d` : `${preset.horas} h`}
                              </GovernedButton>
                          ))}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                          <Input
                              type="number"
                              min={0}
                              step="any"
                              placeholder="Cantidad"
                              value={duracionPagoValor}
                              onChange={e => cambiarDuracionPago(e.target.value)}
                              className="h-9 text-sm"
                          />
                          <Select value={duracionUnidad} onValueChange={v => setDuracionUnidad(v as 'MINUTOS' | 'HORAS' | 'DIAS')}>
                              <SelectTrigger className="h-9 w-28 shrink-0 text-sm">
                                  <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="MINUTOS">Minutos</SelectItem>
                                  <SelectItem value="HORAS">Horas</SelectItem>
                                  <SelectItem value="DIAS">Días</SelectItem>
                              </SelectContent>
                          </Select>
                      </div>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                          {formatearDuracion(tipoPagoDraft.duracionHoras)} · define cada cuánto vence una membresía con este tipo de pago.
                      </p>
                  </FieldWrapper>
                  <div className="space-y-2">
                      {tiposPago.map(tipo => (
                          <div
                              key={tipo.codigo}
                              className="flex w-full items-center gap-2 rounded-md border p-2 text-sm"
                          >
                              <GovernedButton actionId="membership.payment-types.edit"
                                  type="button"
                                  className="flex flex-1 items-center justify-between text-left"
                                  onClick={() => {
                                      setTipoPagoDraft(tipo);
                                      setDuracionUnidad(unidadDuracionPago(tipo.duracionHoras ?? 0));
                                  }}
                              >
                                  <span className="flex flex-col">
                                      <span>{tipo.nombre}</span>
                                      <span className="text-[11px] text-muted-foreground">{formatearDuracion(tipo.duracionHoras)}</span>
                                  </span>
                                  <Badge variant={tipo.estado === false ? 'secondary' : 'outline'}>
                                      {tipo.estado === false ? 'Inactivo' : 'Activo'}
                                  </Badge>
                              </GovernedButton>
                              <GovernedButton actionId="membership.payment-types.delete"
                                  type="button"
                                  title={`Eliminar ${tipo.nombre}`}
                                  aria-label={`Eliminar ${tipo.nombre}`}
                                  disabled={eliminandoTipoPagoCodigo === tipo.codigo}
                                  className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                                  onClick={() => void eliminarTipoPago(tipo)}
                              >
                                  {eliminandoTipoPagoCodigo === tipo.codigo
                                      ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      : <Trash2 className="h-3.5 w-3.5" />
                                  }
                              </GovernedButton>
                          </div>
                      ))}
                  </div>
              </div>
              <DialogFooter>
                  <GovernedButton actionId="membership.payment-types.close" id="btn-cerrar-parametrizacion-tipo-pago" variant="outline" onClick={() => setModalTipoPago(false)}>Cerrar</GovernedButton>
                  <GovernedButton actionId="membership.payment-types.save" id="btn-guardar-tipo-pago-membresia" onClick={() => void guardarTipoPago()} disabled={guardandoTipoPago}>
                      {guardandoTipoPago && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Guardar tipo
                  </GovernedButton>
              </DialogFooter>
          </DialogContent>
      </Dialog>
  );
}
