import Precarga from '@/app/presentation/components/common/Precarga';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { reglasContablesUi } from './reglasContablesUi';
import { useAlcanceReglasOcModal } from './hooks/useAlcanceReglasOcModal';
import { AlcanceReglasOcModalProps } from './hooks/alcanceReglasOcModalTipos';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_ALCANCE_REGLAS_OC } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

export default function AlcanceReglasOcModal(props: AlcanceReglasOcModalProps): React.ReactElement {
  const { open, onOpenChange } = props;
  const {
    guardar,
    catalogo,
    tributos,
    codigoDianImpuesto,
    setCodigoDianImpuesto,
    seleccionados,
    marcarAmbito,
    tenants,
    tenantsCompartidos,
    marcarTenant,
    puedeParametrizar,
    loading,
    saving,
  } = useAlcanceReglasOcModal(props);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={reglasContablesUi.dialogContentSm}>
        <DialogHeader>
          <DialogTitle>Alcance de reglas para órdenes de compra</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            Selecciona los ámbitos cuyas reglas deben aparecer y aplicarse en las órdenes de compra.
            Sin selección, el alcance es dinámico y considera todas las reglas.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-alcancereglasocmodal-1" tema="alcance de reglas en órdenes de compra" bloques={AYUDA_ALCANCE_REGLAS_OC} />

        {loading ? (
          <Precarga variante="seccion" mensaje="Cargando ámbitos" />
        ) : (
          <div className="grid gap-5 py-1">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tributo que calcula la orden</label>
              <Select value={codigoDianImpuesto} onValueChange={setCodigoDianImpuesto} disabled={saving}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona tributo DIAN" />
                </SelectTrigger>
                <SelectContent>
                  {tributos.map((tributo) => (
                    <SelectItem key={tributo.codigo} value={tributo.codigo}>
                      {tributo.codigo} · {tributo.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                La regla aplicable debe heredar este código desde su tipo contable.
              </p>
            </div>

            {/* Tabla 1 — qué tenants comparten las reglas (quién las usa). */}
            <section className="space-y-2">
              <h3 className="text-sm font-medium">Tenants que comparten estas reglas</h3>
              <p className="text-xs text-muted-foreground">
                Los usuarios de los tenants marcados ven y aplican el conjunto de reglas de todos ellos
                en <strong>órdenes de compra, carrito/POS, factura electrónica DIAN</strong> y la matriz
                de aplicación. DIOS raíz aplica el grupo a reglas, tipos, ámbitos y tarifas existentes de todos los propietarios.
                Los tenants marcados también pueden crear, editar y eliminar estas reglas y sus catálogos.
              </p>
              <div className={reglasContablesUi.tableWrap}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className={`${reglasContablesUi.tableHead} w-12`}>Usa</TableHead>
                      <TableHead className={reglasContablesUi.tableHead}>Tenant</TableHead>
                      <TableHead className={`${reglasContablesUi.tableHead} text-right`}>Reglas propias</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tenants.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
                          No hay tenants disponibles.
                        </TableCell>
                      </TableRow>
                    ) : tenants.map((tenant) => (
                      <TableRow key={tenant.tenantId} className={reglasContablesUi.tableRowHover}>
                        <TableCell>
                          <Checkbox
                            checked={tenantsCompartidos.includes(tenant.tenantId)}
                            disabled={saving}
                            onCheckedChange={(checked) => {
                              marcarTenant(tenant.tenantId, checked === true);
                            }}
                          />
                        </TableCell>
                        <TableCell className="text-sm">
                          <span className="font-medium">{tenant.label}</span>
                          {tenant.esActual ? (
                            <span className="ml-2 text-xs text-muted-foreground">(tu tenant)</span>
                          ) : null}
                          {tenant.activo ? null : (
                            <span className="ml-2 text-xs text-muted-foreground">(inactivo)</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-sm tabular-nums">{tenant.totalReglas}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </section>

            {/* Tabla 2 — qué ámbitos entran en la OC (cuáles reglas se consideran). */}
            <section className="space-y-2">
              <h3 className="text-sm font-medium">Ámbitos que aplican a la orden de compra</h3>
              <p className="text-xs text-muted-foreground">
                Sin selección, el alcance es dinámico y considera todas las reglas del tributo.
              </p>
              <div className={reglasContablesUi.tableWrap}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className={`${reglasContablesUi.tableHead} w-12`}>Aplica</TableHead>
                      <TableHead className={reglasContablesUi.tableHead}>Ámbito</TableHead>
                      <TableHead className={reglasContablesUi.tableHead}>Código</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {catalogo.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
                          No hay ámbitos activos.
                        </TableCell>
                      </TableRow>
                    ) : catalogo.map((ambito) => {
                      const codigo = String(ambito.codigo || '').trim().toUpperCase();
                      return (
                        <TableRow key={codigo} className={reglasContablesUi.tableRowHover}>
                          <TableCell>
                            <Checkbox
                              checked={seleccionados.includes(codigo)}
                              disabled={saving}
                              onCheckedChange={(checked) => {
                                  marcarAmbito(codigo, checked === true);
                              }}
                            />
                          </TableCell>
                          <TableCell className="text-sm font-medium">{ambito.nombre}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{codigo}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </section>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button type="button" className={reglasContablesUi.btnPrimary} onClick={() => void guardar()} disabled={loading || saving || !puedeParametrizar}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar alcance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

}
