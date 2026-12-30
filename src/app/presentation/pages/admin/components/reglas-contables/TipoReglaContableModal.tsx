import { Pencil, Plus, RotateCcw, Tag, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import TipoReglaContableFormSubmodal from './TipoReglaContableFormSubmodal';
import { reglasContablesUi } from './reglasContablesUi';
import AuditoriaResumenCell from './AuditoriaResumenCell';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { useTipoReglaContableModal } from './hooks/useTipoReglaContableModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TIPOS_REGLA_CONTABLE } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

export type TipoReglaContableModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  onTiposActualizados?: () => void;
};


export default function TipoReglaContableModal({
  open, onOpenChange, saving = false, onTiposActualizados,
}: TipoReglaContableModalProps): React.ReactElement {
  const {
    tipos,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminando,
    cargar,
    reactivarTipo,
    eliminarTipo,
  } = useTipoReglaContableModal({ open, onTiposActualizados });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={reglasContablesUi.dialogContent}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-primary" />
              Tipos de regla contable
            </DialogTitle>
            <DialogDescription className={reglasContablesUi.description}>
              Parametrice IVA, retenciones, márgenes y demás tipos usados al crear reglas.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-tiporeglacontablemodal-1" tema="tipos de regla contable" bloques={AYUDA_TIPOS_REGLA_CONTABLE} />
          <div className={reglasContablesUi.tableWrap}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={reglasContablesUi.tableHead}>Código</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Nombre</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Orden</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Estado</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Auditoría</TableHead>
                  <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tipos.map((t) => (
                  <TableRow key={t.codigo}>
                    <TableCell className="font-medium">
                      {t.codigo}
                      {t.esSistema ? <Badge variant="outline" className={`ml-1 ${reglasContablesUi.badgeSistema}`}>Sistema</Badge> : null}
                    </TableCell>
                    <TableCell>{t.nombre}</TableCell>
                    <TableCell>{t.orden}</TableCell>
                    <TableCell>{t.estado ? 'Activo' : 'Inactivo'}</TableCell>
                    <TableCell><AuditoriaResumenCell auditoria={t.auditoriaResumen} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <AuditoriaCrudButton entidad="TIPO_REGLA_CONTABLE" entidadId={t.iud || t._id} titulo={`Auditoría de ${t.nombre}`} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary"
                          title="Editar"
                          disabled={saving || eliminando === t.codigo}
                          onClick={() => {
                            setRegistroEditar(t);
                            setSubmodalOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {t.esSistema && !t.estado ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-primary"
                            title="Reactivar"
                            disabled={saving || eliminando === t.codigo}
                            onClick={() => void reactivarTipo(t)}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive"
                            title={t.esSistema ? 'Desactivar' : 'Eliminar'}
                            disabled={saving || eliminando === t.codigo}
                            onClick={() => void eliminarTipo(t)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && !tipos.length ? (
                  <TableRow><TableCell colSpan={6} className="py-6 text-center text-muted-foreground">Sin tipos.</TableCell></TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
            <Button type="button" className={reglasContablesUi.btnPrimary} onClick={() => { setRegistroEditar(null); setSubmodalOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" /> Agregar tipo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <TipoReglaContableFormSubmodal
        open={submodalOpen}
        onOpenChange={(n) => { setSubmodalOpen(n); if (!n) setRegistroEditar(null); }}
        saving={saving}
        registro={registroEditar}
        onGuardada={() => { void cargar(); onTiposActualizados?.(); }}
      />
    </>
  );
}
