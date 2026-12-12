/** @module Vista de SectorIndustriaEmpresa. Renderiza datos del hook y delega sus acciones; no coordina HTTP. */
import { useSectorIndustriaEmpresa } from '@/app/hooks/useSectorIndustriaEmpresa';
import { permisosSector, type SectorEmpresa } from '@/app/services/admin/sectorIndustriaDominioService';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, Building2, Users, CheckCircle2, XCircle, Pencil, Trash2 } from 'lucide-react';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';

export default function SectorIndustriaEmpresa() {
  const {
    perfiles,
    sectorExistente,
    loading,
    form,
    formLoading,
    editando,
    deleteLoading,
    handleFormChange,
    handleFormSubmit,
    iniciarEdicion,
    cancelarEdicion,
    handleEliminar,
    yaExisteSector,
  } = useSectorIndustriaEmpresa();
  return (
    <div className="container mx-auto p-4 max-w-6xl space-y-6">
      {/* SECCIÓN DE REGISTRO/VISUALIZACIÓN DE SECTOR */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <Building2 className="h-5 w-5" />
            Sector e Industria de la Empresa
            <RealtimeBadge />
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sectorExistente && !editando ? (
            /* MOSTRAR SECTOR EXISTENTE */
            <div className="space-y-4">
              <div className="bg-muted/30 rounded-lg p-4 border">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    <h3 className="font-semibold text-lg">Sector Registrado</h3>
                  </div>
                  {sectorExistente.estado && (
                    <span className="px-3 py-1 bg-success/10 text-success text-xs font-medium rounded-full">
                      Activo
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase">
                      Sector Empresarial
                    </label>
                    <div className="p-3 bg-card border rounded">
                      {sectorExistente.sector_empresarial}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1">
                      <Users className="h-4 w-4" />
                      Número de Empleados
                    </label>
                    <div className="p-3 bg-card border rounded font-semibold">
                      {sectorExistente.numero_empleados}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <AuditoriaCrudButton compact={false} entidad="SECTOR_EMPRESARIAL" entidadId={resolveApiEntityId(sectorExistente)} titulo="Auditoría del sector empresarial" />
                {permisosSector(sectorExistente).modificar && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={iniciarEdicion}
                    disabled={deleteLoading}
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Modificar
                  </Button>
                )}
                {permisosSector(sectorExistente).eliminar && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleEliminar}
                    disabled={deleteLoading}
                  >
                    {deleteLoading ? (
                      <Loader2 className="animate-spin mr-2 h-4 w-4" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    Eliminar
                  </Button>
                )}
              </div>
              {!sectorExistente.esPropio && sectorExistente.puedeModificar && (
                <p className="text-right text-xs text-muted-foreground">
                  Sector de tu jerarquía: tus acciones dependen de los permisos del tenant.
                </p>
              )}
            </div>
          ) : (
            /* FORMULARIO DE REGISTRO */
            <form id="form-sector-empresarial" onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label htmlFor="sector-empresarial" className="text-sm font-medium">
                    Sector Empresarial *
                  </label>
                  <Input
                    id="sector-empresarial"
                    name="sector_empresarial"
                    value={form.sector_empresarial}
                    onChange={handleFormChange}
                    placeholder="Ej: Tecnología y software"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="numero-empleados" className="text-sm font-medium flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    Número de Empleados *
                  </label>
                  <Input
                    id="numero-empleados"
                    name="numero_empleados"
                    value={form.numero_empleados}
                    onChange={handleFormChange}
                    placeholder="Ej: 120"
                    type="number"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  className="w-auto"
                  disabled={formLoading || (yaExisteSector && !editando)}
                >
                  {formLoading ? (
                    <>
                      <Loader2 className="animate-spin mr-2 h-4 w-4" />
                      Guardando...
                    </>
                  ) : editando ? (
                    'Actualizar Sector Empresarial'
                  ) : (
                    'Registrar Sector Empresarial'
                  )}
                </Button>
                {editando && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelarEdicion}
                    disabled={formLoading}
                  >
                    Cancelar
                  </Button>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* SECCIÓN DE PERFILES CORPORATIVOS */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Sectores Empresariales Registrados</span>
            {!loading && perfiles.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground">
                {perfiles.length} {perfiles.length === 1 ? 'sector' : 'sectores'}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : perfiles.length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No hay sectores empresariales registrados</p>
            </div>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {/* El hook tipa `perfiles` como PerfilEmpresa, pero la API devuelve sectores empresariales. */}
              {(perfiles as unknown as SectorEmpresa[]).map((sector) => (
                <Card key={resolveApiEntityId(sector)} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg mb-1">{sector.sector_empresarial}</h3>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Users className="h-4 w-4" />
                          <span className="text-sm">{sector.numero_empleados} empleados</span>
                        </div>
                      </div>
                      {sector.estado ? (
                        <CheckCircle2 className="h-5 w-5 text-success flex-shrink-0" />
                      ) : (
                        <XCircle className="h-5 w-5 text-destructive flex-shrink-0" />
                      )}
                    </div>

                    {(sector.fechaCreacion || sector.createdAt) && (
                      <div className="text-xs text-muted-foreground pt-2 border-t">
                        Registrado: {new Date((sector.fechaCreacion || sector.createdAt) as string).toLocaleDateString('es-CO', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </div>
                    )}
                    {sector.esPropio === false && (
                      <div className="text-xs text-muted-foreground">
                        Visible por jerarquía · {sector.puedeModificar ? 'Gestionable' : 'Solo lectura'}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
;



// PR hecho por Gustavo Pereira el 13-02-2026
