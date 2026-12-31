/**
 * Alta de un punto de venta (caja POS) con `POST /api/pos/cajas`. El backend exige código y nombre (400), sucursal
 * activa de la empresa (400/409), bodega activa relacionada con esa sucursal (409), sucursal del corporativo de la
 * empresa salvo super usuario (403) y código único por empresa (409). Al crear, recarga el panel.
 * EN: Creates a POS cash register inside a branch and reloads the panel.
 */
import React from 'react';
import { toast } from 'sonner';
import { posService } from '@/app/services/posService';
import { mensajeError } from '../cajas/cajasUtils';

export type BorradorPuntoVenta = { codigo: string; nombre: string; sucursalCodigo: string; bodegaId: string };

const VACIO: BorradorPuntoVenta = { codigo: '', nombre: '', sucursalCodigo: '', bodegaId: '' };

export function useNuevoPuntoVenta(alCrear: () => Promise<void>) {
  const [abierto, setAbierto] = React.useState(false);
  const [borrador, setBorrador] = React.useState<BorradorPuntoVenta>(VACIO);
  const [guardando, setGuardando] = React.useState(false);
  const [error, setError] = React.useState('');

  const abrir = () => { setBorrador(VACIO); setError(''); setAbierto(true); };
  const cerrar = () => { if (!guardando) setAbierto(false); };
  const cambiar = (cambios: Partial<BorradorPuntoVenta>) => setBorrador((p) => ({ ...p, ...cambios }));
  /** Cambiar de sucursal limpia la bodega: solo valen las bodegas relacionadas con la sucursal elegida. */
  const elegirSucursal = (sucursalCodigo: string) => setBorrador((p) => ({ ...p, sucursalCodigo, bodegaId: '' }));

  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      await posService.crearCaja({
        codigo: borrador.codigo.trim().toUpperCase(), nombre: borrador.nombre.trim(),
        sucursalCodigo: borrador.sucursalCodigo, bodegaId: borrador.bodegaId,
      });
      toast.success('Punto de venta creado.');
      setAbierto(false);
      await alCrear();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear el punto de venta.'));
    } finally {
      setGuardando(false);
    }
  };

  const incompleto = !borrador.codigo.trim() || !borrador.nombre.trim() || !borrador.sucursalCodigo || !borrador.bodegaId;

  return { abierto, abrir, cerrar, borrador, cambiar, elegirSucursal, guardar, guardando, error, incompleto };
}
