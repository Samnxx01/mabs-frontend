import { useState } from 'react';
import { toast } from 'react-toastify';
import {
  actualizarRegistroCatalogo, crearRegistroCatalogo, desactivarRegistroCatalogo, type SegmentoCatalogo,
} from '@/app/services/admin/catalogoTenantService';
import type { CatalogoTenant } from '../parametrizacionCatologTenantDatos';

export type Borrador = Record<string, any>;

/** Registros del segmento con la forma que guarda el backend (`codigo`, `seccion`). */
export const registrosDe = (catalogo: CatalogoTenant, segmento: SegmentoCatalogo): Borrador[] => {
  if (segmento === 'secciones') return catalogo.secciones.map(({ id, ...r }) => ({ codigo: id, ...r }));
  if (segmento === 'endpoints') return catalogo.endpoints.map(({ id, section, ...r }) => ({ codigo: id, seccion: section, ...r }));
  return catalogo.metodos.map((m) => ({ ...m }));
};

const nuevo = (segmento: SegmentoCatalogo, catalogo: CatalogoTenant): Borrador => {
  if (segmento === 'secciones') return { codigo: '', label: '', tono: 'primary', icono: 'Layers' };
  if (segmento === 'metodos') return { codigo: 'GET', tono: 'primary' };
  return {
    codigo: '', seccion: catalogo.secciones[0]?.id ?? '', method: 'GET', path: '/api/', title: '', description: '',
    fields: [], comportamiento: {},
  };
};

/** Estado y acciones del administrador del catálogo. */
export function useCatalogoAdmin(catalogo: CatalogoTenant, recargar: () => Promise<void>) {
  const [segmento, setSegmento] = useState<SegmentoCatalogo>('secciones');
  const [seleccion, setSeleccion] = useState('');
  const [borrador, setBorrador] = useState<Borrador>(() => nuevo('secciones', catalogo));
  const [guardando, setGuardando] = useState(false);

  const registros = registrosDe(catalogo, segmento);
  const existente = registros.find((r) => r.codigo === seleccion);

  const elegir = (codigo: string, seg: SegmentoCatalogo = segmento) => {
    const fila = registrosDe(catalogo, seg).find((r) => r.codigo === codigo);
    setSeleccion(fila ? codigo : '');
    setBorrador(fila ? structuredClone(fila) : nuevo(seg, catalogo));
  };

  const cambiarSegmento = (seg: SegmentoCatalogo) => { setSegmento(seg); elegir('', seg); };
  const cambiar = (cambios: Borrador) => setBorrador((prev) => ({ ...prev, ...cambios }));

  const ejecutar = async (accion: () => Promise<unknown>, mensaje: string) => {
    try {
      setGuardando(true);
      await accion();
      await recargar();
      toast.success(mensaje);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el catálogo.');
    } finally {
      setGuardando(false);
    }
  };

  const guardar = () => ejecutar(async () => {
    const codigo = String(borrador.codigo || '').trim();
    const cuerpo = { ...borrador, codigo, orden: borrador.orden === '' ? undefined : borrador.orden };
    if (existente) await actualizarRegistroCatalogo(segmento, existente.codigo, cuerpo);
    else await crearRegistroCatalogo(segmento, cuerpo);
    setSeleccion(codigo);
  }, 'Registro guardado.');

  const alternarEstado = () => ejecutar(async () => {
    if (!existente) return;
    const activo = existente.estado !== false;
    if (activo) await desactivarRegistroCatalogo(segmento, existente.codigo);
    else await actualizarRegistroCatalogo(segmento, existente.codigo, { estado: true });
    cambiar({ estado: !activo });
  }, existente?.estado === false ? 'Registro reactivado.' : 'Registro desactivado.');

  return { segmento, cambiarSegmento, registros, seleccion, elegir, existente, borrador, cambiar, guardar, alternarEstado, guardando };
}
