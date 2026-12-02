import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { useEliminarRuta } from './hooks/useEliminarRuta';

/** El backend determina por rol si corresponde eliminar o desactivar. */

export default function EliminarRuta() {
  const {
    accion,
    autorizado,
    etiqueta,
    eliminar,
    id,
    setId,
    rutas,
    ruta,
    cargando,
    leyendo,
    guardando,
    confirmar,
    setConfirmar,
    error,
    setRevision,
  } = useEliminarRuta();

  return <div className="mx-auto max-w-3xl p-4 sm:p-6"><Card>
    <CardHeader><CardTitle>Eliminar o desactivar ruta</CardTitle></CardHeader>
    <CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">La acción disponible depende de los permisos de tu rol sobre la ruta seleccionada.</p>
      <Select value={id} onValueChange={setId} disabled={cargando || guardando}><SelectTrigger aria-label="Ruta a eliminar"><SelectValue placeholder="Selecciona una ruta" /></SelectTrigger><SelectContent>{rutas.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name} · {item.path}</SelectItem>)}</SelectContent></Select>
      {(cargando || leyendo) && <Precarga variante="seccion" mensaje="Consultando permisos" />}
      {error && <div role="alert">{error} <Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></div>}
      {ruta && !leyendo && <div className="space-y-4 rounded-xl border p-4"><p className="font-medium">{ruta.name}</p><p className="break-all text-sm">{ruta.path}</p>
        {!autorizado && !cargando && <p role="alert">Tu rol no tiene una acción de baja permitida para esta ruta.</p>}
        <Button variant="destructive" disabled={!autorizado || guardando || cargando || Boolean(error)} onClick={() => setConfirmar(true)}>{etiqueta} ruta</Button>
      </div>}
    </CardContent>
  </Card><AlertDialog open={confirmar} onOpenChange={(value) => { if (!guardando) setConfirmar(value); }}><AlertDialogContent>
    <AlertDialogHeader><AlertDialogTitle>{etiqueta} {ruta?.name}</AlertDialogTitle><AlertDialogDescription>{accion === 'DESACTIVAR' ? 'La ruta dejará de estar activa.' : 'Se solicitará la eliminación de esta ruta. El servidor comprobará los permisos y las dependencias antes de realizarla.'}</AlertDialogDescription></AlertDialogHeader>
    <AlertDialogFooter><AlertDialogCancel disabled={guardando}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={guardando || !autorizado} onClick={(event) => { event.preventDefault(); void eliminar(); }}>{guardando ? 'Procesando…' : `Confirmar ${etiqueta.toLowerCase()}`}</AlertDialogAction></AlertDialogFooter>
  </AlertDialogContent></AlertDialog></div>;

}
