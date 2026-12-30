import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

import { useAlcanceMetodosPago } from '../hooks/useAlcanceMetodosPago';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ALCANCE_METODOS_PAGO } from '@/app/presentation/components/ayuda/contenidos/ayudaFacturacion';

type Props = { open: boolean; onClose: () => void; onSaved: () => void };
export default function AlcanceMetodosPagoModal({ open, onClose, onSaved }: Props) {
  const { tenants, seleccionados, loading, errorCarga, saving, marcar, guardar, puedeParametrizar } = useAlcanceMetodosPago({ open, onClose, onSaved });
  return <Dialog open={open} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>Dar alcance SA / TG</DialogTitle>
        <DialogDescription>DIOS raíz aplica los tenants seleccionados a los métodos de pago y catálogos existentes y futuros, aunque tengan otro propietario. Conserva sus estados y propietarios.</DialogDescription>
      </DialogHeader>
      <AyudaFlujo id="btn-ayuda-alcance-metodos-pago" tema="alcance de métodos de pago" bloques={AYUDA_ALCANCE_METODOS_PAGO} />
      <div className="max-h-72 overflow-y-auto space-y-3">
        {!loading && !puedeParametrizar && <p className="text-sm">Solo DIOS con tenant raíz puede parametrizar el alcance.</p>}
        {loading ? <Precarga variante="seccion" mensaje="Cargando tenants" /> : errorCarga ? <p>No se pudo cargar el alcance. Cierra y vuelve a abrir.</p> : tenants.map((tenant) => <label key={tenant.tenantId} className="flex items-center gap-3">
          <Checkbox disabled={saving || tenant.esActual} checked={tenant.esActual || seleccionados.includes(tenant.tenantId)} onCheckedChange={(checked) => marcar(tenant.tenantId, checked === true)} />
          <span>{tenant.label}{tenant.esActual ? ' (propietario)' : ''}</span>
        </label>)}
      </div>
      <DialogFooter><Button variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button><Button disabled={loading || errorCarga || saving || !puedeParametrizar} onClick={() => void guardar()}>{saving ? 'Guardando...' : 'Guardar alcance'}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
