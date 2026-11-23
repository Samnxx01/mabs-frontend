import { Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { NOMBRE_CONTENEDOR_MANUAL, CONTENEDOR_RAIZ, getContenedorLabel, getContenedorTreeLabel } from '../../hooks/tenantDbManagerTipos';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Props = Pick<TenantDbManagerEstado, 'contenedoresActualesTenant' | 'nombresExistentesTenant' | 'handleCrearContenedor' | 'apisDominios' | 'dlgParametrizacion' | 'setDlgParametrizacion' | 'tenantParaParametrizar' | 'setTenantParaParametrizar' | 'formContenedor' | 'setFormContenedor' | 'nombreContenedorSeleccionado' | 'setNombreContenedorSeleccionado' | 'parametrizacionLoading'>;

/** Sección de Conexiones de BD por Tenant (TenantDbParametrizacionDialog); solo pinta con el estado que le entrega `useTenantDbManager`. */
export function TenantDbParametrizacionDialog({ contenedoresActualesTenant, nombresExistentesTenant, handleCrearContenedor, apisDominios, dlgParametrizacion, setDlgParametrizacion, tenantParaParametrizar, setTenantParaParametrizar, formContenedor, setFormContenedor, nombreContenedorSeleccionado, setNombreContenedorSeleccionado, parametrizacionLoading }: Props) {
  return (
      <Dialog open={dlgParametrizacion} onOpenChange={v => { setDlgParametrizacion(v); if (!v) setTenantParaParametrizar(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Parametrizar contenedores
            </DialogTitle>
          </DialogHeader>

          {tenantParaParametrizar && (
            <div className="space-y-4 py-2">
              <div className="rounded-md bg-muted px-3 py-2 text-sm">
                <p className="font-medium">
                  {typeof tenantParaParametrizar.corporativo === 'object' && tenantParaParametrizar.corporativo?.razon_social
                    ? tenantParaParametrizar.corporativo.razon_social
                    : `Tenant ${tenantParaParametrizar.iud?.slice(0, 8)}...`}
                </p>
              </div>

              {/* Formulario + lista */}
              <div className="space-y-3 border-b pb-4">
                <h3 className="font-medium text-sm">Crear nuevo contenedor</h3>

                <div className="space-y-1">
                  <Label htmlFor="cont-parent">Jerarquía del contenedor</Label>
                  <select
                    id="cont-parent"
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 w-full"
                    value={formContenedor.parentContenedorId || CONTENEDOR_RAIZ}
                    onChange={e => setFormContenedor(f => ({
                      ...f,
                      parentContenedorId: e.target.value === CONTENEDOR_RAIZ ? '' : e.target.value,
                    }))}
                  >
                    <option value={CONTENEDOR_RAIZ}>Crear como contenedor raíz</option>
                    {contenedoresActualesTenant.map((contenedor, idx) => (
                      <option key={contenedor.iud || `cont-${idx}`} value={contenedor.iud}>
                        Crear debajo de: {getContenedorTreeLabel(contenedor)}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Si eliges un padre, la secuencia se calculará entre sus subnodos hermanos.
                  </p>
                </div>

                {nombresExistentesTenant.length > 0 && (
                  <div className="space-y-1">
                    <Label htmlFor="cont-nombre-template">Usar nombre existente</Label>
                    <select
                      id="cont-nombre-template"
                      className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 w-full"
                      value={nombreContenedorSeleccionado}
                      onChange={e => {
                        const valor = e.target.value;
                        setNombreContenedorSeleccionado(valor);

                        if (valor === NOMBRE_CONTENEDOR_MANUAL) {
                          setFormContenedor(prev => ({ ...prev, nombre: '' }));
                          return;
                        }

                        if (valor) {
                          setFormContenedor(prev => ({ ...prev, nombre: valor }));
                        }
                      }}
                    >
                      {nombresExistentesTenant.length > 1 && (
                        <option value="">Selecciona un nombre existente</option>
                      )}
                      {nombresExistentesTenant.map(nombre => (
                        <option key={nombre} value={nombre}>
                          {nombre}
                        </option>
                      ))}
                      <option value={NOMBRE_CONTENEDOR_MANUAL}>Escribir un nombre nuevo</option>
                    </select>
                    <p className="text-xs text-muted-foreground">
                      Si ya existe un nombre lo puedes reutilizar. Si no te sirve, elige la opción manual.
                    </p>
                  </div>
                )}

                <div className="space-y-1">
                  <Label htmlFor="cont-nombre">Nombre del contenedor *</Label>
                  <Input
                    id="cont-nombre"
                    placeholder="Ej: Ambiente de Producción"
                    value={formContenedor.nombre}
                    onChange={e => {
                      const valor = e.target.value;
                      setFormContenedor(f => ({ ...f, nombre: valor }));

                      if (!valor.trim()) {
                        setNombreContenedorSeleccionado(
                          nombresExistentesTenant.length === 1 ? nombresExistentesTenant[0] : NOMBRE_CONTENEDOR_MANUAL
                        );
                        return;
                      }

                      const coincide = nombresExistentesTenant.find(nombre => nombre === valor.trim());
                      setNombreContenedorSeleccionado(coincide ?? NOMBRE_CONTENEDOR_MANUAL);
                    }}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cont-api-dominio">Dominio frontend</Label>
                  <select
                    id="cont-api-dominio"
                    className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 w-full"
                    value={formContenedor.apisDominios}
                    onChange={e => setFormContenedor(f => ({ ...f, apisDominios: e.target.value }))}
                  >
                    <option value="">Selecciona un dominio registrado</option>
                    {apisDominios.map((dominio, idx) => (
                      <option key={dominio.iud || dominio.dominio || `dominio-${idx}`} value={dominio.iud}>
                        {dominio.etiquetas} - {dominio.dominio}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">URL principal del backend para este contenedor.</p>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cont-dominio-frontend">Dominio backend</Label>
                  <Input
                    id="cont-dominio-frontend"
                    placeholder="Ej: https://mabs.example.com"
                    value={formContenedor.dominioFrontend}
                    onChange={e => setFormContenedor(f => ({ ...f, dominioFrontend: e.target.value }))}
                  />
                  <p className="text-xs text-muted-foreground">URL del frontend para este contenedor (opcional).</p>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cont-desc">Descripción (opcional)</Label>
                  <Input
                    id="cont-desc"
                    placeholder="Notas internas sobre este contenedor"
                    value={formContenedor.descripcion}
                    onChange={e => setFormContenedor(f => ({ ...f, descripcion: e.target.value }))}
                  />
                </div>

                <Button
                  onClick={handleCrearContenedor}
                  disabled={parametrizacionLoading || !formContenedor.nombre.trim()}
                  className="w-full"
                >
                  {parametrizacionLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                  Crear contenedor
                </Button>
              </div>

              {/* Lista de contenedores existentes */}
              <div className="space-y-3">
                <h3 className="font-medium text-sm">Contenedores existentes</h3>
                {contenedoresActualesTenant.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No hay contenedores parametrizados aún. Crea uno arriba.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {contenedoresActualesTenant.map((c, idx) => (
                      <div
                        key={c.iud || `cont-tree-${idx}`}
                        className="flex items-start justify-between p-2 border rounded-md"
                        style={{ marginLeft: `${Math.max(0, (Number(c.nivel || 1) - 1) * 20)}px` }}
                      >
                        <div className="flex-1">
                          <p className="font-medium text-sm">{getContenedorLabel(c)}</p>
                          <div className="text-xs text-muted-foreground space-y-0.5">
                            {c.apisDominios?.dominio && <p>Dominio: {c.apisDominios.dominio}</p>}
                            <p>Nivel: {c.nivel ?? 1} | Secuencia: #{c.secuenciaJerarquica || c.secuencia}</p>
                          </div>
                        </div>
                        <Badge variant={c.estado ? 'default' : 'secondary'}>
                          {c.estado ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDlgParametrizacion(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );
}
