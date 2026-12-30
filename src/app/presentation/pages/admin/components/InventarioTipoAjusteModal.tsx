import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTiposAjusteCatalogo } from '@/app/hooks/inventario/useTiposAjusteCatalogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import InventarioTipoAjusteFormSubmodal from './inventario-ajuste/InventarioTipoAjusteFormSubmodal';
import { catalogoAjusteUi } from './inventario-ajuste/inventarioAjusteCatalogStyles';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_TIPOS_AJUSTE } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

type InventarioTipoAjusteModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  saving?: boolean;
  onTiposActualizados?: () => void;
};

/**
 * Capas y carga:
 * - Carga: directa (import estático) desde InventarioAjustesTab; el diálogo está siempre montado y no pide datos mientras está cerrado.
 * - Componente → hook (hooks/inventario/useTiposAjusteCatalogo) → service (services/inventarioService#listarTiposAjusteAdmin, #eliminarTipoAjuste) → cliente HTTP único (services/api).
 * - Peticiones: GET .../ajustes/tipos/admin al abrir; DELETE .../ajustes/tipos/{codigo} por acción del usuario.
 * - Recarga: después de guardar o eliminar. Paginación, caché y socket: NO EXISTE.
 */
export default function InventarioTipoAjusteModal({
  open,
  onOpenChange,
  saving = false,
  onTiposActualizados,
}: InventarioTipoAjusteModalProps): React.ReactElement {
  const {
    tipos, loading, eliminandoCodigo, submodalOpen, registroEditar,
    abrirCrear, abrirEditar, eliminarTipo, handleGuardado, cambiarSubmodal,
  } = useTiposAjusteCatalogo({ open, onTiposActualizados });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={catalogoAjusteUi.dialogContent}>
          <DialogHeader>
            <DialogTitle>Tipos de ajuste parametrizados</DialogTitle>
            <DialogDescription className={catalogoAjusteUi.description}>
              Catálogo de tipos con dirección de entrada o salida en kardex. Solo comprobantes APROBADOS y confirmados al solicitar ajustes.
            </DialogDescription>
          </DialogHeader>
          <AyudaFlujo id="btn-ayuda-inventariotipoajustemodal-1" tema="tipos de ajuste" bloques={AYUDA_TIPOS_AJUSTE} />

          <div className={catalogoAjusteUi.tableWrap}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={catalogoAjusteUi.tableHead}>Código</TableHead>
                  <TableHead className={catalogoAjusteUi.tableHead}>Nombre</TableHead>
                  <TableHead className={catalogoAjusteUi.tableHead}>Dirección</TableHead>
                  <TableHead className={catalogoAjusteUi.tableHead}>Estado</TableHead>
                  <TableHead className={`${catalogoAjusteUi.tableHead} text-right`}>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tipos.map((tipo) => (
                  <TableRow key={tipo.codigo} className={catalogoAjusteUi.tableRowHover}>
                    <TableCell className="font-medium">{tipo.codigo}</TableCell>
                    <TableCell>{tipo.nombre}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={tipo.direccion === 'POSITIVO' ? catalogoAjusteUi.badgeEntrada : catalogoAjusteUi.badgeSalida}
                      >
                        {tipo.direccion}
                      </Badge>
                    </TableCell>
                    <TableCell>{tipo.estado ? 'Activo' : 'Inactivo'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary"
                          title="Editar"
                          disabled={saving || eliminandoCodigo === tipo.codigo}
                          onClick={() => abrirEditar(tipo)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          title="Eliminar"
                          disabled={saving || eliminandoCodigo === tipo.codigo}
                          onClick={() => void eliminarTipo(tipo)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && tipos.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                      No hay tipos de ajuste parametrizados.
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
              className={catalogoAjusteUi.btnPrimary}
              onClick={abrirCrear}
              disabled={saving}
            >
              <Plus className="mr-2 h-4 w-4" />
              Agregar tipo de ajuste
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InventarioTipoAjusteFormSubmodal
        open={submodalOpen}
        onOpenChange={cambiarSubmodal}
        saving={saving}
        registro={registroEditar}
        onGuardado={handleGuardado}
      />
    </>
  );
}
