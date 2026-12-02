/** @module Vista de SociedadesCorporativas. Renderiza datos del hook y delega sus acciones; no coordina HTTP. */
import Precarga from '@/app/presentation/components/common/Precarga';
import { useSociedadesCorporativas } from '@/app/hooks/useSociedadesCorporativas';
import { permisosSociedad } from '@/app/services/admin/sociedadesCorporativasDominioService';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Loader2, Pencil, Trash2 } from 'lucide-react';

export default function SociedadesCorporativas() {
  const {
    sociedades,
    tiposSociedad,
    form,
    setForm,
    editingId,
    loading,
    submitting,
    deletingId,
    cancelarEdicion,
    iniciarEdicion,
    handleSubmit,
    handleDelete,
    tipoLabel,
  } = useSociedadesCorporativas();
  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg">Sociedades Registradas <RealtimeBadge /></CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Precarga variante="linea" mensaje="Verificando registros" />
            </div>
          ) : sociedades.length ? (
            <div className="space-y-3">
              {sociedades.map((sociedad) => {
                const id = resolveApiEntityId(sociedad);
                return (
                  <div key={id} className="rounded-lg border bg-card p-4">
                    <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-center">
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Nombre Razón Social</div>
                        <div className="font-medium">{sociedad.nombre_sociedad}</div>
                      </div>
                      <div>
                        <div className="text-xs font-semibold uppercase text-muted-foreground">Tipo de Sociedad</div>
                        <div className="font-medium text-primary">{tipoLabel(sociedad)}</div>
                      </div>
                      <AuditoriaCrudButton compact={false} entidad="SOCIEDAD_USUARIO" entidadId={id} titulo={`Auditoría de ${sociedad.nombre_sociedad}`} />
                      {permisosSociedad(sociedad).modificar
                        || permisosSociedad(sociedad).eliminar ? (
                        <div className="flex gap-2">
                          {permisosSociedad(sociedad).modificar && (
                            <Button type="button" variant="outline" size="sm" onClick={() => iniciarEdicion(sociedad)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </Button>
                          )}
                          {permisosSociedad(sociedad).eliminar && (
                            <Button type="button" variant="destructive" size="sm" onClick={() => void handleDelete(sociedad)} disabled={deletingId === id}>
                              {deletingId === id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                              Eliminar
                            </Button>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Solo lectura</span>
                      )}
                      {!sociedad.esPropio && (sociedad.puedeModificar || sociedad.puedeEliminar) && (
                        <span className="text-xs text-muted-foreground">Gestión autorizada por jerarquía</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded border border-dashed p-4 text-center text-sm italic text-muted-foreground">
              No hay una sociedad registrada. Puedes crearla en el formulario inferior.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Modificar Sociedad' : 'Configurar Nueva Sociedad'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre de la Sociedad</label>
                <Input name="nombre_sociedad" value={form.nombre_sociedad} onChange={(event) => setForm((current) => ({ ...current, nombre_sociedad: event.target.value }))} placeholder="Ej: Inversiones Globales" required />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tipo de Sociedad</label>
                <Select value={form.tipo_sociedad} onValueChange={(value) => setForm((current) => ({ ...current, tipo_sociedad: value }))} required>
                  <SelectTrigger><SelectValue placeholder="Seleccione tipo..." /></SelectTrigger>
                  <SelectContent>
                    {tiposSociedad.map((tipo) => {
                      const id = resolveApiEntityId(tipo);
                      return <SelectItem key={id} value={id}>{tipo.nombre_sociedad} ({tipo.tipo_sociedad})</SelectItem>;
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={submitting || !tiposSociedad.length}>
                {submitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando...</> : editingId ? 'Guardar Cambios' : 'Registrar Sociedad'}
              </Button>
              {editingId && <Button type="button" variant="outline" onClick={cancelarEdicion} disabled={submitting}>Cancelar</Button>}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

