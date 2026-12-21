import Precarga from '@/app/presentation/components/common/Precarga';
import MembresiaRenovacionFields from '../MembresiaRenovacionFields';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Loader2, Plus, RefreshCw, Pencil } from 'lucide-react';
import { fmtFecha, FieldWrapper, SelectTipoPago, SelectTipoProducto, SelectMetodoPago } from '../ConfiguracionMembresiaPartes';
import type { ConfiguracionMembresiaEstado } from '@/app/hooks/useConfiguracionMembresia';

type Props = Pick<ConfiguracionMembresiaEstado, 'actualizarBeneficioEditar' | 'monedas' | 'loadingMonedas' | 'tiposProducto' | 'metodosPago' | 'loadingOpcionesPago' | 'vigencias' | 'detalleEdicion' | 'formOriginal' | 'cargandoDetalle' | 'errorDetalle' | 'modalAbierto' | 'formEditar' | 'loadingEditar' | 'loadingReglasContables' | 'reglasContables' | 'cerrarEdicion' | 'handleGuardarEdicion' | 'updateEditar' | 'setModalVigencia'>;

/** Sección de configuración de membresías (MembresiaEdicionDialog); solo pinta con el estado que le entrega `useConfiguracionMembresia`. */
export function MembresiaEdicionDialog({ actualizarBeneficioEditar, monedas, loadingMonedas, tiposProducto, metodosPago, loadingOpcionesPago, vigencias, detalleEdicion, formOriginal, cargandoDetalle, errorDetalle, modalAbierto, formEditar, loadingEditar, loadingReglasContables, reglasContables, cerrarEdicion, handleGuardarEdicion, updateEditar, setModalVigencia }: Props) {
  return (
      <Dialog open={modalAbierto} onOpenChange={value => { if (!value) cerrarEdicion(); }}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
              <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-sm">
                      <Pencil className="w-4 h-4 text-primary" />
                      Editar parametrización
                  </DialogTitle>
              </DialogHeader>

              {cargandoDetalle && <Precarga variante="seccion" mensaje="Cargando datos de la membresia" />}
              {errorDetalle && <p role="alert" className="text-sm text-destructive">{errorDetalle}</p>}
              {detalleEdicion && <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Badge variant="outline">{detalleEdicion.esPrecioDefault ? 'Sincronizada con Wompi' : 'Sin sincronizar con Wompi'}</Badge><span>Creada: {fmtFecha(detalleEdicion.creacionDate)}</span></div>}
              {detalleEdicion && <fieldset disabled={loadingEditar} className="space-y-4 py-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldWrapper label="Nombre de la membresía" required>
                          <Input
                              placeholder="Membresía Premium Plus"
                              value={formEditar.nombreMembresia}
                              onChange={e => updateEditar('nombreMembresia', e.target.value)}
                              className="h-9 text-sm"
                          />
                      </FieldWrapper>
                      <FieldWrapper label="Precio" required>
                          <Input
                              type="number" min={1}
                              placeholder="2500"
                              value={formEditar.precioMembresia}
                              onChange={e => updateEditar('precioMembresia', e.target.value)}
                              className="h-9 text-sm"
                          />
                      </FieldWrapper>
                  </div>

                  <FieldWrapper label="Descripción">
                      <Textarea
                          placeholder="Descripción de la membresía."
                          value={formEditar.descripcion}
                          onChange={e => updateEditar('descripcion', e.target.value)}
                          className="text-sm resize-none" rows={2}
                      />
                  </FieldWrapper>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <FieldWrapper label="Tipo de pago" action={
                          <GovernedButton actionId="membership.validity.open" type="button" variant="ghost" size="sm" className="h-6 shrink-0 px-2 text-xs" onClick={() => setModalVigencia(true)}>
                              <Plus className="mr-1 h-3 w-3" /> Parametrizar
                          </GovernedButton>
                      }>
                          <SelectTipoPago tipoPagos={formEditar.tipoPagos} vigenciaMembresiaId={formEditar.vigenciaMembresiaId} vigencias={vigencias}
                              onChange={v => updateEditar('vigenciaMembresiaId', v)} />
                      </FieldWrapper>
                      <FieldWrapper label="Vigencia del enlace">
                          <Select value={formEditar.vigenciaAtribucionId || '__none__'} onValueChange={v => updateEditar('vigenciaAtribucionId', v)}>
                              <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Seleccionar vigencia" /></SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="__none__" disabled>Sin vigencia guardada</SelectItem>
                                  {formEditar.vigenciaAtribucionId && !vigencias.some(v => String(v.id) === formEditar.vigenciaAtribucionId) && <SelectItem value={formEditar.vigenciaAtribucionId}>{detalleEdicion.vigenciaAtribucionLabel || 'Vigencia guardada'}</SelectItem>}
                                  {vigencias.map(v => <SelectItem key={v.id} value={String(v.id)}>{v.nombre} · {v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</SelectItem>)}
                              </SelectContent>
                          </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Tipo de producto">
                          <SelectTipoProducto
                              value={formEditar.tipoProducto}
                              onChange={v => updateEditar('tipoProducto', v)}
                              options={tiposProducto}
                          />
                      </FieldWrapper>
                      <FieldWrapper label="Método de pago">
                          <SelectMetodoPago
                              value={formEditar.metodosPagoCodigos}
                              onChange={v => updateEditar('metodosPagoCodigos', v)}
                              options={metodosPago}
                              loading={loadingOpcionesPago}
                          />
                      </FieldWrapper>
                      <FieldWrapper label="Moneda" required>
                          <Select
                              value={formEditar.monedasId}
                              onValueChange={v => updateEditar('monedasId', v)}
                              disabled={loadingMonedas}
                          >
                              <SelectTrigger className="h-9 text-sm">
                                  <SelectValue placeholder="Seleccionar moneda" />
                              </SelectTrigger>
                              <SelectContent>
                                  {formEditar.monedasId && !monedas.some(m => m.id === formEditar.monedasId) && <SelectItem value={formEditar.monedasId}>{detalleEdicion.monedaLabel || 'Moneda guardada'}</SelectItem>}
                                  {monedas.map(m => (
                                      <SelectItem key={m.id} value={m.id}>{m.monedas}</SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                      </FieldWrapper>
                      <FieldWrapper label="Regla contable">
                          <Select
                              value={formEditar.reglaContableCodigo || '__none__'}
                              onValueChange={v => updateEditar('reglaContableCodigo', v === '__none__' ? '' : v)}
                              disabled={loadingReglasContables}
                          >
                              <SelectTrigger className="h-9 text-sm">
                                  <SelectValue placeholder={loadingReglasContables ? <Precarga variante="linea" mensaje="Cargando" /> : 'Seleccionar regla'} />
                              </SelectTrigger>
                              <SelectContent>
                                  <SelectItem value="__none__">Sin regla contable</SelectItem>
                                  {formEditar.reglaContableCodigo && !reglasContables.some(regla => regla.codigo === formEditar.reglaContableCodigo) && <SelectItem value={formEditar.reglaContableCodigo}>{detalleEdicion.reglaContableLabel || formEditar.reglaContableCodigo} (guardada)</SelectItem>}
                                  {reglasContables.map(regla => (
                                      <SelectItem key={regla.codigo} value={regla.codigo}>
                                          {regla.nombre} · {regla.codigo}
                                      </SelectItem>
                                  ))}
                              </SelectContent>
                          </Select>
                      </FieldWrapper>
                  </div>
                      <div className="space-y-2 sm:col-span-2">
                          <Label>Beneficios visibles en el checkout</Label>
                          <p className="text-xs text-muted-foreground">Personaliza hasta cuatro textos. Deja vacio un beneficio para ocultarlo.</p>
                          {[0, 1, 2, 3].map(index => <Input key={index} aria-label={'Beneficio ' + (index + 1)} id={'beneficio-editar-' + index} maxLength={200} placeholder={'Beneficio ' + (index + 1)} value={formEditar.beneficios[index] || ''} onChange={event => actualizarBeneficioEditar(index, event.target.value)} />)}
                      </div>
                      <MembresiaRenovacionFields vigencias={vigencias} onParametrizarVigencias={() => setModalVigencia(true)} id="renovacion-editar" value={formEditar.renovacion} onChange={value => updateEditar('renovacion', value)} reglas={reglasContables} disabled={loadingEditar} />
              </fieldset>}

              <DialogFooter className="gap-2 pt-2">
                  <GovernedButton actionId="membership.edit.cancel"
                      variant="ghost" size="sm"
                      onClick={cerrarEdicion}
                      disabled={loadingEditar}
                  >
                      Cancelar
                  </GovernedButton>
                  <GovernedButton actionId="membership.prices.save"
                      size="sm"
                      onClick={handleGuardarEdicion}
                      disabled={loadingEditar || cargandoDetalle || !formOriginal}
                      className="gap-2"
                  >
                      {loadingEditar
                          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          : <RefreshCw className="w-3.5 h-3.5" />
                      }
                      Guardar cambios
                  </GovernedButton>
              </DialogFooter>
          </DialogContent>
      </Dialog>
  );
}
