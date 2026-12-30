import { Percent, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import TarifaReglaContableFormSubmodal from './TarifaReglaContableFormSubmodal';
import { reglasContablesUi } from './reglasContablesUi';
import AuditoriaResumenCell from './AuditoriaResumenCell';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { useTarifaReglaContableModal } from './hooks/useTarifaReglaContableModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TARIFAS_REGLA } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

export type TarifaReglaContableModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  onTarifasActualizadas?: () => void;
  tiposRefreshKey?: number;
  ambitosRefreshKey?: number;
};


export default function TarifaReglaContableModal({
  open, onOpenChange, saving = false, onTarifasActualizadas, tiposRefreshKey = 0, ambitosRefreshKey = 0,
}: TarifaReglaContableModalProps): React.ReactElement {
  const {
    tarifas,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminando,
    labelTipo,
    cargar,
    reactivarTarifa,
    eliminarTarifa,
  } = useTarifaReglaContableModal({ open, onTarifasActualizadas, tiposRefreshKey });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={reglasContablesUi.dialogContent}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-primary" />
              Tarifas (%)
            </DialogTitle>
            <DialogDescription className={reglasContablesUi.description}>
              Porcentajes parametrizados para asignar rápidamente a las reglas contables.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-tarifareglacontablemodal-1" tema="tarifas" bloques={AYUDA_TARIFAS_REGLA} />
          <div className={reglasContablesUi.tableWrap}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={reglasContablesUi.tableHead}>Código</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Nombre</TableHead>
                  <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Valor %</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Tipo</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Estado</TableHead>
                  <TableHead className={reglasContablesUi.tableHead}>Auditoría</TableHead>
                  <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tarifas.map((t) => (
                  <TableRow key={t.codigo}>
                    <TableCell className="font-medium">
                      {t.codigo}
                      {t.esSistema ? <Badge variant="outline" className={`ml-1 ${reglasContablesUi.badgeSistema}`}>Sistema</Badge> : null}
                    </TableCell>
                    <TableCell>{t.nombre}</TableCell>
                    <TableCell className="text-right">{Number(t.valor).toFixed(2)}</TableCell>
                    <TableCell>{t.tipoReglaCodigo ? labelTipo(t.tipoReglaCodigo) : '—'}</TableCell>
                    <TableCell>{t.estado ? 'Activa' : 'Inactiva'}</TableCell>
                    <TableCell><AuditoriaResumenCell auditoria={t.auditoriaResumen} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <AuditoriaCrudButton entidad="TARIFA_REGLA_CONTABLE" entidadId={t.iud || t._id} titulo={`Auditoría de ${t.nombre}`} />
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
                            onClick={() => void reactivarTarifa(t)}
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
                            onClick={() => void eliminarTarifa(t)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && !tarifas.length ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-6 text-center text-muted-foreground">
                      No hay tarifas parametrizadas.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cerrar</Button>
            <Button type="button" className={reglasContablesUi.btnPrimary} onClick={() => { setRegistroEditar(null); setSubmodalOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" /> Agregar tarifa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <TarifaReglaContableFormSubmodal
        open={submodalOpen}
        onOpenChange={(n) => { setSubmodalOpen(n); if (!n) setRegistroEditar(null); }}
        saving={saving}
        registro={registroEditar}
        tiposRefreshKey={tiposRefreshKey}
        ambitosRefreshKey={ambitosRefreshKey}
        onGuardada={() => { void cargar(); onTarifasActualizadas?.(); }}
      />
    </>
  );
}
