import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useConciliacionComisiones } from '@/app/hooks/membresia/useConciliacionComisiones';
import { GovernedButton } from '@/app/presentation/actions/GovernedButton';

const monto = (valor: number, moneda = 'COP') => new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda }).format(valor);
export default function ConciliacionComisionesModal({ onProcesado }: { onProcesado: () => void | Promise<void> }) {
    const [abierto, setAbierto] = useState(false);
    const datos = useConciliacionComisiones(onProcesado);
    return <>
        <GovernedButton actionId="membership.commissions.reconcile" type="button" variant="outline" size="sm" onClick={() => { setAbierto(true); void datos.revisar(); }}>Conciliar comisiones</GovernedButton>
        <Dialog open={abierto} onOpenChange={valor => { if (!datos.ocupado) setAbierto(valor); }}>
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
                    const procesable = ['CREAR_FALTANTES', 'ENVIAR_CORREO'].includes(fila.accion);
                    return <div key={fila.referencia} className="space-y-2 rounded-lg border p-3">
                        <label className="flex items-start gap-2 text-sm">
                            <input type="checkbox" checked={datos.seleccionadas.includes(fila.referencia)} disabled={!procesable || datos.ocupado || (datos.seleccionadas.length >= 20 && !datos.seleccionadas.includes(fila.referencia))} onChange={() => datos.seleccionar(fila.referencia)} />
                            <span><strong>{fila.correo || fila.referencia}</strong><span className="block break-all text-xs text-muted-foreground">{fila.referencia}</span></span>
                        </label>
                        <p className="text-sm">{fila.detalle}</p>
                        {fila.distribucion?.length ? <div className="text-xs space-y-1">
                            <p>Comprador: nivel 0, sin comisión por su propio pago.</p>
                            {fila.distribucion.map(item => <p key={`${item.usuarioDestino}-${item.generacion}`}>Nivel {item.generacion} · Beneficiario {item.beneficiarioCorreo || item.usuarioDestino} · {item.porcentaje * 100}% · {monto(item.montoGanado, fila.moneda)} · {item.existente ? 'Ya existe' : 'Faltante'}</p>)}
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
