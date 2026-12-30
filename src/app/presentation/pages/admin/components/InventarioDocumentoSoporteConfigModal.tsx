import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';
import React from 'react';
import { clampSequenceDigits, consumeDocNumero, formatDocNumero, labelDocumentoSoporte, nextDocNumero } from '@/app/services/inventario/documentoSoporteNumeracion';
import { Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useInventarioDocumentoSoporteConfigModal } from './hooks/useInventarioDocumentoSoporteConfigModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_CONFIG_DOCUMENTO_SOPORTE } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';
export type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';

export { formatDocNumero, labelDocumentoSoporte, nextDocNumero, consumeDocNumero };
export { defaultDocumentoSoporteTipos } from './hooks/useInventarioDocumentoSoporteConfigModal';

export type InventarioDocumentoSoporteConfigModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (tipos: DocumentoSoporteTipoConfig[]) => void;
};

export default function InventarioDocumentoSoporteConfigModal({
  open,
  onOpenChange,
  onSaved,
}: InventarioDocumentoSoporteConfigModalProps): React.ReactElement {
  const {
    rows,
    draft,
    setDraft,
    savingConfig,
    syncingCodigo,
    activeCount,
    addOrUpdate,
    remove,
    toggleActive,
    reiniciarSecuencia,
    save,
    previewNumero,
  } = useInventarioDocumentoSoporteConfigModal({ open, onOpenChange, onSaved });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[min(980px,calc(100vw-2rem))] max-w-none border-border bg-background text-foreground">
        <DialogHeader>
          <DialogTitle>Parametrización documento soporte</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Define el tipo (código), prefijo y secuencia por documento. Activos: {activeCount}/{rows.length || 0}
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-config-documento-soporte" tema="documento soporte" bloques={AYUDA_CONFIG_DOCUMENTO_SOPORTE} />

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
            <div className="space-y-2">
              <Label>Código *</Label>
              <Input
                value={draft.codigo}
                onChange={(e) => setDraft((p) => ({ ...p, codigo: e.target.value }))}
                placeholder="RECEPCION_OC"
                className="border-input bg-background"
                autoComplete="off"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Prefijo *</Label>
                <Input
                  value={draft.prefijo}
                  onChange={(e) => setDraft((p) => ({ ...p, prefijo: e.target.value }))}
                  placeholder="REC"
                  className="border-input bg-background"
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label>Digitos secuencia</Label>
                <Input
                  type="number"
                  min="1"
                  max="12"
                  value={String(draft.padding ?? 6)}
                  onChange={(e) => setDraft((p) => ({ ...p, padding: clampSequenceDigits(e.target.value) }))}
                  className="border-input bg-background"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Siguiente #</Label>
                <Input
                  type="number"
                  min="1"
                  value={String(draft.siguiente ?? 1)}
                  readOnly
                  className="border-input bg-muted/50"
                  title="Calculado desde inventarioRecepcionCompra al guardar o reiniciar secuencia"
                />
              </div>
              <div className="space-y-2">
                <Label>Activo</Label>
                <Button
                  type="button"
                  variant={draft.activo ? 'secondary' : 'outline'}
                  className="w-full justify-center"
                  onClick={() => setDraft((p) => ({ ...p, activo: !p.activo }))}
                  disabled={savingConfig}
                >
                  {draft.activo ? 'Activo' : 'Inactivo'}
                </Button>
              </div>
            </div>
            <Button type="button" onClick={addOrUpdate} disabled={savingConfig}>
              <Plus className="mr-2 h-4 w-4" />
              Agregar / actualizar
            </Button>
            <p className="rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
              Vista previa del consecutivo: <span className="font-mono text-foreground">{previewNumero}</span>
            </p>
          </div>

          <div className="space-y-2">
            <div className="overflow-x-auto rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Prefijo</TableHead>
                    <TableHead className="text-right">Digitos</TableHead>
                    <TableHead className="text-right">Siguiente</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="w-[200px] text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs">{r.codigo}</TableCell>
                      <TableCell className="font-mono text-xs">{r.prefijo}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{clampSequenceDigits(r.padding)}</TableCell>
                      <TableCell className="text-right font-mono text-xs">{formatDocNumero(r, r.siguiente)}</TableCell>
                      <TableCell className="text-sm text-foreground">{r.activo ? 'Activo' : 'Inactivo'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={
                              savingConfig
                              || syncingCodigo === r.codigo
                              || r.puedeReiniciarSecuencia === false
                              || (r.totalRecepciones ?? 0) > 0
                            }
                            onClick={() => void reiniciarSecuencia(r)}
                            title={
                              (r.totalRecepciones ?? 0) > 0 || r.puedeReiniciarSecuencia === false
                                ? `Bloqueado: hay ${r.totalRecepciones ?? 1} recepcion(es) registradas para este tipo`
                                : 'Reiniciar secuencia a 000001 (solo sin recepciones en inventarioRecepcionCompra)'
                            }
                          >
                            <RotateCcw className={`mr-1 h-3.5 w-3.5 ${syncingCodigo === r.codigo ? 'animate-spin' : ''}`} />
                            Reiniciar
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDraft({ ...r });
                            }}
                            title="Editar"
                          >
                            Editar
                          </Button>
                          <Button type="button" variant="ghost" size="sm" onClick={() => toggleActive(r.id)} title="Activar/Inactivar">
                            {r.activo ? 'Inactivar' : 'Activar'}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            onClick={() => remove(r.id)}
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-6 text-center text-sm text-muted-foreground">
                        No hay tipos configurados.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </div>
            <p className="text-xs text-muted-foreground">
              El consecutivo es unico por tipo y solo lo ocupan recepciones confirmadas (estado APROBADA) en inventarioRecepcionCompra.
              Los borradores PENDIENTE_APROBACION no consumen secuencia. Reiniciar solo si no hay recepciones confirmadas.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={savingConfig}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => void save()} disabled={savingConfig}>
            <Save className="mr-2 h-4 w-4" />
            {savingConfig ? 'Guardando...' : 'Guardar parametrizacion'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

