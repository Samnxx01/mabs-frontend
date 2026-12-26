import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Building2, FilePlus2, Mail, MapPin, Pencil, Phone, RefreshCcw, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { nombreTipoProveedor, ubicacionProveedor } from '@/app/services/inventario/proveedoresFormService';
import InventarioProveedorModal from './components/InventarioProveedorModal';
import ProveedorResponsabilidadesModal from './components/ProveedorResponsabilidadesModal';
import FacturaProveedorModal from '@/app/presentation/components/compras/FacturaProveedorModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useProveedores } from './hooks/useProveedores';

export default function Proveedores(): React.ReactElement {
  const {
    proveedores, proveedoresFiltrados, loading, saving, modalOpen, setModalOpen, search, setSearch,
    proveedorResponsabilidades, setProveedorResponsabilidades,
    proveedorEditar, setProveedorEditar, proveedorEliminar, setProveedorEliminar,
    cargarProveedores, guardarProveedor, actualizarProveedor, eliminarProveedor,
    facturaAbierta, setFacturaAbierta, avisarFacturaRegistrada,
  } = useProveedores();

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ERP Inventario</p>
          <h1 className="text-2xl font-bold tracking-normal text-foreground md:text-3xl">
            Proveedores
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Parametrizacion principal de proveedores para ordenes de compra, recepciones y conciliacion contable.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={() => setFacturaAbierta(true)} disabled={loading}>
            <FilePlus2 className="mr-2 h-4 w-4" />
            Factura de proveedor
          </Button>
          <Button type="button" variant="outline" onClick={() => void cargarProveedores()} disabled={loading || saving}>
            <RefreshCcw className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
          <InventarioProveedorModal
            open={modalOpen}
            saving={saving}
            onOpenChange={setModalOpen}
            onSubmit={guardarProveedor}
            showTrigger
            triggerClassName="shrink-0"
          />
        </div>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Building2 className="h-5 w-5 text-primary" />
                Catalogo de proveedores
              </CardTitle>
              <CardDescription className="text-muted-foreground">
                Gestiona los datos base usados al preparar documentos de compra.
              </CardDescription>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar proveedor, NIT o correo"
                className="border-input bg-background pl-9 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Precarga variante="seccion" mensaje="Cargando proveedores" />
          ) : proveedoresFiltrados.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-muted/20 p-6 text-sm text-muted-foreground">
              {proveedores.length === 0
                ? 'Aun no hay proveedores registrados. Crea el primero para empezar a parametrizar compras.'
                : 'No hay proveedores que coincidan con la busqueda.'}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {proveedoresFiltrados.map((proveedor) => (
                <div
                  key={proveedor._id}
                  className="rounded-md border border-border bg-background p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">{proveedor.nombre}</p>
                      <p className="mt-1 text-xs text-muted-foreground">NIT {proveedor.nit}</p>
                      {nombreTipoProveedor(proveedor) ? (
                        <p className="mt-1 text-xs font-medium text-primary">
                          {nombreTipoProveedor(proveedor)}
                        </p>
                      ) : null}
                    </div>
                    <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      Activo
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {proveedor.correo ? (
                      <p className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-primary" />
                        {proveedor.correo}
                      </p>
                    ) : null}
                    {proveedor.telefono ? (
                      <p className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-primary" />
                        {proveedor.telefono}
                      </p>
                    ) : null}
                    {proveedor.direccion ? (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span className="line-clamp-2">{proveedor.direccion}</span>
                      </p>
                    ) : null}
                    {(proveedor.ciudadNombre || proveedor.departamentoNombre || proveedor.paisNombre) ? (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{ubicacionProveedor(proveedor)}</span>
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4">
                    <p className="mb-3 text-xs font-medium text-foreground">IVA: {proveedor.aplicaIva ? 'Sí aplica' : 'No aplica'}</p>
                    <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setProveedorResponsabilidades(proveedor)}
                    >
                      <ShieldCheck className="mr-2 h-4 w-4" />
                      Responsabilidades DIAN
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setProveedorEditar(proveedor)}>
                      <Pencil className="mr-2 h-4 w-4" /> Editar
                    </Button>
                    <Button type="button" variant="destructive" size="sm" onClick={() => setProveedorEliminar(proveedor)}>
                      <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                    </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <FacturaProveedorModal
        abierto={facturaAbierta}
        proveedores={proveedores}
        onCerrar={() => setFacturaAbierta(false)}
        onRegistrada={avisarFacturaRegistrada}
      />
      <ProveedorResponsabilidadesModal
        open={Boolean(proveedorResponsabilidades)}
        onOpenChange={(open) => {
          if (!open) setProveedorResponsabilidades(null);
        }}
        proveedor={proveedorResponsabilidades}
      />
      <InventarioProveedorModal
        open={Boolean(proveedorEditar)} saving={saving} proveedor={proveedorEditar}
        onOpenChange={(value) => { if (!value) setProveedorEditar(null); }} onSubmit={actualizarProveedor}
      />
      {proveedorEliminar ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg border border-border bg-background p-5 text-foreground shadow-xl">
            <h2 className="text-lg font-semibold">Eliminar proveedor</h2>
            <p className="mt-2 text-sm text-muted-foreground">¿Deseas eliminar a {proveedorEliminar.nombre}? Dejará de aparecer en el catálogo.</p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setProveedorEliminar(null)} disabled={saving}>Cancelar</Button>
              <Button variant="destructive" onClick={() => void eliminarProveedor()} disabled={saving}>Eliminar</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
