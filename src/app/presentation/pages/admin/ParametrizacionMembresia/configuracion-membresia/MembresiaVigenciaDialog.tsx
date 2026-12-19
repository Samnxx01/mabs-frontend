import { GovernedButton } from '@/app/presentation/actions/GovernedButton';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Pencil, Trash2 } from 'lucide-react';
import { FieldWrapper } from '../ConfiguracionMembresiaPartes';
import type { ConfiguracionMembresiaEstado } from '@/app/hooks/useConfiguracionMembresia';

type Props = Pick<ConfiguracionMembresiaEstado, 'vigencias' | 'modalVigencia' | 'setModalVigencia' | 'vigenciaEditandoId' | 'vigenciaDraft' | 'setVigenciaDraft' | 'guardarVigencia' | 'editarVigencia' | 'cancelarEdicionVigencia' | 'eliminarVigencia'>;

/** Sección de configuración de membresías (MembresiaVigenciaDialog); solo pinta con el estado que le entrega `useConfiguracionMembresia`. */
export function MembresiaVigenciaDialog({ vigencias, modalVigencia, setModalVigencia, vigenciaEditandoId, vigenciaDraft, setVigenciaDraft, guardarVigencia, editarVigencia, cancelarEdicionVigencia, eliminarVigencia }: Props) {
  return (
      <Dialog open={modalVigencia} onOpenChange={setModalVigencia}>
          <DialogContent className="sm:max-w-lg">
              <DialogHeader><DialogTitle>Catálogo de vigencias de enlaces</DialogTitle></DialogHeader>
              <p className="text-xs text-muted-foreground">La vigencia comienza cuando se abre el enlace. Sin límite conserva la atribución hasta completar la venta. Las vigencias con tiempo también se ofrecen como vigencia de la renovación.</p>
              <FieldWrapper label="Nombre" required>
                  <Input value={vigenciaDraft.nombre} onChange={e => setVigenciaDraft(p => ({ ...p, nombre: e.target.value }))} placeholder="24 horas" />
              </FieldWrapper>
              <div className="grid grid-cols-3 gap-3">
                  <FieldWrapper label="Tipo">
                      <Select value={vigenciaDraft.tipo} onValueChange={(tipo: 'CON_LIMITE' | 'SIN_LIMITE') => setVigenciaDraft(p => ({ ...p, tipo }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="CON_LIMITE">Con límite</SelectItem><SelectItem value="SIN_LIMITE">Sin límite</SelectItem></SelectContent>
                      </Select>
                  </FieldWrapper>
                  {vigenciaDraft.tipo === 'CON_LIMITE' && <>
                      <FieldWrapper label="Tiempo"><Input type="number" min={1} value={vigenciaDraft.valor} onChange={e => setVigenciaDraft(p => ({ ...p, valor: e.target.value }))} /></FieldWrapper>
                      <FieldWrapper label="Unidad">
                          <Select value={vigenciaDraft.unidad} onValueChange={(unidad: 'MINUTOS' | 'HORAS' | 'DIAS') => setVigenciaDraft(p => ({ ...p, unidad }))}>
                              <SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="MINUTOS">Minutos</SelectItem><SelectItem value="HORAS">Horas</SelectItem><SelectItem value="DIAS">Días</SelectItem></SelectContent>
                          </Select>
                      </FieldWrapper>
                  </>}
              </div>
              <div className="space-y-2 rounded-md border p-3 text-xs">
                  {vigencias.length === 0 ? 'No hay vigencias parametrizadas.' : vigencias.map(v => (
                      <div key={v.id} className={`flex items-center justify-between gap-2 ${String(v.id) === vigenciaEditandoId ? 'font-semibold' : ''}`}>
                          <span className="truncate">{v.nombre}</span>
                          <div className="flex items-center gap-1">
                              <Badge variant="secondary">{v.tipo === 'SIN_LIMITE' ? 'Sin límite' : `${v.valor} ${v.unidad?.toLowerCase()}`}</Badge>
                              {v.editable !== false && <>
                                  <GovernedButton actionId="membership.validity.edit" type="button" variant="ghost" size="sm" className="h-6 w-6 p-0" title="Editar vigencia" onClick={() => editarVigencia(v)}>
                                      <Pencil className="w-3.5 h-3.5" />
                                  </GovernedButton>
                                  <GovernedButton actionId="membership.validity.delete" type="button" variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive" title="Eliminar vigencia" onClick={() => void eliminarVigencia(v)}>
                                      <Trash2 className="w-3.5 h-3.5" />
                                  </GovernedButton>
                              </>}
                          </div>
                      </div>
                  ))}
              </div>
              <DialogFooter>
                  {vigenciaEditandoId && <GovernedButton actionId="membership.validity.close" variant="ghost" onClick={cancelarEdicionVigencia}>Cancelar edición</GovernedButton>}
                  <GovernedButton actionId="membership.validity.close" variant="outline" onClick={() => { cancelarEdicionVigencia(); setModalVigencia(false); }}>Cerrar</GovernedButton>
                  <GovernedButton actionId="membership.validity.save" onClick={() => void guardarVigencia()}>{vigenciaEditandoId ? 'Actualizar vigencia' : 'Guardar vigencia'}</GovernedButton>
              </DialogFooter>
          </DialogContent>
      </Dialog>
  );
}
