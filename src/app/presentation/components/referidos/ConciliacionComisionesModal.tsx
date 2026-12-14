import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useConciliacionComisiones } from '@/app/hooks/membresia/useConciliacionComisiones';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';

export default function ConciliacionComisionesModal({ onProcesado }: { onProcesado: () => void | Promise<void> }) {
    const datos = useConciliacionComisiones(onProcesado);
    return <>
        <GovernedButton actionId="membership.commissions.reconcile" type="button" variant="outline" size="sm" onClick={datos.abrir}>Conciliar comisiones</GovernedButton>
        <Dialog open={datos.abierto} onOpenChange={datos.cambiarAbierto}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Conciliar comisiones</DialogTitle>
                    <DialogDescription>Revisa pagos de tu red. Se crean solo vouchers faltantes o se reenvía la activación para continuar el registro. Máximo 20 pagos por ejecución.</DialogDescription>
                </DialogHeader>
                {datos.error && <p role="alert" className="text-sm text-destructive">{datos.error}</p>}
                {datos.ocupado && <p role="status" className="text-sm">Procesando…</p>}
                {datos.resultados.length > 0 && <div role="status" className="space-y-2 rounded border p-3">{datos.resultados.map(fila => <p key={fila.referencia} className="text-sm">{fila.referencia}: {fila.detalle}</p>)}</div>}
                {datos.hayMas && <p className="text-sm">Se muestran las 100 membresías más recientes. Las anteriores requieren revisión individual.</p>}
                <div className="space-y-3">{datos.filas.map(fila => {
                    return <div key={fila.referencia} className="space-y-2 rounded-lg border p-3">
                        <label className="flex items-start gap-2 text-sm">
                            <input type="checkbox" checked={fila.seleccionada} disabled={fila.deshabilitada} onChange={() => datos.seleccionar(fila.referencia)} />
                            <span><strong>{fila.correo || fila.referencia}</strong><span className="block break-all text-xs text-muted-foreground">{fila.referencia}</span></span>
                        </label>
                        <p className="text-sm">{fila.detalle}</p>
                        {!!fila.pasos.length && <ol className="grid gap-1 rounded bg-muted/40 p-3 text-xs sm:grid-cols-2">
                            {fila.pasos.map(paso => <li key={paso.paso} className={paso.bloqueado ? 'text-destructive' : ''}>
                                {paso.numero}. {paso.paso}: <strong>{paso.etiqueta}</strong>
                            </li>)}
                        </ol>}
                        {fila.reparto.length ? <div className="text-xs space-y-1">
                            <p>Comprador: nivel 0, sin comisión por su propio pago.</p>
                            {fila.reparto.map(item => <p key={item.clave}>{item.texto}</p>)}
                        </div> : null}
                    </div>;
                })}</div>
                {!datos.ocupado && !datos.error && !datos.filas.length && <p className="text-sm">No hay membresías para revisar en tu red.</p>}
                <div className="flex justify-end gap-2">
                    <Button variant="outline" disabled={datos.ocupado} onClick={() => void datos.revisar()}>Revisar de nuevo</Button>
                    <Button disabled={datos.ocupado || !datos.seleccionadas.length} onClick={() => void datos.procesar()}>Procesar pendientes ({datos.seleccionadas.length})</Button>
                </div>
            </DialogContent>
        </Dialog>
    </>;
}
