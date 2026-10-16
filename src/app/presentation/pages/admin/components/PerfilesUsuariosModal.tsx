import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowLeft, Loader2, Power, RefreshCw, Save, SquarePen, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

  const alternarEstado = async (fila: PerfilUsuarioFila) => {
    const destino = !fila.activo;
    if (!window.confirm(`${destino ? 'Reactivar' : 'Desactivar'} el perfil de ${fila.nombre} ${fila.apellido}?`)) return;
    try {
      await perfilesUsuariosService.cambiarEstado(fila.tipo, fila.iud, destino);
      toast.success(destino ? 'Perfil reactivado.' : 'Perfil desactivado.');
      await cargar();
      onChanged?.();
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo cambiar el estado.');
    }
  };

  const camposForm = editando?.tipo === 'CLIENTE' ? CAMPOS_CLIENTE : CAMPOS_PERSONAL;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><UserRound className="h-5 w-5" /> Perfiles de usuarios</DialogTitle>
          <DialogDescription>
            Perfiles SA, TG y de clientes con el usuario al que pertenecen. Cada cambio queda auditado. Los perfiles nuevos se crean junto con el usuario.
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Tabs value={tipo} onValueChange={(v) => setTipo(v as TipoPerfil)}>
                <TabsList>
                  {TIPOS.map((t) => (
                    <TabsTrigger key={t.tipo} value={t.tipo}>{t.etiqueta} · {datos?.[t.tipo]?.length ?? 0}</TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <div className="flex gap-2">
                <Input className="w-64" placeholder="Buscar por nombre, documento o correo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
                <Button type="button" variant="outline" size="icon" onClick={() => void cargar()} disabled={cargando} aria-label="Recargar">
                  <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </div>

            <Table>
              <TableHeader>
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
                  <TableRow key={fila.iud}>
                    <TableCell className="font-medium">{fila.nombre} {fila.apellido}</TableCell>
                    <TableCell>{fila.documento}</TableCell>
                    <TableCell>{fila.usuario?.correo ?? '—'}</TableCell>
                    <TableCell>{fila.telefono || '—'}</TableCell>
                    <TableCell><Badge variant={fila.activo ? 'secondary' : 'outline'}>{fila.activo ? 'Activo' : 'Inactivo'}</Badge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label="Editar perfil" onClick={() => abrirEdicion(fila)}>
                          <SquarePen className="h-4 w-4" />
                        </Button>
                        {fila.puedeDesactivar && (
                          <Button type="button" variant="ghost" size="icon" aria-label={fila.activo ? 'Desactivar perfil' : 'Reactivar perfil'} onClick={() => void alternarEstado(fila)}>
                            <Power className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
