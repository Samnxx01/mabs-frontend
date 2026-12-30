import Precarga from '@/app/presentation/components/common/Precarga';
import { ExternalLink, Loader2, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { type InventarioProveedor } from '@/app/services/inventarioService';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  RESPONSABILIDADES_OFICIALES,
  useProveedorResponsabilidades,
} from './hooks/useProveedorResponsabilidades';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_RESPONSABILIDADES_PROVEEDOR } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';

const NOMBRE_POR_CODIGO: Record<string, string> = {
  'O-13': 'Gran contribuyente',
  'O-15': 'Autorretenedor',
  'O-23': 'Agente de retención IVA',
  'O-47': 'Régimen simple de tributación',
  'R-99-PN': 'No responsable',
};
const AYUDA_POR_CODIGO: Record<string, string> = {
  'O-13': 'Seleccione si el proveedor figura como gran contribuyente.',
  'O-15': 'Seleccione si el proveedor tiene calidad de autorretenedor.',
  'O-23': 'Seleccione si el proveedor es agente de retención del IVA.',
  'O-47': 'Seleccione si el proveedor pertenece al Régimen Simple de Tributación.',
  'R-99-PN': 'Comodín para facturación electrónica cuando no aplica ninguna de las cuatro responsabilidades anteriores.',
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proveedor: InventarioProveedor | null;
};

/**
 * Parametrización de responsabilidades fiscales DIAN (Lista 48 del RUT) por proveedor.
 * Opciones dinámicas desde el catálogo global `catalogosDian` (dominio DIAN_RESPONSABILIDADES);
 * la asignación se persiste en `responsabilidadesFiscalesProveedor`.
 *
 * Capas y carga:
 * - Cómo se carga la pantalla: diálogo abierto desde presentation/pages/admin/Proveedores.tsx; se monta con la página (sin lazy propio).
 * - Componente → hook (hooks/useProveedorResponsabilidades.ts) → service (inventarioService#listarResponsabilidadesProveedor,
 *   #guardarResponsabilidadesProveedor; reglasContablesService#listarCatalogoCodigos, #sembrarCatalogoCodigosOficiales) → cliente HTTP único.
 * - Orden de peticiones: al abrir, catálogo y asignadas en paralelo; guardar y sembrar son acciones del usuario.
 * - Recarga: al abrir o cambiar de proveedor; sin caché ni socket.
 * El componente solo pinta y delega eventos al hook.
 */
export default function ProveedorResponsabilidadesModal({
  open,
  onOpenChange,
  proveedor,
}: Props): React.ReactElement {
  const {
    proveedorId,
    catalogoOficial,
    seleccion,
    loading,
    saving,
    seeding,
    confirmadoRut,
    setConfirmadoRut,
    toggle,
    cargarCatalogoOficial,
    guardar,
  } = useProveedorResponsabilidades({ open, onOpenChange, proveedor });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Responsabilidades fiscales DIAN
          </DialogTitle>
          <DialogDescription>
            {proveedor
              ? `${proveedor.nombre} · NIT ${proveedor.nit}. Selecciona los códigos que se informarán en los documentos electrónicos DIAN.`
              : 'Selecciona un proveedor.'}
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-proveedorresponsabilidadesmodal-1" tema="responsabilidades fiscales" bloques={AYUDA_RESPONSABILIDADES_PROVEEDOR} />

        <Alert>
          <ShieldCheck className="h-4 w-4" />
          <AlertTitle>Catálogo técnico de facturación electrónica</AlertTitle>
          <AlertDescription>
            La DIAN admite estos cinco códigos. R-99-PN es excluyente y solo corresponde cuando
            no aplica O-13, O-15, O-23 u O-47. Esta selección no modifica el RUT del proveedor.
          </AlertDescription>
        </Alert>

        {loading ? (
          <Precarga variante="seccion" mensaje="Cargando responsabilidades" />
        ) : catalogoOficial.length === 0 ? (
          <div className="space-y-3 rounded-md border border-dashed p-4">
            <p className="text-sm text-muted-foreground">
              El catálogo técnico no está cargado. Puedes registrarlo de forma idempotente desde aquí.
            </p>
            <Button type="button" variant="outline" onClick={() => void cargarCatalogoOficial()} disabled={seeding}>
              {seeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Cargar catálogo oficial DIAN
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {catalogoOficial.length < RESPONSABILIDADES_OFICIALES.length ? (
              <Alert variant="destructive">
                <AlertTitle>Catálogo oficial incompleto</AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>Faltan uno o más códigos admitidos por la DIAN.</p>
                  <Button type="button" variant="outline" size="sm" onClick={() => void cargarCatalogoOficial()} disabled={seeding}>
                    {seeding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                    Completar catálogo oficial
                  </Button>
                </AlertDescription>
              </Alert>
            ) : null}
            {catalogoOficial.map((item) => (
              <div key={item.codigo} className="flex items-start gap-3 rounded-md border px-3 py-3">
                <Checkbox
                  id={`resp-${item.codigo}`}
                  checked={seleccion.includes(item.codigo)}
                  onCheckedChange={() => toggle(item.codigo)}
                  disabled={saving}
                  className="mt-0.5"
                />
                <Label htmlFor={`resp-${item.codigo}`} className="cursor-pointer space-y-1 font-normal">
                  <span className="block">
                    <span className="font-semibold">{item.codigo}</span> — {NOMBRE_POR_CODIGO[item.codigo] || item.nombre}
                  </span>
                  <span className="block text-xs leading-5 text-muted-foreground">
                    {AYUDA_POR_CODIGO[item.codigo] || item.descripcion}
                  </span>
                </Label>
              </div>
            ))}
            <p className="text-xs text-muted-foreground">
              {seleccion.length} responsabilidad(es) seleccionada(s).
            </p>

            <label className="flex items-start gap-3 rounded-md bg-muted/40 p-3 text-sm">
              <Checkbox
                checked={confirmadoRut}
                onCheckedChange={(value) => setConfirmadoRut(value === true)}
                disabled={saving}
                className="mt-0.5"
              />
              <span>
                Confirmo que contrasté esta selección con el RUT vigente del proveedor y que los
                datos corresponden a la operación que se documentará.
              </span>
            </label>

            <a
              href="https://micrositios.dian.gov.co/sistema-de-facturacion-electronica/documentacion-tecnica/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary underline-offset-4 hover:underline"
            >
              Consultar documentación técnica oficial DIAN
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={() => void guardar()}
            disabled={
              saving
              || loading
              || !proveedorId
              || catalogoOficial.length !== RESPONSABILIDADES_OFICIALES.length
              || !confirmadoRut
            }
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar responsabilidades
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
