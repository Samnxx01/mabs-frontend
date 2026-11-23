import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Loader2, ShieldAlert, Trash2 } from 'lucide-react';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardEliminarUsuarioAlert); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardEliminarUsuarioAlert({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { getUsuarioNombre, getUsuarioRol, getUsuarioPerfil, handleDeleteUser, deletingUserId, deleteCandidate, setDeleteCandidate } = ctx;
  return (
      <AlertDialog
        open={!!deleteCandidate}
        onOpenChange={(open) => {
          if (!open && !deletingUserId) setDeleteCandidate(null);
        }}
      >
        <AlertDialogContent className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-md flex-col gap-0 overflow-hidden border-destructive/30 p-0 sm:max-h-[calc(100dvh-2rem)]">
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 pb-3 [scrollbar-gutter:stable] sm:p-5 sm:pb-4">
            <AlertDialogHeader className="sm:grid-cols-[auto_1fr] sm:items-start sm:text-left">
              <AlertDialogMedia className="bg-destructive/10 text-destructive ring-1 ring-destructive/20">
                <ShieldAlert className="h-6 w-6" />
              </AlertDialogMedia>
              <div className="space-y-1.5">
                <AlertDialogTitle className="pr-6 text-base font-semibold leading-snug sm:pr-0 sm:text-lg">
                  Eliminar usuario definitivamente
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Se eliminará únicamente su registro RegisUsu. Esta acción no se puede deshacer.
                </AlertDialogDescription>
              </div>
            </AlertDialogHeader>

            <div className="mt-4 rounded-lg border bg-muted/35 p-3">
              <p className="font-medium text-foreground">
                {deleteCandidate ? getUsuarioNombre(deleteCandidate) : ''}
              </p>
              <p className="mt-0.5 break-all text-sm text-muted-foreground">
                {String(deleteCandidate?.correo || deleteCandidate?.email || 'Sin correo')}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="outline">{deleteCandidate ? getUsuarioRol(deleteCandidate) : ''}</Badge>
                <Badge variant="secondary">{deleteCandidate ? getUsuarioPerfil(deleteCandidate) : ''}</Badge>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm">
              <p className="font-medium text-destructive">Se eliminará:</p>
              <p className="mt-2 text-muted-foreground">• Solamente el documento de la colección RegisUsu</p>
              <p className="mt-2 text-xs text-muted-foreground">Las demás colecciones relacionadas no serán modificadas.</p>
            </div>
          </div>

          <AlertDialogFooter className="m-0 shrink-0 flex-col-reverse gap-2 rounded-none border-t bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:flex-row sm:px-5 sm:py-4">
            <AlertDialogCancel className="m-0 w-full sm:w-auto" disabled={!!deletingUserId}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={!!deletingUserId}
              onClick={(event) => {
                event.preventDefault();
                void handleDeleteUser();
              }}
              className="w-full gap-2 whitespace-normal sm:w-auto"
            >
              {deletingUserId
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <Trash2 className="h-4 w-4" />}
              {deletingUserId ? 'Eliminando...' : 'Sí, eliminar definitivamente'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
