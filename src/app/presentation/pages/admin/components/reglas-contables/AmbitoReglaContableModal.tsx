import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AmbitoReglaContableFormSubmodal from './AmbitoReglaContableFormSubmodal';
import { reglasContablesUi } from './reglasContablesUi';
import AuditoriaResumenCell from './AuditoriaResumenCell';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { useAmbitoReglaContableModal } from './hooks/useAmbitoReglaContableModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_AMBITOS_REGLA } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

export type AmbitoReglaContableModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  onAmbitosActualizados?: () => void;
  title?: string;
  description?: string;
};


/**
 * Modal para parametrizar tipos de ámbito (compra, venta, ambos, etc.)
 * vía `/api/inventario/config/reglas-contables/ambitos`.
 */
export default function AmbitoReglaContableModal({
  open,
  onOpenChange,
  saving = false,
  onAmbitosActualizados,
  title = 'Tipos de ámbito comercial',
  description = 'Parametrice los ámbitos disponibles al asignar reglas contables (compra, venta, compra y venta u otros que defina su operación).',
}: AmbitoReglaContableModalProps): React.ReactElement {
  const {
    ambitos,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminandoCodigo,
    handleGuardada,
    eliminarAmbito,
  } = useAmbitoReglaContableModal({ open, onAmbitosActualizados });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={reglasContablesUi.dialogContent}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-primary" />
              {title}
            </DialogTitle>
            <DialogDescription className={reglasContablesUi.description}>{description}</DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-ambitoreglacontablemodal-1" tema="ámbitos" bloques={AYUDA_AMBITOS_REGLA} />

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
                {ambitos.map((ambito) => (
                  <TableRow key={ambito.codigo} className={reglasContablesUi.tableRowHover}>
                    <TableCell className="font-medium">
                      <span className="flex flex-wrap items-center gap-1">
                        {ambito.codigo}
                        {ambito.esSistema ? (
                          <Badge variant="outline" className={reglasContablesUi.badgeSistema}>
                            Sistema
                          </Badge>
                        ) : null}
                      </span>
                    </TableCell>
                    <TableCell>{ambito.nombre}</TableCell>
                    <TableCell>{ambito.orden}</TableCell>
                    <TableCell>{ambito.estado ? 'Activo' : 'Inactivo'}</TableCell>
                    <TableCell><AuditoriaResumenCell auditoria={ambito.auditoriaResumen} /></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <AuditoriaCrudButton entidad="AMBITO_REGLA_CONTABLE" entidadId={ambito.iud || ambito._id} titulo={`Auditoría de ${ambito.nombre}`} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary"
                          title="Editar"
                          disabled={saving || eliminandoCodigo === ambito.codigo}
                          onClick={() => {
                            setRegistroEditar(ambito);
                            setSubmodalOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          title={ambito.esSistema ? 'Desactivar' : 'Eliminar'}
                          disabled={saving || eliminandoCodigo === ambito.codigo}
                          onClick={() => void eliminarAmbito(ambito)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && ambitos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                      No hay ámbitos parametrizados.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
            <Button
              type="button"
              className={reglasContablesUi.btnPrimary}
              onClick={() => {
                setRegistroEditar(null);
                setSubmodalOpen(true);
              }}
              disabled={saving}
            >
              <Plus className="mr-2 h-4 w-4" />
              Agregar ámbito
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AmbitoReglaContableFormSubmodal
        open={submodalOpen}
        onOpenChange={(next) => {
          setSubmodalOpen(next);
          if (!next) setRegistroEditar(null);
        }}
        saving={saving}
        registro={registroEditar}
        onGuardada={handleGuardada}
      />
    </>
  );
}
