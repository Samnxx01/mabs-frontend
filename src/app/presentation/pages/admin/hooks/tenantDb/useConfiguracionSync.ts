import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDbConfig, type SyncPreview } from '@/app/services/tenantDbService';
import { resolveConfigRefId } from '../tenantDbManagerTipos';
import { resolverConfigId, parseSyncFiltro } from './tenantDbCalculos';
import { useAjustarAlCambiar } from '../useAjustarAlCambiar';

type Opciones = {
  configs: TenantDbConfig[];
  cargarConfigs: () => Promise<void>;
  setSyncPreview: (preview: SyncPreview | null) => void;
};

/** Diálogo que configura qué colecciones se traen de la conexión padre a un tenant. */
export function useConfiguracionSync({ configs, cargarConfigs, setSyncPreview }: Opciones) {
  // ── Tenant seleccionado para sync ──
  const [tenantSeleccionado, setTenantSeleccionado] = useState<TenantDbConfig | null>(null);

  // ── Dialog sync ──
  const [dlgSync, setDlgSync] = useState(false);

  const [syncForm, setSyncForm] = useState({
    sourceConfigId: '',
    coleccion: '',
    colecciones: [] as string[],
    autoSync: true,
    modo: 'full' as 'full' | 'incremental',
    filtroTexto: '',
  });

  const [syncSaving, setSyncSaving] = useState(false);

  const [syncCollections, setSyncCollections] = useState<string[]>([]);

  const [syncCollectionsLoading, setSyncCollectionsLoading] = useState(false);

  const [syncCollectionBusqueda, setSyncCollectionBusqueda] = useState('');

  // Turno de la consulta de colecciones: solo la última puede escribir la lista.
  const consultaRef = useRef(0);
  // Cambia cuando el diálogo se cierra o cambia de destino, origen o modo.
  const sesionRef = useRef(0);
  // Conexiones destino con una configuración en curso.
  const configurandoRef = useRef(new Set<string>());

  const syncAutoSourceCandidates = useMemo(() => tenantSeleccionado
    ? (() => {
        const currentId = resolverConfigId(tenantSeleccionado);
        const ids = new Set<string>();
        const parentId = resolveConfigRefId(tenantSeleccionado.parentTenantDbConfig);
        const rootId = resolveConfigRefId(tenantSeleccionado.rootTenantDbConfig);
        if (parentId && parentId !== currentId) ids.add(parentId);
        if (rootId && rootId !== currentId) ids.add(rootId);

        return Array.from(ids)
          .map((id) => configs.find((cfg) => resolverConfigId(cfg) === id))
          .filter((cfg): cfg is TenantDbConfig => Boolean(cfg));
      })()
    : [], [tenantSeleccionado, configs]);

  const syncSourceCandidates = useMemo(() => tenantSeleccionado
    ? configs.filter(
        (cfg) => cfg.estado && resolverConfigId(cfg) !== resolverConfigId(tenantSeleccionado),
      )
    : [], [tenantSeleccionado, configs]);

  // Colecciones que YA están guardadas en el sync de este tenant (para diferenciar "lo existente" de "lo nuevo").
  const coleccionesYaSincronizadas = new Set(
    (tenantSeleccionado?.coleccionesSync ?? [])
      .filter((c) => c.estado)
      .map((c) => c.coleccion)
  );

  const coleccionesNuevasDetectadas = syncCollections.filter((c) => !coleccionesYaSincronizadas.has(c));

  const syncCollectionsFiltradas = syncCollectionBusqueda.trim()
    ? syncCollections.filter((c) => c.toLowerCase().includes(syncCollectionBusqueda.trim().toLowerCase()))
    : syncCollections;

  const abrirDlgSync = (config: TenantDbConfig) => {
    const currentId = resolverConfigId(config);
    const sourcePreferido =
      resolveConfigRefId(config.parentTenantDbConfig)
      || resolveConfigRefId(config.rootTenantDbConfig)
      || '';
    const sourceInicial = configs.some(
      (cfg) => resolverConfigId(cfg) === sourcePreferido && cfg.estado && sourcePreferido !== currentId
    ) ? sourcePreferido : '';
    setTenantSeleccionado(config);
    setSyncCollections([]);
    setSyncCollectionBusqueda('');
    setSyncPreview(null);
    setSyncForm({
      sourceConfigId: String(sourceInicial || ''),
      coleccion: '',
      colecciones: [],
      autoSync: true,
      modo: 'full',
      filtroTexto: '',
    });
    setDlgSync(true);
  };

  /** Lee las colecciones del origen; quien la invoque decide si marca la carga antes. */
  const leerColeccionesSync = useCallback((targetConfigId: string, sourceConfigId: string): Promise<void> => {
    if (!targetConfigId || !sourceConfigId) return Promise.resolve();
    const turno = ++consultaRef.current;
    return tenantDbService.listarColeccionesSyncDisponibles(targetConfigId, sourceConfigId)
      .then((res) => {
        if (turno === consultaRef.current) setSyncCollections(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err: unknown) => {
        if (turno !== consultaRef.current) return;
        setSyncCollections([]);
        toast.error((err as Error)?.message ?? 'No se pudieron cargar las colecciones del padre');
      })
      .finally(() => { if (turno === consultaRef.current) setSyncCollectionsLoading(false); });
  }, []);

  /** Recarga marcando la carga (acciones); sin origen o destino vacía la lista. */
  const cargarColeccionesSync = useCallback((targetConfigId: string, sourceConfigId: string): Promise<void> => {
    if (!targetConfigId || !sourceConfigId) setSyncCollections([]);
    else setSyncCollectionsLoading(true);
    return leerColeccionesSync(targetConfigId, sourceConfigId);
  }, [leerColeccionesSync]);

  const handleGuardarSync = async () => {
    if (!tenantSeleccionado || !syncForm.sourceConfigId || !syncForm.coleccion) {
      toast.warning('Nombre de colección obligatorio');
      return;
    }
    setSyncSaving(true);
    const id = resolverConfigId(tenantSeleccionado);
    try {
      const filtro = parseSyncFiltro(syncForm.filtroTexto);
      const res = await tenantDbService.configurarSync(id, {
        sourceConfigId: syncForm.sourceConfigId,
        coleccion: syncForm.coleccion,
        autoSync: syncForm.autoSync,
        modo: syncForm.modo,
        filtro,
      });
      toast.success(res.msg ?? 'Sync configurado');
      setDlgSync(false);
      void cargarConfigs();
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error configurando sync');
    } finally {
      setSyncSaving(false);
    }
  };

  const guardarSyncConfig = async () => {
    if (!tenantSeleccionado || !syncForm.sourceConfigId) {
      toast.warning('Selecciona la conexion padre');
      return;
    }

    const targetConfigId = resolverConfigId(tenantSeleccionado);
    let coleccionesObjetivo = [...syncForm.colecciones];
    let omitidasPorExistentes = 0;

    // Fase de resolución (rápida, una sola petición): sí se espera con el modal abierto,
    // para poder avisar si no hay nada que configurar antes de cerrarlo.
    setSyncSaving(true);
    const sesion = sesionRef.current;
    try {
      if (syncForm.modo === 'full') {
        let disponibles = syncCollections;
        if (!disponibles.length) {
          const res = await tenantDbService.listarColeccionesSyncDisponibles(targetConfigId, syncForm.sourceConfigId);
          disponibles = Array.isArray(res.data) ? res.data : [];
          // Cancelar o cambiar el diálogo durante la espera detiene todo antes de escribir nada.
          if (sesion !== sesionRef.current) {
            toast.info('No se configuró la sincronización: el diálogo se cerró o cambió');
            return;
          }
          setSyncCollections(disponibles);
        }
        // Full = "traer lo nuevo del padre": valida contra lo ya guardado y NO reprocesa
        // lo existente (evita reiniciar watchers y resetear el preview de 200+ colecciones).
        const yaSincronizadas = new Set(
          (tenantSeleccionado.coleccionesSync ?? []).filter((c) => c.estado).map((c) => c.coleccion)
        );
        coleccionesObjetivo = disponibles.filter((c) => !yaSincronizadas.has(c));
        omitidasPorExistentes = disponibles.length - coleccionesObjetivo.length;
      }

      coleccionesObjetivo = Array.from(new Set(coleccionesObjetivo.filter(Boolean)));
      if (!coleccionesObjetivo.length) {
        toast.warning(
          syncForm.modo === 'full'
            ? (omitidasPorExistentes > 0
              ? `No hay colecciones nuevas en la BD padre; ya tienes las ${omitidasPorExistentes} sincronizadas.`
              : 'No se encontraron colecciones en la BD padre')
            : 'Selecciona una o varias colecciones'
        );
        return;
      }
    } catch (err: unknown) {
      toast.error((err as Error)?.message ?? 'Error resolviendo colecciones a sincronizar');
      return;
    } finally {
      setSyncSaving(false);
    }

    // A partir de aquí puede ser lento (una petición por colección, con creación de
    // watcher incluida) — cerramos el modal para no bloquear el formulario y avisamos
    // el avance con un toast en vivo en vez de dejar el botón girando en silencio.
    setDlgSync(false);
    setSyncCollections([]);
    setSyncPreview(null);

    const total = coleccionesObjetivo.length;
    const toastId = toast.loading(`Configurando sincronización: 0/${total} colecciones`);
    let hechas = 0;
    let fallidas = 0;

    for (const coleccion of coleccionesObjetivo) {
      try {
        await tenantDbService.configurarSync(targetConfigId, {
          sourceConfigId: syncForm.sourceConfigId,
          coleccion,
          autoSync: syncForm.autoSync,
          modo: syncForm.modo,
          filtro: null,
        });
        await tenantDbService.ejecutarSync(targetConfigId, {
          sourceConfigId: syncForm.sourceConfigId,
          coleccion,
          modo: syncForm.modo,
          filtro: null,
          selectedIds: null,
        });
        hechas += 1;
      } catch {
        fallidas += 1;
      }
      toast.update(toastId, {
        render: `Configurando sincronización: ${hechas + fallidas}/${total} colecciones${fallidas ? ` (${fallidas} con error)` : ''}`,
      });
    }

    toast.update(toastId, {
      render: fallidas > 0
        ? `Listo con errores: ${hechas}/${total} colecciones configuradas, ${fallidas} fallaron`
        : `Se configuraron y sincronizaron ${hechas} colecciones${omitidasPorExistentes > 0 ? ` (${omitidasPorExistentes} ya estaban sincronizadas)` : ''}`,
      type: fallidas > 0 ? 'warning' : 'success',
      isLoading: false,
      autoClose: 6000,
    });
    void cargarConfigs();
  };

  /** Configura y ejecuta el sync; no admite una segunda corrida sobre la misma conexión mientras dura la primera. */
  const handleGuardarSyncConfig = async () => {
    const destino = tenantSeleccionado ? resolverConfigId(tenantSeleccionado) : '';
    if (configurandoRef.current.has(destino)) {
      toast.warning('Ya hay una configuración de sincronización en curso para esta conexión');
      return;
    }
    if (destino) configurandoRef.current.add(destino);
    try {
      await guardarSyncConfig();
    } finally {
      configurandoRef.current.delete(destino);
    }
  };

  useEffect(() => {
    if (!dlgSync) return undefined;
    // El contador no es un nodo del DOM: se invalida al limpiar el efecto.
    const sesion = sesionRef;
    return () => { sesion.current += 1; };
  }, [dlgSync, tenantSeleccionado, syncForm.sourceConfigId, syncForm.modo]);

  // Al cambiar el origen del diálogo: vacía la lista anterior y marca la carga durante el render.
  useAjustarAlCambiar([dlgSync, tenantSeleccionado, syncForm.sourceConfigId], () => {
    if (!dlgSync || !tenantSeleccionado) return;
    setSyncCollections([]);
    setSyncCollectionsLoading(Boolean(resolverConfigId(tenantSeleccionado) && syncForm.sourceConfigId));
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!dlgSync || !tenantSeleccionado) return undefined;
    void leerColeccionesSync(resolverConfigId(tenantSeleccionado), syncForm.sourceConfigId);
    const consulta = consultaRef;
    return () => { consulta.current += 1; };
  }, [dlgSync, tenantSeleccionado, syncForm.sourceConfigId, leerColeccionesSync]);

  // Origen único: se autoselecciona durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([dlgSync, tenantSeleccionado, syncForm.sourceConfigId, syncAutoSourceCandidates], () => {
    if (!dlgSync || !tenantSeleccionado) return;
    if (syncForm.sourceConfigId) return;
    if (syncAutoSourceCandidates.length !== 1) return;

    const unicoOrigen = resolverConfigId(syncAutoSourceCandidates[0]);
    setSyncForm((prev) => ({ ...prev, sourceConfigId: unicoOrigen }));
  }, { incluirMontaje: true });

  // Un origen que dejó de ser válido se descarta durante el render (setSyncPreview es un setter estable).
  useAjustarAlCambiar([dlgSync, tenantSeleccionado, syncForm.sourceConfigId, syncSourceCandidates], () => {
    if (!dlgSync || !tenantSeleccionado) return;
    if (!syncForm.sourceConfigId) return;

    const sourceValido = syncSourceCandidates.some(
      (cfg) => resolverConfigId(cfg) === syncForm.sourceConfigId
    );

    if (!sourceValido) {
      setSyncForm((prev) => ({ ...prev, sourceConfigId: '', coleccion: '', colecciones: [] }));
      setSyncCollections([]);
      setSyncPreview(null);
    }
  }, { incluirMontaje: true });

  return {
    tenantSeleccionado,
    dlgSync,
    setDlgSync,
    syncForm,
    setSyncForm,
    syncSaving,
    syncCollections,
    syncCollectionsLoading,
    syncCollectionBusqueda,
    setSyncCollectionBusqueda,
    syncAutoSourceCandidates,
    syncSourceCandidates,
    coleccionesYaSincronizadas,
    coleccionesNuevasDetectadas,
    syncCollectionsFiltradas,
    abrirDlgSync,
    cargarColeccionesSync,
    handleGuardarSync,
    handleGuardarSyncConfig,
  };
}
