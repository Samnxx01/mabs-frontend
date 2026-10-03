import React, { useEffect, useState } from 'react';
import { apiFetch } from '@/app/services/api';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';
import { RealtimeBadge } from '@/app/presentation/components/common/RealtimeBadge';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'react-toastify';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';

const emptyRepresentativeForm = {
  nombre_representante_legal: '',
  cargo_representante_legal: '',
  tipoDocument: '',
  documentoidentidad: '',
  correo_representante: '',
  telefono_representante: '',
  nacionalidads: '',
  prefijo: '',
};

export default function RepresentanteEmpresarial() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({ ...emptyRepresentativeForm });
  const [submitting, setSubmitting] = useState(false);

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [updateForm, setUpdateForm] = useState({ ...emptyRepresentativeForm });
  const [representanteSeleccionadoId, setRepresentanteSeleccionadoId] = useState('');

  const [tiposDocumento, setTiposDocumento] = useState<any[]>([]);
  const [nacionalidades, setNacionalidades] = useState<any[]>([]);
  const [prefijos, setPrefijos] = useState<any[]>([]);
  const [loadingParams, setLoadingParams] = useState(true);

  const representantes = Array.isArray(data?.representantes) ? data.representantes : [];
  const representanteSeleccionado = representantes.find(
    (rep: any) => resolveApiEntityId(rep) === representanteSeleccionadoId,
  );
  const puedeModificarSeleccionado = representanteSeleccionado?.puedeModificar
    ?? representanteSeleccionado?.esPropio !== false;
  const puedeEliminarSeleccionado = representanteSeleccionado?.puedeEliminar
    ?? representanteSeleccionado?.esPropio !== false;

  const cargarRepresentanteEnFormulario = (rep: any) => {
    if (!rep) {
      setUpdateForm({ ...emptyRepresentativeForm });
      return;
    }
    setUpdateForm({
      nombre_representante_legal: rep.nombre_representante_legal || '',
      cargo_representante_legal: rep.cargo_representante_legal || '',
      tipoDocument: rep.tipoDocument?.iud || rep.tipoDocument?._id || rep.tipoDocument || '',
      documentoidentidad: rep.documentoidentidad || '',
      correo_representante: rep.correo_representante || '',
      telefono_representante: rep.telefono_representante || '',
      nacionalidads: rep.nacionalidads?.iud || rep.nacionalidads?._id || rep.nacionalidads || '',
      prefijo: rep.prefijo?.iud || rep.prefijo?._id || rep.prefijo || '',
    });
  };

  const seleccionarRepresentante = (id: string) => {
    const representante = representantes.find((rep: any) => resolveApiEntityId(rep) === id);
    setRepresentanteSeleccionadoId(id);
    cargarRepresentanteEnFormulario(representante);
  };

  const refreshRepresentantes = async () => {
    const res = await apiFetch('/api/config/listar/represente/empresarial', {
      method: 'GET',
      useAuth: true,
    });

    setData(res);

    if (res?.representantes?.length > 0) {
      const seleccionadoActual = res.representantes.find(
        (rep: any) => resolveApiEntityId(rep) === representanteSeleccionadoId,
      );
      const rep = seleccionadoActual || res.representantes[0];
      setRepresentanteSeleccionadoId(resolveApiEntityId(rep));
      cargarRepresentanteEnFormulario(rep);
      return;
    }

    setUpdateForm({ ...emptyRepresentativeForm });
    setRepresentanteSeleccionadoId('');
  };

  useCorporativoRealtime(async () => {
    const res = await apiFetch('/api/config/listar/represente/empresarial', {
      method: 'GET',
      useAuth: true,
    });
    setData(res);
    const sigueExistiendo = (res?.representantes || []).some(
      (rep: any) => resolveApiEntityId(rep) === representanteSeleccionadoId,
    );
    // Solo se recarga el formulario si el seleccionado ya no existe; asi no se pisa una edicion en curso.
    if (!sigueExistiendo) await refreshRepresentantes();
  }, ['representantes']);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        await refreshRepresentantes();
      } catch (err: any) {
        setError(err.message || 'Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, []);

  useEffect(() => {
    const fetchParams = async () => {
      setLoadingParams(true);
      try {
        const [tiposDoc, nacionalidadesRes, prefijosRes] = await Promise.all([
          apiFetch('/api/perfil/seguridad/tipo/documentos', { method: 'GET', useAuth: true }),
          apiFetch('/api/perfil/seguridad/listar/tipo/nacionalidad', { method: 'GET', useAuth: true }),
          apiFetch('/api/perfil/seguridad/listar/tipo/prefijo', { method: 'GET', useAuth: true }),
        ]);
        setTiposDocumento(tiposDoc?.tipos || []);
        setNacionalidades(nacionalidadesRes?.nacionalidades || []);
        setPrefijos(prefijosRes?.prefijos || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingParams(false);
      }
    };

    void fetchParams();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/configuracion/parametrizacion/representante', {
        method: 'POST',
        body: form,
        useAuth: true,
      });
      toast.success('Representante registrado exitosamente');
      setForm({ ...emptyRepresentativeForm });
      await refreshRepresentantes();
    } catch (err: any) {
      toast.error(err.message || 'Error al registrar representante');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUpdateForm({ ...updateForm, [e.target.name]: e.target.value });
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!representanteSeleccionadoId || !puedeModificarSeleccionado) {
      toast.error('No tienes permiso para actualizar este representante');
      return;
    }

    setUpdating(true);
    try {
      await apiFetch(`/api/configuracion/parametrizacion/representante/${representanteSeleccionadoId}`, {
        method: 'PUT',
        body: updateForm,
        useAuth: true,
      });
      toast.success('Los datos del representante han sido actualizados exitosamente');
      setIsUpdateModalOpen(false);
      await refreshRepresentantes();
    } catch (err: any) {
      toast.error('Error al actualizar los datos');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!representanteSeleccionadoId || !puedeEliminarSeleccionado) {
      toast.error('Solo puedes eliminar tu propio representante');
      return;
    }
    if (!window.confirm('¿Eliminar el representante actual? Esta acción realiza una baja lógica.')) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/configuracion/parametrizacion/representante/${representanteSeleccionadoId}`, {
        method: 'DELETE',
        useAuth: true,
      });
      toast.success('Representante eliminado correctamente');
      setIsUpdateModalOpen(false);
      setForm({ ...emptyRepresentativeForm });
      await refreshRepresentantes();
    } catch (err: any) {
      toast.error(err.message || 'Error al eliminar el representante');
    } finally {
      setDeleting(false);
    }
  };

  const getDocLabel = () => tiposDocumento.find((t) => t.iud === updateForm.tipoDocument)?.nombreDocumento || '';
  const getNacLabel = () => nacionalidades.find((n) => n.iud === updateForm.nacionalidads)?.naciondalidadss || '';
  const getPrefLabel = () => prefijos.find((p) => p.iud === updateForm.prefijo)?.prefijoTelefonicoPais || '';

  return (
    <Card className="mx-auto mt-8 max-w-2xl text-foreground">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">Representante Empresarial <RealtimeBadge /></CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center gap-2">
            <Loader2 className="animate-spin" />
            Cargando...
          </div>
        ) : error ? (
          <div className="text-destructive">{error}</div>
        ) : (
          <>
            {data?.representantes?.length > 0 ? (
              <div className="mb-8 space-y-3 rounded-lg border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-muted-foreground">Datos del Representante</h3>
                  {data?.accesoGlobal && <span className="text-xs text-muted-foreground">Vista global por jerarquía</span>}
                </div>
                {representantes.length > 1 && (
                  <Select value={representanteSeleccionadoId} onValueChange={seleccionarRepresentante}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un representante" />
                    </SelectTrigger>
                    <SelectContent>
                      {representantes.map((rep: any) => {
                        const id = resolveApiEntityId(rep);
                        return (
                          <SelectItem key={id} value={id}>
                            {rep.nombre_representante_legal || rep.documentoidentidad || id}
                            {rep.esPropio === false
                              ? rep.puedeModificar
                                ? ' · Gestionable por jerarquía'
                                : ' · Solo lectura'
                              : ''}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}
                <div className="grid grid-cols-1 gap-2">
                  <Input value={updateForm.nombre_representante_legal} disabled className="bg-card text-muted-foreground" placeholder="Nombre" />
                  <Input value={updateForm.cargo_representante_legal} disabled className="bg-card text-muted-foreground" placeholder="Cargo" />
                  <Input value={getDocLabel()} disabled className="bg-card text-muted-foreground" placeholder="Tipo Documento" />
                  <Input value={updateForm.documentoidentidad} disabled className="bg-card text-muted-foreground" placeholder="Numero de documento" />
                  <Input value={updateForm.correo_representante} disabled className="bg-card text-muted-foreground" placeholder="Correo" />
                  <Input value={updateForm.telefono_representante} disabled className="bg-card text-muted-foreground" placeholder="Telefono" />
                  <Input value={getNacLabel()} disabled className="bg-card text-muted-foreground" placeholder="Nacionalidad" />
                  <Input value={getPrefLabel()} disabled className="bg-card text-muted-foreground" placeholder="Prefijo" />
                </div>

                <div className="mt-3">
                  <AuditoriaCrudButton compact={false} entidad="REPRESENTANTE_LEGAL" entidadId={representanteSeleccionadoId} titulo={`Auditoría de ${updateForm.nombre_representante_legal || 'representante legal'}`} />
                </div>
                {puedeModificarSeleccionado || puedeEliminarSeleccionado ? (
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
                    {puedeModificarSeleccionado && (
                      <Button type="button" onClick={() => setIsUpdateModalOpen(true)} className="w-44">
                        Actualizar Representante
                      </Button>
                    )}
                    {puedeEliminarSeleccionado && (
                      <Button type="button" variant="destructive" onClick={handleDelete} disabled={deleting}>
                        {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
                        Eliminar
                      </Button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">Registro visible por jerarquía y disponible en modo de solo lectura.</p>
                )}
                {!representanteSeleccionado?.esPropio && puedeModificarSeleccionado && (
                  <p className="text-xs text-muted-foreground">Registro de tu jerarquía: tus acciones dependen de los permisos del tenant.</p>
                )}
              </div>
            ) : (
              <p className="mb-4 text-center text-muted-foreground">No hay un representante registrado actualmente.</p>
            )}

            {data?.representantes?.length > 0 && <div className="my-6 border-t" />}

            {(data?.puedeCrear ?? !data?.representantes?.length) && <form onSubmit={handleSubmit} className="mt-4 space-y-2">
              <h3 className="mb-2 text-sm font-semibold text-foreground">Registrar Nuevo Representante</h3>
              <Input name="nombre_representante_legal" value={form.nombre_representante_legal} onChange={handleChange} placeholder="Nombre completo" required />
              <Input name="cargo_representante_legal" value={form.cargo_representante_legal} onChange={handleChange} placeholder="Cargo" required />
              <Select value={form.tipoDocument} onValueChange={(val) => setForm({ ...form, tipoDocument: val })} disabled={loadingParams} required>
                <SelectTrigger>
                  <SelectValue placeholder="Tipo de documento" />
                </SelectTrigger>
                <SelectContent>
                  {tiposDocumento.map((opt: any) => (
                    <SelectItem key={opt.iud} value={opt.iud}>
                      {opt.nombreDocumento}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input name="documentoidentidad" value={form.documentoidentidad} onChange={handleChange} placeholder="Numero de documento" required />
              <Input name="correo_representante" value={form.correo_representante} onChange={handleChange} placeholder="Correo" required type="email" />
              <Input name="telefono_representante" value={form.telefono_representante} onChange={handleChange} placeholder="Telefono" required />
              <Select value={form.nacionalidads} onValueChange={(val) => setForm({ ...form, nacionalidads: val })} disabled={loadingParams} required>
                <SelectTrigger>
                  <SelectValue placeholder="Nacionalidad" />
                </SelectTrigger>
                <SelectContent>
                  {nacionalidades.map((opt: any) => (
                    <SelectItem key={opt.iud} value={opt.iud}>
                      {opt.naciondalidadss}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={form.prefijo} onValueChange={(val) => setForm({ ...form, prefijo: val })} disabled={loadingParams} required>
                <SelectTrigger>
                  <SelectValue placeholder="Prefijo" />
                </SelectTrigger>
                <SelectContent>
                  {prefijos.map((opt: any) => (
                    <SelectItem key={opt.iud} value={opt.iud}>
                      {opt.prefijoTelefonicoPais}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="submit" className="w-44" disabled={submitting || loadingParams}>
                {submitting ? 'Guardando...' : 'Registrar Representante'}
              </Button>
            </form>}
          </>
        )}

        <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
          <DialogContent className="max-w-md text-foreground">
            <DialogHeader>
              <DialogTitle>Actualizar Representante</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleUpdateSubmit} className="mt-2 space-y-3">
              {representantes.filter((rep: any) => rep.puedeModificar ?? rep.esPropio !== false).length > 1 ? (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-foreground">Representante a actualizar</label>
                  <Select
                    value={representanteSeleccionadoId}
                    onValueChange={seleccionarRepresentante}
                    disabled={updating}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un representante" />
                    </SelectTrigger>
                    <SelectContent>
                      {representantes.filter((rep: any) => rep.puedeModificar ?? rep.esPropio !== false).map((rep: any) => {
                        const id = resolveApiEntityId(rep);
                        return (
                          <SelectItem key={id} value={id}>
                            {rep.nombre_representante_legal || rep.documentoidentidad || id}
                            {rep.cargo_representante_legal ? ` · ${rep.cargo_representante_legal}` : ''}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              <Input name="nombre_representante_legal" value={updateForm.nombre_representante_legal} onChange={handleUpdateChange} placeholder="Nombre completo" required />
              <Input name="cargo_representante_legal" value={updateForm.cargo_representante_legal} onChange={handleUpdateChange} placeholder="Cargo" required />

              <Select value={updateForm.tipoDocument || ''} onValueChange={(val) => setUpdateForm({ ...updateForm, tipoDocument: val })} disabled={loadingParams}>
                <SelectTrigger>
                  <SelectValue placeholder="Tipo de documento" />
                </SelectTrigger>
                <SelectContent>
                  {tiposDocumento.map((opt: any) => (
                    <SelectItem key={opt.iud} value={opt.iud}>
                      {opt.nombreDocumento}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input name="documentoidentidad" value={updateForm.documentoidentidad} onChange={handleUpdateChange} placeholder="Numero de documento" required />
              <Input name="correo_representante" value={updateForm.correo_representante} onChange={handleUpdateChange} placeholder="Correo" required type="email" />
              <Input name="telefono_representante" value={updateForm.telefono_representante} onChange={handleUpdateChange} placeholder="Telefono" required />

              <Select value={updateForm.nacionalidads || ''} onValueChange={(val) => setUpdateForm({ ...updateForm, nacionalidads: val })} disabled={loadingParams}>
                <SelectTrigger>
                  <SelectValue placeholder="Nacionalidad" />
                </SelectTrigger>
                <SelectContent>
                  {nacionalidades.map((opt: any) => (
                    <SelectItem key={opt.iud} value={opt.iud}>
                      {opt.naciondalidadss}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={updateForm.prefijo || ''} onValueChange={(val) => setUpdateForm({ ...updateForm, prefijo: val })} disabled={loadingParams}>
                <SelectTrigger>
                  <SelectValue placeholder="Prefijo" />
                </SelectTrigger>
                <SelectContent>
                  {prefijos.map((opt: any) => (
                    <SelectItem key={opt.iud} value={opt.iud}>
                      {opt.prefijoTelefonicoPais}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button type="submit" className="mt-2 w-full" disabled={updating}>
                {updating ? 'Guardando...' : 'Guardar cambios'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
