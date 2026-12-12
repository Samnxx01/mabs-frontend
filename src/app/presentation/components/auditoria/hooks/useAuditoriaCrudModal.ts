import { useCallback, useEffect, useState } from 'react';
import { AUDITORIA_CRUD_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { toast } from 'react-toastify';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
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

  /** Consulta la página con promesas; `loading` y el vaciado los hace `cargar` o, al abrir, el ajuste de abajo. */
  const consultar = useCallback((): Promise<void> => {
    if (!entidad) return Promise.resolve();
    const filtros = { pagina, limite: 10, accion: accion === 'TODAS' ? '' : accion };
    return (entidadId
      ? auditoriaCrudService.listar(entidad, entidadId, filtros)
      : auditoriaCrudService.listarPorFormulario({ ...filtros, entidad }))
      .then(setData)
      .catch((error: unknown) => {
        toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo consultar la auditoría.');
      })
      .finally(() => setLoading(false));
  }, [accion, entidad, entidadId, pagina]);

  const cargar = useCallback(async () => {
    if (!entidad) return;
    setLoading(true);
    setData(VACIA);
    await consultar();
  }, [entidad, consultar]);

  // Cambiar filtro o entidad vuelve a la primera página (durante el render, no en un efecto).
  useAjustarAlCambiar([accion, entidad, entidadId], () => setPagina(1));

  // Al abrir o cambiar la consulta se vacía la tabla y se enciende la carga durante el render.
  useAjustarAlCambiar([open, consultar], () => {
    if (open && entidad) {
      setLoading(true);
      setData(VACIA);
    }
  }, { incluirMontaje: true });

  useEffect(() => { if (open) void consultar(); }, [open, consultar]);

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
