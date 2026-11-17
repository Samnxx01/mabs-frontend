import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useMiMembresia } from '@/app/hooks/useMiMembresia';
import { useComprarMembresia } from '@/app/hooks/useComprarMembresia';

const CLAVE_APLAZADO = 'mabs.renovacionMembresiaAplazada';
const RUTAS_COMPRA = /(^|\/)(checkout|carrito|carrito-compras|finalizar-compra|productos?)(\/|$)/i;

const formatearPrecio = (precio: number, moneda: string | null): string => {
  try {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda || 'COP', maximumFractionDigits: 0 }).format(precio);
  } catch {
    return `${precio} ${moneda || ''}`.trim();
  }
};

const formatearDuracion = (horas: number): string => {
  if (horas % 24 === 0) {
    const dias = horas / 24;
    return `${dias} ${dias === 1 ? 'día' : 'días'}`;
  }
  return `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
};

/** Aviso de membresía inactiva con la oferta de renovación parametrizada (tarifa y tipo de pago del plan). */
export default function MembresiaRenovacionModal(): React.ReactElement | null {
  const { datos, inactiva } = useMiMembresia();
  const { comprar, comprando, correoDisponible } = useComprarMembresia(datos);
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);

  // "Más tarde" se recuerda en la sesión del navegador: cambiar de layout o de pantalla no vuelve a abrir el aviso.
  useEffect(() => {
    if (!inactiva) {
      sessionStorage.removeItem(CLAVE_APLAZADO);
      setAbierto(false);
      return;
    }
    setAbierto(sessionStorage.getItem(CLAVE_APLAZADO) !== '1');
  }, [inactiva]);

  const aplazar = (): void => {
    sessionStorage.setItem(CLAVE_APLAZADO, '1');
    setAbierto(false);
  };

  // La compra de productos con sesión no depende de la membresía: el aviso nunca se interpone en ese flujo.
  if (!inactiva || RUTAS_COMPRA.test(pathname)) return null;

  const renovacion = datos?.renovacion;
  const tarifa = renovacion?.tarifa;

  return (
    <Dialog open={abierto} onOpenChange={(valor) => { if (valor) setAbierto(true); else aplazar(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" /> Tu membresía está inactiva
          </DialogTitle>
          <DialogDescription>{renovacion?.requiereCompra
            ? 'Completa la compra de tu membresía con el correo de tu sesión para acceder a las funciones de venta.'
            : 'Renueva tu membresía para recuperar el acceso a las funciones de venta, como el generador de enlaces.'}</DialogDescription>
        </DialogHeader>

        {renovacion?.disponible && tarifa ? (
          <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4 text-sm">
            <p className="font-medium text-foreground">{tarifa.nombre} · Renovación</p>
            <p className="text-muted-foreground">Valor: <span className="font-medium text-foreground">{formatearPrecio(tarifa.precio, tarifa.moneda)}</span></p>
            {tarifa.tipoPagos && <p className="text-muted-foreground">Tipo de pago: <span className="font-medium text-foreground">{tarifa.tipoPagos}</span></p>}
            <p className="text-muted-foreground">Vigencia: <span className="font-medium text-foreground">{formatearDuracion(tarifa.duracionVigenciaHoras)}</span></p>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-sm text-muted-foreground">
            {renovacion?.motivo || 'La renovación no está disponible por ahora. Contacta a soporte.'}
          </p>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={aplazar}>Más tarde</Button>
          {renovacion?.requiereCompra && <Button disabled={comprando || !correoDisponible} onClick={() => void comprar()}>{comprando ? 'Preparando…' : 'Comprar membresía'}</Button>}
          {renovacion?.disponible && renovacion.enlace && (
            <Button className="gap-2" disabled={comprando || !correoDisponible} onClick={() => void comprar()}>
              <RefreshCw className="h-4 w-4" /> {comprando ? 'Preparando…' : 'Renovar ahora'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
