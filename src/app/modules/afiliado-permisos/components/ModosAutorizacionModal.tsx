import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Lock, Plus, ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  COMPORTAMIENTOS,
  actualizarModoAutorizacion,
  asignarModoARol,
  crearModoAutorizacion,
  listarModosAutorizacion,
  type ComportamientoModo,
  type ModoAutorizacion,
  type RolConModo,
} from '../api/modosAutorizacion.api';

const mensajeError = (e: unknown, fallback: string): string =>
  e instanceof Error && e.message ? e.message : fallback;

type Borrador = { clave: string; etiqueta: string; descripcion: string; comportamiento: ComportamientoModo };
const BORRADOR_VACIO: Borrador = { clave: '', etiqueta: '', descripcion: '', comportamiento: 'MARCO_AFILIADO' };

/**
 * Catálogo de modos de autorización de roles corporativos y asignación del modo a cada rol.
 * Cambiar el modo de un rol cambia si se le aplica el techo de permisos: solo el super usuario puede hacerlo.
 * `onCambio` avisa a la página para que recargue los roles y el techo.
 */
export function ModosAutorizacionModal({ onCambio, rolId }: { onCambio?: () => void; rolId?: string }): React.ReactElement {
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [modos, setModos] = useState<ModoAutorizacion[]>([]);
  const [roles, setRoles] = useState<RolConModo[]>([]);
  const [borrador, setBorrador] = useState<Borrador>(BORRADOR_VACIO);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const res = await listarModosAutorizacion();
      setModos(res.items);
      setRoles(rolId ? res.roles.filter((r) => r.iud === rolId) : res.roles);
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo cargar el catálogo de modos de autorización.'));
    } finally {
      setCargando(false);
    }
  }, [rolId]);

  useEffect(() => {
    if (abierto) void cargar();
  }, [abierto, cargar]);

  const activos = modos.filter((m) => m.activo);

  const crear = async (): Promise<void> => {
    setGuardando('crear');
    try {
      await crearModoAutorizacion({
        clave: borrador.clave.trim().toUpperCase(),
        etiqueta: borrador.etiqueta.trim(),
        descripcion: borrador.descripcion.trim(),
        comportamiento: borrador.comportamiento,
      });
      toast.success('Modo creado.');
      setBorrador(BORRADOR_VACIO);
      await cargar();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo crear el modo.'));
    } finally {
      setGuardando(null);
    }
  };

  const cambiarActivo = async (modo: ModoAutorizacion, activo: boolean): Promise<void> => {
    if (!modo.iud) return;
    setGuardando(modo.clave);
    try {
      await actualizarModoAutorizacion(modo.iud, { activo });
      await cargar();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo actualizar el modo.'));
    } finally {
      setGuardando(null);
    }
  };

  const asignar = async (rol: RolConModo, clave: string): Promise<void> => {
    if (clave === rol.modoAutorizacion) return;
    setGuardando(rol.iud);
    try {
      await asignarModoARol(rol.iud, clave);
      toast.success(`Rol ${rol.rol}: modo ${clave}.`);
      await cargar();
      onCambio?.();
    } catch (e) {
      toast.error(mensajeError(e, 'No se pudo asignar el modo al rol.'));
    } finally {
      setGuardando(null);
    }
  };

  const borradorValido = borrador.clave.trim().length >= 3 && borrador.etiqueta.trim().length > 0;

  return (
    <Dialog open={abierto} onOpenChange={setAbierto}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <ShieldCheck className="mr-2 h-4 w-4" />
          Modos de autorización
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Modos de autorización</DialogTitle>
          <DialogDescription>
            Cada modo equivale a un comportamiento del motor de permisos. Asignar el modo
            “Marco afiliado” a un rol le aplica el techo de permisos.
          </DialogDescription>
        </DialogHeader>

        {cargando && modos.length === 0 ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : (
          <Tabs defaultValue="roles">
            <TabsList>
              <TabsTrigger value="roles">Roles</TabsTrigger>
              <TabsTrigger value="catalogo">Catálogo</TabsTrigger>
            </TabsList>

            <TabsContent value="roles">
              <ScrollArea className="max-h-[50vh] pr-3">
                <div className="space-y-2">
                  {roles.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">No hay roles corporativos activos.</p>
                  )}
                  {roles.map((rol) => (
                    <div key={rol.iud} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{rol.rol}</p>
                        <p className="text-xs text-muted-foreground">
                          {rol.tenantCorporativo ? 'Corporativo' : 'Plataforma'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {guardando === rol.iud && <Loader2 className="h-4 w-4 animate-spin" />}
                        <Select
                          value={rol.modoAutorizacion ?? undefined}
                          onValueChange={(v) => void asignar(rol, v)}
                          disabled={guardando !== null}
                        >
                          <SelectTrigger className="w-56">
                            <SelectValue placeholder="Sin modo" />
                          </SelectTrigger>
                          <SelectContent>
                            {activos.map((m) => (
                              <SelectItem key={m.clave} value={m.clave}>{m.etiqueta}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="catalogo">
              <ScrollArea className="max-h-[50vh] pr-3">
                <div className="space-y-2">
                  {modos.map((m) => (
                    <div key={m.clave} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">{m.etiqueta}</p>
                          <code className="rounded bg-muted px-1 text-xs">{m.clave}</code>
                          {m.sistema && (
                            <Badge variant="secondary" className="gap-1">
                              <Lock className="h-3 w-3" />
                              Sistema
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Comportamiento: {COMPORTAMIENTOS.find((c) => c.value === m.comportamiento)?.label ?? m.comportamiento}
                          {m.descripcion ? ` · ${m.descripcion}` : ''}
                        </p>
                      </div>
                      <Switch
                        checked={m.activo}
                        disabled={m.sistema || !m.iud || guardando !== null}
                        onCheckedChange={(v) => void cambiarActivo(m, v)}
                        aria-label={`Activar ${m.etiqueta}`}
                      />
                    </div>
                  ))}

                  <div className="space-y-3 rounded-lg border border-dashed p-3">
                    <p className="text-sm font-medium">Nuevo modo</p>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Clave</Label>
                        <Input
                          value={borrador.clave}
                          onChange={(e) => setBorrador({ ...borrador, clave: e.target.value.toUpperCase() })}
                          placeholder="MARCO_AFILIADO_PREMIUM"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Etiqueta</Label>
                        <Input
                          value={borrador.etiqueta}
                          onChange={(e) => setBorrador({ ...borrador, etiqueta: e.target.value })}
                          placeholder="Marco afiliado premium"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label>Comportamiento del motor</Label>
                        <Select
                          value={borrador.comportamiento}
                          onValueChange={(v) => setBorrador({ ...borrador, comportamiento: v as ComportamientoModo })}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {COMPORTAMIENTOS.map((c) => (
                              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          {COMPORTAMIENTOS.find((c) => c.value === borrador.comportamiento)?.ayuda}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <Label>Descripción</Label>
                        <Input
                          value={borrador.descripcion}
                          onChange={(e) => setBorrador({ ...borrador, descripcion: e.target.value })}
                          placeholder="Opcional"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button type="button" size="sm" onClick={() => void crear()} disabled={!borradorValido || guardando !== null}>
                        {guardando === 'crear' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                        Crear modo
                      </Button>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
