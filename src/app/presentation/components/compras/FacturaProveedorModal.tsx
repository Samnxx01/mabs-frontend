/**
 * Contenedor del modal de factura de proveedor: conecta `useFacturaProveedorModal` con la vista sin lógica.
 * EN: Supplier-invoice modal container.
 */
import { useMemo } from 'react';
import { useFacturaProveedorModal } from '@/app/hooks/compras/useFacturaProveedor';
import FacturaProveedorModalView from './FacturaProveedorModalView';

interface Props {
  abierto: boolean;
  proveedores: Array<{ nombre?: string; nit?: string }>;
  onCerrar: () => void;
  onRegistrada?: (mensaje: string) => void;
}

export default function FacturaProveedorModal({ abierto, proveedores, onCerrar, onRegistrada }: Props): React.ReactElement {
  const m = useFacturaProveedorModal(abierto, onRegistrada);
  const opcionesProveedor = useMemo(() => proveedores
    .filter((p) => String(p.nit ?? '').trim())
    .map((p) => ({ valor: String(p.nit).trim(), etiqueta: `${p.nombre ?? ''} · NIT ${p.nit}` })), [proveedores]);
  const cerrar = (): void => { m.reiniciar(); onCerrar(); };
  return (
    <FacturaProveedorModalView
      abierto={abierto}
      proveedores={opcionesProveedor}
      proveedorNit={m.proveedorNit}
      onProveedor={m.setProveedorNit}
      buscar={m.buscar}
      onBuscar={m.setBuscar}
      ordenes={m.ordenes}
      facturasDeLaOrden={m.facturasDeLaOrden}
      cargando={m.cargando}
      errorCarga={m.errorCarga?.message}
      ordenSeleccionada={m.ordenSeleccionada}
      onSeleccionarOrden={m.seleccionarOrden}
      opcionesReferencia={m.opcionesReferencia}
      form={m.form}
      onCambiar={m.cambiar}
      modo={m.modo}
      onModo={m.setModo}
      pdf={m.pdf}
      onPdf={m.setPdf}
      error={m.error?.message}
      guardando={m.guardando}
      onGuardar={() => { void m.guardar().then((ok) => { if (ok) onCerrar(); }); }}
      onCerrar={cerrar}
      onVerPdf={(id) => { void m.verPdf(id); }}
    />
  );
}
