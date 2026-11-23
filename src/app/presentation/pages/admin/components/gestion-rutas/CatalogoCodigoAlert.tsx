import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'confirmDeleteCatalogoCodigo' | 'catalogoCodigoToDelete' | 'setCatalogoCodigoToDelete'>;

/** Sección de la pantalla Gestión de Rutas (CatalogoCodigoAlert); solo pinta con el estado que le entrega `useGestionRutas`. */
export function CatalogoCodigoAlert({ confirmDeleteCatalogoCodigo, catalogoCodigoToDelete, setCatalogoCodigoToDelete }: Props) {
  return (
    <AlertDialog open={!!catalogoCodigoToDelete} onOpenChange={(open) => { if (!open) setCatalogoCodigoToDelete(''); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Gestionar codigo del catálogo?</AlertDialogTitle>
          <AlertDialogDescription>
            El SuperAdmin eliminará el registro permanentemente. El TenantGlobal lo desactivará. Esta acción afecta el scope del tenant actual.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => void confirmDeleteCatalogoCodigo()}>
            Confirmar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
