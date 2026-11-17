import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowLeft, Loader2, Power, RefreshCw, Save, Search, ShieldCheck, SquarePen, Trash2, Users } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ParametrizarEliminacionDialog from './ParametrizarEliminacionDialog';
import {
  perfilesUsuariosService,
  type PerfilesAgrupados,
  type PerfilUsuarioFila,
  type TipoPerfil,
} from '@/app/services/perfilesUsuariosService';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Se llama tras guardar o cambiar el estado, para que la lista de usuarios se actualice. */
  onChanged?: () => void;
};

const TIPOS: Array<{ tipo: TipoPerfil; etiqueta: string }> = [
  { tipo: 'SUPER_ADMIN', etiqueta: 'Super Admin (SA)' },
  { tipo: 'TENANT_GLOBAL', etiqueta: 'Tenant Global (TG)' },
  { tipo: 'CLIENTE', etiqueta: 'Clientes' },
];

type CampoForm = { clave: string; etiqueta: string; tipo?: 'text' | 'date' | 'tel' };
const CAMPOS_PERSONAL: CampoForm[] = [
  { clave: 'nombre', etiqueta: 'Nombre' },
  { clave: 'apellido', etiqueta: 'Apellido' },
  { clave: 'cc', etiqueta: 'Cédula' },
  { clave: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
  { clave: 'direccion', etiqueta: 'Dirección' },
  { clave: 'rh', etiqueta: 'RH (A+, O-, …)' },
  { clave: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date' },
];
const CAMPOS_CLIENTE: CampoForm[] = [
  { clave: 'nombre_cliente', etiqueta: 'Nombre' },
  { clave: 'apellido', etiqueta: 'Apellido' },
  { clave: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
  { clave: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date' },
];

const valoresIniciales = (fila: PerfilUsuarioFila): Record<string, string> => ({
  nombre: fila.nombre,
  nombre_cliente: fila.nombre,
  apellido: fila.apellido,
  cc: fila.documento,
  telefono: fila.telefono,
  direccion: fila.direccion,
  rh: fila.rh,
  fecha_nacimiento: fila.fechaNacimiento ? String(fila.fechaNacimiento).slice(0, 10) : '',
});

export default function PerfilesUsuariosModal({ open, onOpenChange, onChanged }: Props) {
  const [datos, setDatos] = useState<PerfilesAgrupados | null>(null);
  const [tipo, setTipo] = useState<TipoPerfil>('SUPER_ADMIN');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState<PerfilUsuarioFila | null>(null);
  const [confirmacion, setConfirmacion] = useState<{ fila: PerfilUsuarioFila; accion: 'estado' | 'eliminar' } | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [parametrizarEliminacion, setParametrizarEliminacion] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await perfilesUsuariosService.listar());
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudieron cargar los perfiles.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setEditando(null);
    setConfirmacion(null);
    setBusqueda('');
    void cargar();
  }, [open, cargar]);

  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = datos?.[tipo] ?? [];
    if (!q) return lista;
    return lista.filter((f) => `${f.nombre} ${f.apellido} ${f.documento} ${f.usuario?.correo ?? ''}`.toLowerCase().includes(q));
  }, [datos, tipo, busqueda]);

  const abrirEdicion = (fila: PerfilUsuarioFila) => {
    setEditando(fila);
    setForm(valoresIniciales(fila));
  };

  const guardar = async () => {
    if (!editando) return;
    const campos = (editando.tipo === 'CLIENTE' ? CAMPOS_CLIENTE : CAMPOS_PERSONAL).map((c) => c.clave);
    const cambios = Object.fromEntries(campos.map((c) => [c, form[c] ?? '']));
    setGuardando(true);
    try {
      await perfilesUsuariosService.actualizar(editando.tipo, editando.iud, cambios);
      toast.success('Perfil actualizado.');
      setEditando(null);
      await cargar();
      onChanged?.();
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo guardar el perfil.');
    } finally {
      setGuardando(false);
    }
  };

  const ejecutarAccion = async () => {
    if (!confirmacion || procesando) return;
    const { fila, accion } = confirmacion;
    setProcesando(true);
    try {
      if (accion === 'eliminar') await perfilesUsuariosService.eliminar(fila.tipo, fila.iud);
      else await perfilesUsuariosService.cambiarEstado(fila.tipo, fila.iud, !fila.activo);
      toast.success(accion === 'eliminar' ? 'Perfil eliminado de la lista.' : fila.activo ? 'Perfil desactivado.' : 'Perfil reactivado.');
      setConfirmacion(null);
      await cargar();
      onChanged?.();
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo completar la acción.');
    } finally {
      setProcesando(false);
    }
  };
  const esEliminar = confirmacion?.accion === 'eliminar';
  const etiquetaAccion = esEliminar ? 'Eliminar perfil' : confirmacion?.fila.activo ? 'Desactivar perfil' : 'Reactivar perfil';

  const camposForm = editando?.tipo === 'CLIENTE' ? CAMPOS_CLIENTE : CAMPOS_PERSONAL;

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!procesando && !guardando) onOpenChange(value); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-5xl overflow-y-auto border-border/60 p-4 sm:p-6">
        <DialogHeader className="border-b border-border/60 pb-5 text-left">
          <DialogTitle className="flex items-center gap-3 text-xl"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Users className="h-5 w-5" /></span> Perfiles de usuarios</DialogTitle>
          <DialogDescription>
            Administra los perfiles y sus datos de contacto dentro del alcance de tu rol y tenant.
          </DialogDescription>
        </DialogHeader>

        {editando ? (
          <div className="space-y-4">
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditando(null)} disabled={guardando}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Volver a la lista
            </Button>
            <p className="text-sm text-muted-foreground">
              Editando el perfil de <strong>{editando.usuario?.correo ?? 'usuario sin correo'}</strong>
              {editando.tipo === 'CLIENTE' && ` · documento ${editando.documento} (no editable)`}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {camposForm.map((c) => (
                <div key={c.clave} className="space-y-2">
                  <Label htmlFor={`perfil-${c.clave}`}>{c.etiqueta}</Label>
                  <Input
                    id={`perfil-${c.clave}`}
                    type={c.tipo ?? 'text'}
                    disabled={guardando}
                    value={form[c.clave] ?? ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, [c.clave]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditando(null)} disabled={guardando}>Cancelar</Button>
              <Button type="button" onClick={() => void guardar()} disabled={guardando}>
                {guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Guardar
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /> Las acciones disponibles dependen de tus permisos. Cada cambio queda auditado.</div>
            {datos?.puedeParametrizarEliminacion && <div className="flex justify-end"><Button variant="outline" className="gap-2" onClick={() => setParametrizarEliminacion(true)}><ShieldCheck className="h-4 w-4" /> Parametrizar eliminación</Button></div>}
            <div className="flex flex-col justify-between gap-4">
              <Tabs value={tipo} onValueChange={(v) => setTipo(v as TipoPerfil)}>
                <TabsList className="grid h-auto w-full grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1">
                  {TIPOS.map((t) => (
                    <TabsTrigger className="min-w-0 whitespace-normal rounded-lg px-2 py-3 text-xs sm:text-sm" key={t.tipo} value={t.tipo}>{t.etiqueta} · {datos?.[t.tipo]?.length ?? 0}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1"><Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar perfiles" className="w-full pl-9" placeholder="Buscar por nombre, documento o correo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></div>
                <Button type="button" variant="outline" size="icon" onClick={() => void cargar()} disabled={cargando} aria-label="Recargar">
                  <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-border/70"><Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Correo del usuario</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cargando && !datos && (
                  <TableRow><TableCell colSpan={6} className="py-8 text-center"><Loader2 className="mx-auto h-5 w-5 animate-spin" /></TableCell></TableRow>
                )}
                {!cargando && filas.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="py-8 text-center text-sm text-muted-foreground">No hay perfiles registrados.</TableCell></TableRow>
                )}
                {filas.map((fila) => (
                  <TableRow key={fila.iud} className="transition-colors hover:bg-primary/5">
                    <TableCell className="font-medium"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{(fila.nombre || "P").slice(0, 1).toUpperCase()}</span><span>{fila.nombre} {fila.apellido}</span></div></TableCell>
                    <TableCell>{fila.documento}</TableCell>
                    <TableCell>{fila.usuario?.correo ?? '—'}</TableCell>
                    <TableCell>{fila.telefono || '—'}</TableCell>
                    <TableCell><Badge className="gap-1.5 rounded-full" variant={fila.activo ? 'secondary' : 'outline'}><span className={`h-1.5 w-1.5 rounded-full ${fila.activo ? "bg-primary" : "bg-muted-foreground"}`} />{fila.activo ? 'Activo' : 'Inactivo'}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Editar perfil de ${fila.nombre}`} title={fila.puedeEditar ? "Editar perfil" : "Tu rol no tiene permiso para editar"} disabled={!fila.puedeEditar || procesando} onClick={() => abrirEdicion(fila)}>
                          <SquarePen className="h-4 w-4" />
                        </Button>
                        {fila.puedeDesactivar && (
                          <Button type="button" variant="ghost" size="icon" aria-label={fila.activo ? 'Desactivar perfil' : 'Reactivar perfil'} title={fila.activo ? 'Desactivar perfil' : 'Reactivar perfil'} disabled={procesando} onClick={() => setConfirmacion({ fila, accion: 'estado' })}>
                            <Power className="h-4 w-4" />
                          </Button>
                        )}
                        <Button type="button" variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label={`Eliminar perfil de ${fila.nombre}`} title={fila.puedeEliminar ? 'Eliminar perfil' : fila.motivoEliminar || 'Tu rol no tiene permiso para eliminar'} disabled={!fila.puedeEliminar || procesando} onClick={() => setConfirmacion({ fila, accion: 'eliminar' })}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table></div>
            <p className="text-xs text-muted-foreground">{filas.length} perfiles en esta vista</p>
          </div>
        )}
      </DialogContent>
      <ParametrizarEliminacionDialog open={open && parametrizarEliminacion} onOpenChange={setParametrizarEliminacion} onChanged={() => void cargar()} />
      <AlertDialog open={Boolean(confirmacion)} onOpenChange={(value) => { if (!value && !procesando) setConfirmacion(null); }}>
        <AlertDialogContent className="max-w-md rounded-2xl">
          <AlertDialogHeader className="text-left">
            <div className={`mb-2 flex h-12 w-12 items-center justify-center rounded-2xl ${esEliminar ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
              {esEliminar ? <Trash2 className="h-6 w-6" /> : <Power className="h-6 w-6" />}
            </div>
            <AlertDialogTitle>{etiquetaAccion}</AlertDialogTitle>
            <AlertDialogDescription>
              {esEliminar ? 'Este perfil se retirará de la lista. Sus relaciones y el historial de auditoría se conservarán.' : confirmacion?.fila.activo ? 'El perfil quedará inactivo. Podrás reactivarlo desde esta misma lista.' : 'El perfil volverá a estar activo.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="rounded-xl border bg-muted/30 p-4">
            <p className="font-semibold">{confirmacion?.fila.nombre} {confirmacion?.fila.apellido}</p>
            <p className="mt-1 break-words text-sm text-muted-foreground">{confirmacion?.fila.usuario?.correo || confirmacion?.fila.documento || 'Sin datos de contacto'}</p>
          </div>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={procesando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={procesando} className={esEliminar ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : ''} onClick={(event) => { event.preventDefault(); void ejecutarAccion(); }}>
              {procesando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{procesando ? 'Procesando…' : etiquetaAccion}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
