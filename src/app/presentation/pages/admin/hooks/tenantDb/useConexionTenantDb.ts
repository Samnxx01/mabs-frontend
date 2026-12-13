import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDbConfig, type TenantDbConfigEditable, type TenantDisponible, type ContenedorParametrizacion } from '@/app/services/tenantDbService';
import { resolveConfigRefId, resolveContenedorId, resolveTenantDisponibleByCorporativoId, FormConexion, FORM_VACIO, DialogoConexionModo } from '../tenantDbManagerTipos';
import type { useContenedoresTenant } from './useContenedoresTenant';

type Opciones = {
  configs: TenantDbConfig[];
  tenantsDisponibles: TenantDisponible[];
  esSuperAdmin: boolean;
  contenedores: ReturnType<typeof useContenedoresTenant>;
  cargarConfigs: () => Promise<void>;
};

/** Diálogo de conexión (alta y edición): formulario, empresa, contenedor y conexión padre. */
export function useConexionTenantDb({ configs, tenantsDisponibles, esSuperAdmin, contenedores: estadoContenedores, cargarConfigs }: Opciones) {
  const {
    contenedoresPorTenant, setContenedoresPorTenant, contenedoresVisibles, cargarContenedoresTenant, cargarContenedoresVisibles,
  } = estadoContenedores;

  const [saving, setSaving] = useState(false);

  // ── Dialog conexión ──
  const [dlgConexion, setDlgConexion] = useState(false);

  const [form, setForm] = useState<FormConexion>(FORM_VACIO);

  const [showUri, setShowUri] = useState(false);

  const [dialogoConexionModo, setDialogoConexionModo] = useState<DialogoConexionModo>('crear');

  const [, setConfigEditando] = useState<TenantDbConfig | null>(null);

  // ── Bases de datos del cluster ──
  const [dbOptions, setDbOptions] = useState<string[]>([]);

  const [dbLoading, setDbLoading] = useState(false);

  const [dbModoNueva, setDbModoNueva] = useState(false);

  // Cada apertura del diálogo (alta o edición): lo que responda para una anterior no toca el formulario actual.
  const aperturaRef = useRef(0);

  const handleGuardar = async () => {
    if (!form.corporativoId || !form.contenedorId || !form.poolName.trim() || !form.mongoUri || !form.dbName) {
      toast.warning('Completa empresa, contenedor y todos los campos obligatorios');
      return;
    }
    const apertura = aperturaRef.current;
    setSaving(true);
    try {
      const res = await tenantDbService.guardarConexion({
        configId: form.configId || undefined,
        corporativoId: form.corporativoId,
        contenedorId: form.contenedorId,
        parentTenantDbConfigId: form.parentTenantDbConfigId || null,
        poolName:      form.poolName.trim(),
        mongoUri:      form.mongoUri,
        dbName:        form.dbName,
        urlBase:       form.urlBase || null,
        backupReplicaDbName: form.parentTenantDbConfigId ? (form.backupReplicaDbName?.trim() || null) : null,
      });
      toast.success(res.msg ?? 'Conexión guardada');
      if (apertura === aperturaRef.current) {
        setDlgConexion(false);
        setForm(FORM_VACIO);
      }
      void cargarConfigs();
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error guardando conexión');
    } finally {
      setSaving(false);
    }
  };

  /** Guarda la conexión (alta o edición): ambos modos pasan por el mismo guardado de `handleGuardar`. */
  const handleGuardarConexion = async () => {
    await handleGuardar();
  };

  const abrirDlgNuevaConexion = () => {
    aperturaRef.current += 1;
    setDialogoConexionModo('crear');
    setConfigEditando(null);
    setForm(FORM_VACIO);
    setDbOptions([]);
    setDbModoNueva(false);
    setDlgConexion(true);
  };

  const abrirDlgEditarConexion = async (config: TenantDbConfig) => {
    const configId = String(config.iud || '').trim();
    if (!configId) {
      toast.warning('No se pudo resolver la configuración a editar');
      return;
    }

    if (!esSuperAdmin) {
      toast.warning('Solo tenantSuperAdmin puede editar conexiones');
      return;
    }

    const apertura = ++aperturaRef.current;
    setSaving(true);
    try {
      const res = await tenantDbService.obtenerConfigEditable(configId);
      if (apertura !== aperturaRef.current) return;
      const editable: TenantDbConfigEditable = res.data;
      const corporativoId = typeof editable.corporativo === 'string'
        ? editable.corporativo
        : editable.corporativo?.iud ?? '';

      setDialogoConexionModo('editar');
      setConfigEditando(editable);
      setShowUri(false);
      setDbOptions([]);
      setDbModoNueva(false);
      setForm({
        configId: editable.iud,
        corporativoId,
        contenedorId: resolveContenedorId(editable.contenedorId),
        parentTenantDbConfigId:
          typeof editable.parentTenantDbConfig === 'string'
            ? editable.parentTenantDbConfig
            : editable.parentTenantDbConfig?.iud || editable.parentTenantDbConfig?._id || '',
        poolName: editable.poolName || '',
        mongoUri: editable.mongoUri || '',
        dbName: editable.dbName || '',
        urlBase: editable.urlBase || '',
        backupReplicaDbName: editable.backupReplicaDbName?.trim() || '',
      });
      setDlgConexion(true);
      toast.info(`Conexión temporal cargada para edición: ${editable.poolName || editable.dbName}`);
    } catch (err: unknown) {
      if (apertura !== aperturaRef.current) return;
      toast.error((err as Error)?.message ?? 'No se pudo cargar la conexión editable');
    } finally {
      setSaving(false);
    }
  };

  const handleSeleccionarEmpresa = (corporativoId: string) => {
    setForm(f => ({ ...f, corporativoId, contenedorId: '', parentTenantDbConfigId: '', urlBase: '', poolName: '', dbName: '', backupReplicaDbName: '' }));
    setDbOptions([]);
    setDbModoNueva(false);
    if (!corporativoId) return;
    if (esSuperAdmin) {
      void cargarContenedoresVisibles({ silent: true });
    }
    const tenantGlobalId = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, corporativoId)?.iud ?? '';
    // Siempre recargar al cambiar empresa: se limpia la caché y la pide el efecto de `form.corporativoId`.
    if (tenantGlobalId) {
      setContenedoresPorTenant(prev => {
        const next = new Map(prev);
        next.delete(tenantGlobalId);
        return next;
      });
    }

    // Pre-cargar poolName y dbName si ya tiene config guardada
    const configExistente = configs.find(c => {
      const cid = typeof c.corporativo === 'string' ? c.corporativo : c.corporativo?.iud;
      return cid === corporativoId;
    });
    if (configExistente) {
      setForm(f => ({
        ...f,
        poolName: configExistente.poolName ?? '',
        dbName: configExistente.dbName ?? '',
      }));
    }
  };

  const handleSeleccionarContenedor = (contenedor: ContenedorParametrizacion) => {
    setForm(f => ({
      ...f,
      contenedorId: contenedor.iud,
      urlBase: contenedor.dominioFrontend || contenedor.apisDominios?.dominio || f.urlBase,
    }));
  };

  /** Indica si la conexión cuelga, directa o indirectamente, de la que se está editando. */
  const desciendeDeLaEditada = (inicio: TenantDbConfig): boolean => {
    const vistos = new Set<string>();
    let actual: TenantDbConfig | undefined = inicio;
    while (form.configId && actual && !vistos.has(actual.iud)) {
      vistos.add(actual.iud);
      const padreId = resolveConfigRefId(actual.parentTenantDbConfig);
      if (padreId === form.configId) return true;
      actual = configs.find((cfg) => cfg.iud === padreId);
    }
    return false;
  };

  // Ni ella misma ni sus descendientes pueden ser su padre (crearía un ciclo).
  const configsJerarquicasEmpresa = configs.filter((cfg) => {
    const cid = typeof cfg.corporativo === 'string' ? cfg.corporativo : cfg.corporativo?.iud;
    return cid === form.corporativoId && cfg.iud !== form.configId && !desciendeDeLaEditada(cfg);
  });

  const configsPadreDelContenedor = configsJerarquicasEmpresa.filter((cfg) => {
    const contenedorCfgId = resolveContenedorId(cfg.contenedorId);
    return !!form.contenedorId && contenedorCfgId === form.contenedorId;
  });

  const debeOcultarSelectorPadre =
    !!form.contenedorId && configsPadreDelContenedor.length === 1;

  const contenedorSeleccionadoActual =
    contenedoresVisibles.find((item) => item.iud === form.contenedorId)
    || Array.from(contenedoresPorTenant.values()).flat().find((item) => item.iud === form.contenedorId)
    || null;

  // Ajuste durante el render (antes un efecto que corría en cada render): cada rama deja de cumplirse tras aplicarse.
  const normalizarPadre = (): void => {
    if (!form.contenedorId) {
      if (form.parentTenantDbConfigId) {
        setForm((prev) => ({ ...prev, parentTenantDbConfigId: '', backupReplicaDbName: '' }));
      }
      return;
    }

    if (configsPadreDelContenedor.length === 1) {
      const unicoPadre = configsPadreDelContenedor[0].iud;
      if (form.parentTenantDbConfigId !== unicoPadre) {
        setForm((prev) => ({ ...prev, parentTenantDbConfigId: unicoPadre }));
      }
      return;
    }

    const padreSigueSiendoValido = configsPadreDelContenedor.some((cfg) => cfg.iud === form.parentTenantDbConfigId);
    if (form.parentTenantDbConfigId && !padreSigueSiendoValido) {
      setForm((prev) => ({ ...prev, parentTenantDbConfigId: '', backupReplicaDbName: '' }));
    }
  };
  normalizarPadre();

  useEffect(() => {
    if (!form.corporativoId || tenantsDisponibles.length === 0) return;

    const tenantSeleccionado = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, form.corporativoId);
    if (!tenantSeleccionado?.iud) return;

    void cargarContenedoresTenant(tenantSeleccionado.iud, tenantSeleccionado.corporativo?.iud);
  }, [form.corporativoId, tenantsDisponibles, cargarContenedoresTenant]);

  // Autoselección del contenedor durante el render; se detiene en cuanto el formulario queda coherente.
  const autoseleccionarContenedor = (): void => {
    if (!form.corporativoId) return;

    const tenantSeleccionado = resolveTenantDisponibleByCorporativoId(tenantsDisponibles, form.corporativoId);
    if (!tenantSeleccionado?.iud) return;

    const contenedores = contenedoresPorTenant.get(tenantSeleccionado.iud) ?? [];

    // Con vista global, un contenedor de la lista que se está mostrando es una elección válida: no se reemplaza.
    if (esSuperAdmin && contenedoresVisibles.some((contenedor) => contenedor.iud === form.contenedorId)) return;

    if (contenedores.length === 1 && form.contenedorId !== contenedores[0].iud) {
      handleSeleccionarContenedor(contenedores[0]);
      return;
    }

    if (contenedores.length > 1 && form.contenedorId) {
      const existeSeleccionado = contenedores.some((contenedor) => contenedor.iud === form.contenedorId);
      if (!existeSeleccionado) {
        setForm((prev) => ({ ...prev, contenedorId: '', urlBase: '' }));
      }
    }
  };
  autoseleccionarContenedor();

  return {
    saving,
    dlgConexion,
    setDlgConexion,
    form,
    setForm,
    showUri,
    setShowUri,
    dialogoConexionModo,
    setDialogoConexionModo,
    setConfigEditando,
    dbOptions,
    setDbOptions,
    dbLoading,
    setDbLoading,
    dbModoNueva,
    setDbModoNueva,
    handleGuardarConexion,
    abrirDlgNuevaConexion,
    abrirDlgEditarConexion,
    handleSeleccionarEmpresa,
    handleSeleccionarContenedor,
    configsPadreDelContenedor,
    debeOcultarSelectorPadre,
    contenedorSeleccionadoActual,
  };
}
