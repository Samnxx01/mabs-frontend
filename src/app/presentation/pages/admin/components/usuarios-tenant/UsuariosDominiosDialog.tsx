import { Globe } from 'lucide-react';
import { PanelParametrizacion } from '@/app/modules/parametrizacion-sistema/components/PanelParametrizacion';
import type { UsuariosTenantEstado } from '@/app/presentation/pages/admin/hooks/useUsuariosTenant';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Diálogo del botón Dominios: muestra el panel central de dominios, URLs y claves. */
export function UsuariosDominiosDialog({ ctx }: { ctx: UsuariosTenantEstado }): React.ReactElement {
  const { modalDominios, setModalDominios } = ctx;
  return (
    <Dialog open={modalDominios} onOpenChange={setModalDominios}>
      <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-4xl bg-card text-card-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" /> Dominios y claves
          </DialogTitle>
        </DialogHeader>
        <PanelParametrizacion />
      </DialogContent>
    </Dialog>
  );
}
