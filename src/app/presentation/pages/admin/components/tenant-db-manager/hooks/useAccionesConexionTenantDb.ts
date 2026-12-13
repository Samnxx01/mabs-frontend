import { useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService } from '@/app/services/tenantDbService';
import { FORM_VACIO } from '../../../hooks/tenantDbManagerTipos';
import type { TenantDbManagerEstado } from '@/app/presentation/pages/admin/hooks/useTenantDbManager';

type Params = Pick<TenantDbManagerEstado, 'handleAbrirParametrizacion' | 'setDlgConexion' | 'form' | 'setForm' | 'setDialogoConexionModo' | 'setConfigEditando' | 'setDbOptions' | 'setDbLoading' | 'setDbModoNueva' | 'tenantsDisponibles'>;

/** Acciones propias del diálogo de registro de una conexión de base de datos. */
export function useAccionesConexionTenantDb({ handleAbrirParametrizacion, setDlgConexion, form, setForm, setDialogoConexionModo, setConfigEditando, setDbOptions, setDbLoading, setDbModoNueva, tenantsDisponibles }: Params) {
  // Última consulta de bases pedida y formulario vigente, para descartar respuestas de otra URI o conexión.
  const consultaRef = useRef(0);
  const formRef = useRef(form);
  useEffect(() => { formRef.current = form; });

  /** Al cerrar vuelve al modo de creación con el formulario vacío. */
  const cambiarApertura = (open: boolean): void => {
    setDlgConexion(open);
    if (!open) {
      setDialogoConexionModo('crear');
      setConfigEditando(null);
      setForm(FORM_VACIO);
    }
  };

  /** Abre la parametrización de contenedores de la empresa elegida. */
  const parametrizarContenedores = (): void => {
    const t = tenantsDisponibles.find(x => x.corporativo?.iud === form.corporativoId);
    if (t) handleAbrirParametrizacion(t);
  };

  /** Cambiar la URI invalida las bases ya consultadas. */
  const cambiarUri = (mongoUri: string): void => {
    setForm(f => ({ ...f, mongoUri }));
    setDbOptions([]);
    setDbModoNueva(false);
  };

  /** Lista las bases del cluster y propone el nombre del pool si estaba vacío. */
  const consultarBases = async (): Promise<void> => {
    const turno = ++consultaRef.current;
    const sigueVigente = (): boolean => turno === consultaRef.current
      && formRef.current.mongoUri === form.mongoUri
      && formRef.current.corporativoId === form.corporativoId
      && formRef.current.configId === form.configId;
    setDbLoading(true);
    try {
      const res = await tenantDbService.listarBasesDatos(
        form.mongoUri.trim(),
        form.corporativoId || undefined
      );
      if (!sigueVigente()) return;
      const dbs = res.databases ?? [];
      setDbOptions(dbs);
      setDbModoNueva(false);
      setForm(f => ({
        ...f,
        dbName: '',
        poolName: f.poolName || res.poolName || '',
      }));
      if (res.fuentePool) {
        toast.success('Usando conexión del pool activo');
      }
    } catch (err: unknown) {
      if (!sigueVigente()) return;
      toast.error((err as { message?: string } | null | undefined)?.message ?? 'No se pudo conectar al cluster. Verifica la URI.');
    } finally {
      if (turno === consultaRef.current) setDbLoading(false);
    }
  };

  /** Pasa a escribir el nombre de una base nueva o vuelve a elegir de la lista; en ambos casos limpia el nombre. */
  const cambiarModoBase = (nueva: boolean): void => {
    setDbModoNueva(nueva);
    setForm(f => ({ ...f, dbName: '' }));
  };

  return { cambiarApertura, parametrizarContenedores, cambiarUri, consultarBases, cambiarModoBase };
}
