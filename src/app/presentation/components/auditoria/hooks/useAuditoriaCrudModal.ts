import { useCallback, useEffect, useState } from 'react';
import { AUDITORIA_CRUD_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import auditoriaCrudService from '@/app/services/auditoriaCrudService';
import { VACIA, AuditoriaCrudModalProps } from './auditoriaCrudModalTipos';

/**
 * Estado, efectos y acciones de AuditoriaCrudModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAuditoriaCrudModal(props: AuditoriaCrudModalProps) {
  const { open, entidad, entidadId, recursoEnVivo } = props;

  const [data, setData] = useState(VACIA);

  const [accion, setAccion] = useState('TODAS');

  const [pagina, setPagina] = useState(1);

  const [loading, setLoading] = useState(false);

  const cargar = useCallback(async () => {
    if (!entidad) return;
    try {
      setLoading(true);
      setData(VACIA);
      const filtros = { pagina, limite: 10, accion: accion === 'TODAS' ? '' : accion };
      setData(entidadId
        ? await auditoriaCrudService.listar(entidad, entidadId, filtros)
        : await auditoriaCrudService.listarPorFormulario({ ...filtros, entidad }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo consultar la auditoría.');
    } finally { setLoading(false); }
  }, [accion, entidad, entidadId, pagina]);

  useEffect(() => { if (open) void cargar(); }, [open, cargar]);

  useEffect(() => { setPagina(1); }, [accion, entidad, entidadId]);

  useEffect(() => {
    if (!open) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refrescar = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void cargar(), 150);
    };
    window.addEventListener(AUDITORIA_CRUD_BROWSER_EVENT, refrescar);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(AUDITORIA_CRUD_BROWSER_EVENT, refrescar);
    };
  }, [open, cargar]);

  useContenidoPublicoEnVivo(recursoEnVivo ?? '__sin_recurso__', () => { if (open) void cargar(); });

  return {
    cargar,
    data,
    accion,
    setAccion,
    pagina,
    setPagina,
    loading,
  };
}
