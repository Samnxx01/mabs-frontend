/**
 * Alta de un punto de venta (caja POS) con `POST /api/pos/cajas`. El backend exige código y nombre (400), bodega activa (409)
 * y código único por empresa (409). Se guarda en mayúsculas. Al crear, recarga el panel para que la caja aparezca en
 * asignación, autorizaciones, POS de mostrador y POS electrónico.
 * EN: Creates a POS cash register and reloads the panel.
 */
import React from 'react';
import { toast } from 'sonner';
import { posService } from '@/app/services/posService';
import { mensajeError } from '../cajas/cajasUtils';

export type BorradorPuntoVenta = { codigo: string; nombre: string; bodegaId: string };

const VACIO: BorradorPuntoVenta = { codigo: '', nombre: '', bodegaId: '' };

export function useNuevoPuntoVenta(alCrear: () => Promise<void>) {
  const [abierto, setAbierto] = React.useState(false);
  const [borrador, setBorrador] = React.useState<BorradorPuntoVenta>(VACIO);
  const [guardando, setGuardando] = React.useState(false);
  const [error, setError] = React.useState('');

  const abrir = () => { setBorrador(VACIO); setError(''); setAbierto(true); };
  const cerrar = () => { if (!guardando) setAbierto(false); };
  const cambiar = (cambios: Partial<BorradorPuntoVenta>) => setBorrador((p) => ({ ...p, ...cambios }));

  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      await posService.crearCaja({ codigo: borrador.codigo.trim().toUpperCase(), nombre: borrador.nombre.trim(), bodegaId: borrador.bodegaId });
      toast.success('Punto de venta creado.');
      setAbierto(false);
      await alCrear();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear el punto de venta.'));
    } finally {
      setGuardando(false);
    }
  };

  const incompleto = !borrador.codigo.trim() || !borrador.nombre.trim() || !borrador.bodegaId;

  return { abierto, abrir, cerrar, borrador, cambiar, guardar, guardando, error, incompleto };
}
