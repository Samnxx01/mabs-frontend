import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/app/services/api';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';

interface TipoSociedadCatalogo {
  iud?: string;
  _id?: string;
  nombre_sociedad?: string;
  tipo_sociedad?: string;
}

interface SociedadUsuario {
  iud?: string;
  _id?: string;
  nombre_sociedad: string;
  tipo_sociedad: TipoSociedadCatalogo | string;
  estado?: boolean;
  esPropio?: boolean;
  perteneceJerarquia?: boolean;
  puedeModificar?: boolean;
  puedeEliminar?: boolean;
}

const emptyForm = { nombre_sociedad: '', tipo_sociedad: '' };

export default function SociedadesCorporativas() {
  const [sociedades, setSociedades] = useState<SociedadUsuario[]>([]);
  const [tiposSociedad, setTiposSociedad] = useState<TipoSociedadCatalogo[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [catalogoRes, sociedadesRes] = await Promise.all([
        apiFetch('/api/configuracion/listar/coporativo/sociedades', { method: 'GET', useAuth: true }),
        apiFetch('/api/configuracion/listar/usuario/sociedades', { method: 'GET', useAuth: true }),
      ]);
      setTiposSociedad(Array.isArray(catalogoRes?.data) ? catalogoRes.data : []);
      setSociedades(Array.isArray(sociedadesRes?.sociedades) ? sociedadesRes.sociedades : []);
    } catch (err: any) {
      setSociedades([]);
      toast.error(err.message || 'Error al cargar las sociedades');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  useCorporativoRealtime(() => fetchData(), ['sociedades']);

  const cancelarEdicion = () => {
    setEditingId('');
    setForm({ ...emptyForm });
  };

  const iniciarEdicion = (sociedad: SociedadUsuario) => {
    if (!(sociedad.puedeModificar ?? sociedad.esPropio !== false)) {
      toast.error('No tienes permiso para modificar esta sociedad');
      return;
    }
    const id = resolveApiEntityId(sociedad);
    setEditingId(id);
    setForm({
      nombre_sociedad: sociedad.nombre_sociedad || '',
      tipo_sociedad: resolveApiEntityId(sociedad.tipo_sociedad),
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.nombre_sociedad.trim() || !form.tipo_sociedad) {
      toast.error('Completa el nombre y el tipo de sociedad');
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch(
        editingId
          ? `/api/configuracion/parametrizacion/usu/tiposociedad/${editingId}`
          : '/api/configuracion/parametrizacion/usu/tiposociedad',
        {
          method: editingId ? 'PUT' : 'POST',
          body: {
            nombre_sociedad: form.nombre_sociedad.trim(),
            tipo_sociedad: form.tipo_sociedad,
          },
          useAuth: true,
        },
      );
      toast.success(editingId ? 'Sociedad actualizada correctamente' : 'Sociedad registrada correctamente');
      cancelarEdicion();
      await fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Error al guardar la sociedad');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (sociedad: SociedadUsuario) => {
    if (!(sociedad.puedeEliminar ?? sociedad.esPropio !== false)) {
      toast.error('No tienes permiso para eliminar esta sociedad');
      return;
    }
    const id = resolveApiEntityId(sociedad);
    if (!id || !window.confirm(`¿Eliminar la sociedad "${sociedad.nombre_sociedad}"?`)) return;
    setDeletingId(id);
    try {
      await apiFetch(`/api/configuracion/parametrizacion/usu/tiposociedad/${id}`, {
        method: 'DELETE',
        useAuth: true,
      });
      toast.success('Sociedad eliminada correctamente');
      if (editingId === id) cancelarEdicion();
      await fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Error al eliminar la sociedad');
    } finally {
      setDeletingId('');
    }
  };

  const tipoLabel = (sociedad: SociedadUsuario) => {
    if (typeof sociedad.tipo_sociedad === 'object') {
      return sociedad.tipo_sociedad.tipo_sociedad || sociedad.tipo_sociedad.nombre_sociedad || '-';
    }
    const tipo = tiposSociedad.find((item) => resolveApiEntityId(item) === sociedad.tipo_sociedad);
    return tipo?.tipo_sociedad || tipo?.nombre_sociedad || '-';
  };

  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2 text-lg">Sociedades Registradas <RealtimeBadge /></CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Verificando registros...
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
                      {(sociedad.puedeModificar ?? sociedad.esPropio !== false)
                        || (sociedad.puedeEliminar ?? sociedad.esPropio !== false) ? (
                        <div className="flex gap-2">
                          {(sociedad.puedeModificar ?? sociedad.esPropio !== false) && (
                            <Button type="button" variant="outline" size="sm" onClick={() => iniciarEdicion(sociedad)}>
                              <Pencil className="mr-2 h-4 w-4" /> Editar
                            </Button>
                          )}
                          {(sociedad.puedeEliminar ?? sociedad.esPropio !== false) && (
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
