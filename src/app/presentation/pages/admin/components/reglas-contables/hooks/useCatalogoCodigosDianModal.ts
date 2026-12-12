// Estado y acciones del catálogo de códigos DIAN (tributos y retenciones).
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import reglasContablesService, { type CatalogoCodigo } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';

const DOMINIO_TRIBUTOS = 'DIAN_TRIBUTOS';

const DOMINIO_LISTAS = 'DIAN_LISTAS';

type Draft = {
  codigo: string;
  nombre: string;
  descripcion: string;
  lista: string;
  chargeIndicator: boolean;
};

const draftInicial: Draft = { codigo: '', nombre: '', descripcion: '', lista: '', chargeIndicator: true };

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

/**
 * Carga y mutaciones del catálogo de códigos DIAN.
 * @param open Indica si el diálogo está abierto (dispara la carga).
 */
export function useCatalogoCodigosDianModal(open: boolean) {
  const [items, setItems] = useState<CatalogoCodigo[]>([]);
  const [listas, setListas] = useState<CatalogoCodigo[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draft, setDraft] = useState<Draft>(draftInicial);

  const cargar = async (): Promise<void> => {
    setLoading(true);
    try {
      const [tributos, listasDian] = await Promise.all([
        reglasContablesService.listarCatalogoCodigosAdmin(DOMINIO_TRIBUTOS),
        reglasContablesService.listarCatalogoCodigos(DOMINIO_LISTAS).catch(() => [] as CatalogoCodigo[]),
      ]);
      setItems(tributos);
      setListas(listasDian);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo cargar el catálogo de códigos DIAN.'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  // Al abrir: reinicia el borrador durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => { if (open) setDraft(draftInicial); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
  }, [open]);

  const crear = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    try {
      setSubmitting(true);
      const { msg } = await reglasContablesService.crearCatalogoCodigo({
        dominio: DOMINIO_TRIBUTOS,
        codigo: draft.codigo.trim(),
        nombre: draft.nombre.trim(),
        descripcion: draft.descripcion.trim(),
        metadata: {
          ...(draft.lista.trim() ? { lista: draft.lista.trim() } : {}),
          chargeIndicator: draft.chargeIndicator,
        },
      });
      toast.success(msg || 'Código registrado.');
      setDraft(draftInicial);
      await cargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo registrar el código.'));
    } finally {
      setSubmitting(false);
    }
  };

  const alternarEstado = async (item: CatalogoCodigo): Promise<void> => {
    try {
      await reglasContablesService.actualizarCatalogoCodigo(DOMINIO_TRIBUTOS, item.codigo, {
        estado: item.estado === false,
      });
      await cargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo cambiar el estado.'));
    }
  };

  const cargarOficiales = async (): Promise<void> => {
    try {
      setSubmitting(true);
      const { msg } = await reglasContablesService.sembrarCatalogoCodigosOficiales();
      toast.success(msg || 'Códigos oficiales DIAN cargados.');
      await cargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudieron cargar los códigos oficiales.'));
    } finally {
      setSubmitting(false);
    }
  };

  const eliminar = async (item: CatalogoCodigo): Promise<void> => {
    if (!window.confirm(`¿Eliminar el código "${item.codigo}" del catálogo DIAN?`)) return;
    try {
      const { msg } = await reglasContablesService.eliminarCatalogoCodigo(DOMINIO_TRIBUTOS, item.codigo);
      toast.success(msg || 'Código eliminado.');
      await cargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo eliminar el código.'));
    }
  };

  return {
    items,
    listas,
    loading,
    submitting,
    draft,
    setDraft,
    crear,
    alternarEstado,
    cargarOficiales,
    eliminar,
  };
}
