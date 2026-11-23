import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Loader2, LogOut } from 'lucide-react';
import type { DashboardEstado } from '@/app/presentation/pages/admin/hooks/useDashboard';

/** Sección de Dashboard de administración (DashboardCierreSesionAlert); solo pinta con el ctx que le entrega `useDashboard`. */
export function DashboardCierreSesionAlert({ ctx }: { ctx: DashboardEstado }): React.ReactElement {
  const { getUsuarioNombre, handleCloseUserSession, sessionCloseCandidate, setSessionCloseCandidate, closingSessionUserId } = ctx;
  return (
      <AlertDialog
        open={!!sessionCloseCandidate}
        onOpenChange={(open) => {
          if (!open && !closingSessionUserId) setSessionCloseCandidate(null);
        }}
      >
        <AlertDialogContent className="max-w-md border-amber-500/50">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-amber-500/15 text-amber-700">
              <LogOut className="h-5 w-5" />
            </AlertDialogMedia>
            <AlertDialogTitle>¿Cerrar las sesiones del usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Se invalidarán todas las sesiones activas de <strong>{sessionCloseCandidate ? getUsuarioNombre(sessionCloseCandidate) : ''}</strong>. La acción quedará registrada en auditoría.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!closingSessionUserId}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!closingSessionUserId}
              onClick={(event) => {
                event.preventDefault();
                void handleCloseUserSession();
              }}
              className="gap-2"
            >
              {closingSessionUserId
                ? <Loader2 className="h-4 w-4 animate-spin" />
                : <LogOut className="h-4 w-4" />}
              {closingSessionUserId ? 'Cerrando...' : 'Sí, cerrar sesiones'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
  );
}
