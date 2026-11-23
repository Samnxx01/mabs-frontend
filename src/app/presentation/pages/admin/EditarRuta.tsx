import RutaDatosForm from './editar-ruta/components/RutaDatosForm';
import { Loader2, Pencil, RefreshCw, Save, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { useEditarRuta } from './hooks/useEditarRuta';
import { EditarRutaProps } from './hooks/editarRutaTipos';
export type { EditarRutaProps } from './hooks/editarRutaTipos';

/** Página independiente de edición. Se registra en Gestión de Rutas como EditarRuta. */
/** Props de la página de edición de ruta: id inicial opcional y aviso al terminar de actualizar. */

export default function EditarRuta(props: EditarRutaProps = {}) {
  const {
    modificado,
    seleccionadaListado,
    editable,
    bloqueado,
    opcionesRutas,
    elegir,
    revisar,
    guardar,
    rutas,
    tipos,
    accesos,
    rutaId,
    setRutaId,
    ruta,
    form,
    setForm,
    original,
    busqueda,
    setBusqueda,
    cargando,
    leyendo,
    guardando,
    error,
    setError,
    setRevision,
    pendiente,
    setPendiente,
    confirmarGuardado,
    setConfirmarGuardado,
  } = useEditarRuta(props);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 p-4 sm:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Pencil className="h-5 w-5 text-primary" /> Editar ruta</CardTitle>
          <CardDescription>Selecciona una ruta para editar su jerarquía, componente y presentación.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Buscar ruta" className="pl-9" placeholder="Buscar por nombre, ruta o componente" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} /></div>
            <Button type="button" variant="outline" size="icon" aria-label="Recargar editor" disabled={cargando || guardando || modificado} onClick={() => setRevision((value) => value + 1)}><RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} /></Button>
          </div>
          <Select value={rutaId} onValueChange={elegir} disabled={cargando || guardando}>
            <SelectTrigger aria-label="Ruta a editar"><SelectValue placeholder="Selecciona una ruta existente" /></SelectTrigger>
            <SelectContent>{opcionesRutas.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name} · {item.path}</SelectItem>)}</SelectContent>
          </Select>
          {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}
          {(cargando || leyendo) && <p role="status" className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Cargando editor…</p>}
        </CardContent>
      </Card>

      {ruta && form && !leyendo && !cargando && <Card>
        <CardHeader><CardTitle className="text-lg">{ruta.name}</CardTitle><CardDescription>{ruta.path}</CardDescription></CardHeader>
        <CardContent>
          {!editable && <p className="mb-5 flex items-center gap-2 rounded-lg bg-muted p-3 text-sm"><ShieldCheck className="h-4 w-4" /> Tu acceso a esta ruta es de consulta.</p>}
          <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); revisar(); }}>
            <RutaDatosForm form={form} onChange={setForm} rutas={rutas} tipos={tipos} accesos={accesos} rutaId={rutaId} bloqueado={bloqueado} puedeCambiarEstado={ruta.puedeCambiarEstado !== false && seleccionadaListado?.puedeCambiarEstado !== false} />
            <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={guardando || !modificado} onClick={() => setPendiente(rutaId)}>Descartar cambios</Button><Button type="submit" disabled={bloqueado || !modificado}><Save className="mr-2 h-4 w-4" /> Actualizar ruta</Button></div>
          </form>
        </CardContent>
      </Card>}

      <AlertDialog open={pendiente !== null} onOpenChange={(value) => { if (!value) setPendiente(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>¿Descartar los cambios?</AlertDialogTitle><AlertDialogDescription>Los cambios que aún no guardaste se perderán.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Seguir editando</AlertDialogCancel><AlertDialogAction onClick={() => { setForm(original); setError(''); if (pendiente) setRutaId(pendiente); setPendiente(null); }}>Descartar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
      <AlertDialog open={confirmarGuardado} onOpenChange={(value) => { if (!guardando) setConfirmarGuardado(value); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Actualizar {ruta?.name}</AlertDialogTitle><AlertDialogDescription>Se guardarán los cambios de esta ruta. Modificar el componente, la jerarquía o el tipo de acceso puede cambiar cómo se muestra y quién puede acceder.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={guardando}>Volver</AlertDialogCancel><AlertDialogAction disabled={guardando} onClick={(e) => { e.preventDefault(); void guardar(); }}>{guardando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirmar actualización</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );

}
