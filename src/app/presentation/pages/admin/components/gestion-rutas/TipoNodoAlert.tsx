import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'confirmDeleteNodeType' | 'nodeTypeToDelete' | 'setNodeTypeToDelete'>;

/** Sección de la pantalla Gestión de Rutas (TipoNodoAlert); solo pinta con el estado que le entrega `useGestionRutas`. */
export function TipoNodoAlert({ confirmDeleteNodeType, nodeTypeToDelete, setNodeTypeToDelete }: Props) {
  return (
    <AlertDialog open={!!nodeTypeToDelete} onOpenChange={(open) => { if (!open) setNodeTypeToDelete(''); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Gestionar tipo de nodo?</AlertDialogTitle>
          <AlertDialogDescription>
            El SuperAdmin eliminará el registro permanentemente. El TenantGlobal lo desactivará.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => void confirmDeleteNodeType()}>
            Confirmar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
