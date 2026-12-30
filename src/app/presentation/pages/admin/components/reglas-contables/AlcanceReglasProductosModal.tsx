import Precarga from '@/app/presentation/components/common/Precarga';
import { Loader2, Save } from 'lucide-react';

import { useAlcanceReglasProductos } from '@/app/hooks/productos/useAlcanceReglasProductos';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { reglasContablesUi } from './reglasContablesUi';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ALCANCE_REGLAS_PRODUCTOS } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (ambitos: string[]) => void;
};

/**
 * Capas y carga:
 * - Lazy: import() desde GestionProductos, la primera vez que se abre.
 * - Componente → hook (hooks/productos/useAlcanceReglasProductos) → services (inventarioService#obtenerConfig y
 *   #actualizarConfigProductos; reglasContablesService#listarAmbitosActivos) → cliente HTTP (services/api).
 * - Peticiones: al abrir, dos en paralelo; guardar por acción del usuario.
 * - Recarga: cada apertura; sin caché ni socket.
 */
export default function AlcanceReglasProductosModal({
  open,
  onOpenChange,
  onSaved,
}: Props): React.ReactElement {
  const { catalogo, seleccionados, loading, saving, marcar, guardar } = useAlcanceReglasProductos({ open, onOpenChange, onSaved });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={reglasContablesUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>Alcance de reglas para productos</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            Selecciona los ámbitos cuyas reglas se pueden asignar en el formulario de productos.
            Sin selección se mostrarán todas las reglas activas.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-alcancereglasproductosmodal-1" tema="alcance de reglas en productos" bloques={AYUDA_ALCANCE_REGLAS_PRODUCTOS} />
        {loading ? (
          <Precarga variante="seccion" mensaje="Cargando ámbitos" />
        ) : (
          <div className="grid max-h-72 gap-3 overflow-auto py-1">
            {catalogo.map((ambito) => {
              const codigo = String(ambito.codigo || '').trim().toUpperCase();
              return (
                <label key={codigo} className="flex items-center gap-3 rounded-md border px-3 py-2 text-sm">
                  <Checkbox
                    checked={seleccionados.includes(codigo)}
                    disabled={saving}
                    onCheckedChange={(checked) => marcar(codigo, checked === true)}
                  />
                  <span><span className="font-medium">{ambito.nombre}</span> <span className="text-muted-foreground">({codigo})</span></span>
                </label>
              );
            })}
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button type="button" className={reglasContablesUi.btnPrimary} onClick={() => void guardar()} disabled={loading || saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar alcance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
