import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { tenantDbService, type TenantDbConfig } from '@/app/services/tenantDbService';
import { resolverConfigId, resolveSourceConfigIdFromCol } from './tenantDbCalculos';

type SyncMasivoItemEstado = 'pendiente' | 'en-proceso' | 'ok' | 'error';

interface SyncMasivoItem {
  coleccion: string;
  sourceConfigId: string;
  modo: 'full' | 'incremental';
  filtro: Record<string, unknown> | null;
  estado: SyncMasivoItemEstado;
  copiados?: number;
  error?: string;
}

/** Sincroniza en secuencia varias colecciones de una conexión, con progreso por fila. */
export function useSincronizacionMasiva({ cargarConfigs }: { cargarConfigs: () => Promise<void> }) {
  const [dlgSyncMasivo, setDlgSyncMasivo] = useState(false);

  const [syncMasivoTarget, setSyncMasivoTarget] = useState<TenantDbConfig | null>(null);

  const [syncMasivoItems, setSyncMasivoItems] = useState<SyncMasivoItem[]>([]);

  const [syncMasivoBusqueda, setSyncMasivoBusqueda] = useState('');

  const [syncMasivoSeleccionadas, setSyncMasivoSeleccionadas] = useState<Set<string>>(new Set());

  // Aviso (en lugar de window.confirm) cuando hay colecciones seleccionadas que el filtro de búsqueda oculta.
  const [avisoSyncOcultas, setAvisoSyncOcultas] = useState<{ ocultas: string[]; visibles: string[]; filtro: string } | null>(null);

  const [syncMasivoRunning, setSyncMasivoRunning] = useState(false);

  const syncMasivoCancelRef = useRef(false);
  // Conexión de la corrida en curso ('' si no hay ninguna).
  const corriendoRef = useRef('');

  const syncMasivoItemsFiltrados = syncMasivoBusqueda.trim()
    ? syncMasivoItems.filter((item) => item.coleccion.toLowerCase().includes(syncMasivoBusqueda.trim().toLowerCase()))
    : syncMasivoItems;

  const abrirDlgSyncMasivo = (config: TenantDbConfig) => {
    // Con una corrida en curso no se reemplazan sus filas ni se anula una cancelación pedida.
    if (corriendoRef.current) {
      if (corriendoRef.current === resolverConfigId(config)) setDlgSyncMasivo(true);
      else toast.warning('Hay una sincronización masiva en curso en otra conexión; espera a que termine o cancélala');
      return;
    }
    // Filtra nombres vacíos y duplicados: hay configs legacy con entradas corruptas en
    // coleccionesSync (ver el bug de coleccionesSync:null ya corregido en backend) que
    // podían dejar más de una entrada con el mismo nombre de colección.
    const vistos = new Set<string>();
    const colsActivas = (config.coleccionesSync ?? []).filter((c) => {
      if (!c.estado) return false;
      const nombre = String(c.coleccion || '').trim();
      if (!nombre || vistos.has(nombre)) return false;
      vistos.add(nombre);
      return true;
    });
    if (!colsActivas.length) {
      toast.warning('No hay colecciones sincronizadas para sincronizar');
      return;
    }
    setSyncMasivoTarget(config);
    setSyncMasivoBusqueda('');
    // Arranca sin nada marcado: el usuario elige explícitamente (check individual
    // o el check del encabezado para "todas") qué colecciones entran en la corrida.
    setSyncMasivoSeleccionadas(new Set());
    setSyncMasivoItems(colsActivas.map((col) => ({
      coleccion: col.coleccion,
      sourceConfigId: resolveSourceConfigIdFromCol(col),
      modo: col.modo,
      filtro: col.filtro,
      estado: 'pendiente',
    })));
    syncMasivoCancelRef.current = false;
    setDlgSyncMasivo(true);
  };

  // Sincroniza cada colección con su propia llamada a /ejecutar (misma ruta que usa
  // el botón individual "Sincronizar datos"), en secuencia, actualizando el estado
  // por fila para que el modal muestre el progreso en vivo. Un fallo en una colección
  // no detiene el resto: cada una es independiente (su propia transacción en el backend).
  // Sigue corriendo aunque el usuario cierre el modal (cerrar no cancela, solo oculta) —
  // el progreso se ve igual via el toast con contador en vivo.
  // `coleccionesElegidas` permite ejecutar solo un subconjunto (p. ej. únicamente las visibles con el filtro).
  // `confirmado` omite el aviso de colecciones ocultas porque el usuario ya decidió en el diálogo.
  const iniciarSyncMasivo = async (opciones: { coleccionesElegidas?: Set<string>; confirmado?: boolean } = {}) => {
    if (!syncMasivoTarget || syncMasivoRunning || corriendoRef.current) return;
    const aEjecutar = opciones.coleccionesElegidas ?? syncMasivoSeleccionadas;
    if (aEjecutar.size === 0) {
      toast.warning('Selecciona al menos una colección para sincronizar');
      return;
    }
    // Si hay un filtro activo, evita sorpresas: avisa cuando la corrida incluye
    // colecciones seleccionadas que quedaron fuera de lo que se ve ahora mismo.
    if (!opciones.confirmado && syncMasivoBusqueda.trim()) {
      const visibles = syncMasivoItemsFiltrados.map((it) => it.coleccion).filter((c) => syncMasivoSeleccionadas.has(c));
      const ocultas = [...syncMasivoSeleccionadas].filter((c) => !visibles.includes(c)).sort();
      if (ocultas.length > 0) {
        setAvisoSyncOcultas({ ocultas, visibles, filtro: syncMasivoBusqueda.trim() });
        return;
      }
    }
    setAvisoSyncOcultas(null);
    const id = resolverConfigId(syncMasivoTarget);
    const total = aEjecutar.size;
    syncMasivoCancelRef.current = false;
    corriendoRef.current = id;
    setSyncMasivoRunning(true);

    const toastId = toast.loading(`Sincronizando: 0/${total} colecciones`);
    let hechas = 0;
    let fallidas = 0;

    for (let i = 0; i < syncMasivoItems.length; i += 1) {
      if (syncMasivoCancelRef.current) break;
      const item = syncMasivoItems[i];
      if (!aEjecutar.has(item.coleccion)) continue;
      if (!item.sourceConfigId) {
        setSyncMasivoItems(prev => prev.map((it, idx) => idx === i
          ? { ...it, estado: 'error', error: 'Sin conexión padre/origen resuelta' }
          : it));
        fallidas += 1;
        toast.update(toastId, { render: `Sincronizando: ${hechas + fallidas}/${total} colecciones (${fallidas} con error)` });
        continue;
      }

      setSyncMasivoItems(prev => prev.map((it, idx) => idx === i ? { ...it, estado: 'en-proceso' } : it));
      try {
        const res = await tenantDbService.ejecutarSync(id, {
          sourceConfigId: item.sourceConfigId,
          coleccion: item.coleccion,
          modo: item.modo,
          filtro: item.filtro,
        });
        setSyncMasivoItems(prev => prev.map((it, idx) => idx === i
          ? { ...it, estado: 'ok', copiados: res.data?.copiados ?? 0 }
          : it));
        hechas += 1;
      } catch (err: unknown) {
        setSyncMasivoItems(prev => prev.map((it, idx) => idx === i
          ? { ...it, estado: 'error', error: (err as Error)?.message ?? 'Error ejecutando sync' }
          : it));
        fallidas += 1;
      }
      toast.update(toastId, {
        render: `Sincronizando: ${hechas + fallidas}/${total} colecciones${fallidas ? ` (${fallidas} con error)` : ''}`,
      });
    }

    const cancelado = syncMasivoCancelRef.current;
    toast.update(toastId, {
      render: cancelado
        ? `Cancelado: ${hechas + fallidas}/${total} colecciones procesadas (${fallidas} con error)`
        : fallidas > 0
          ? `Listo con errores: ${hechas}/${total} colecciones, ${fallidas} fallaron`
          : `Sincronización completa: ${hechas}/${total} colecciones`,
      type: cancelado ? 'warning' : fallidas > 0 ? 'warning' : 'success',
      isLoading: false,
      autoClose: 6000,
    });

    corriendoRef.current = '';
    setSyncMasivoRunning(false);
    void cargarConfigs();
  };

  const cancelarSyncMasivo = () => {
    syncMasivoCancelRef.current = true;
  };

  // Si el modal se reabre para la conexión en curso, se muestra su progreso tal cual.
  // Cerrar el modal NO cancela el proceso: solo lo oculta. La sincronización sigue
  // corriendo en segundo plano (el estado vive en el componente, no en el modal) y el
  // usuario puede seguir usando el resto de la pantalla mientras tanto.
  const cerrarDlgSyncMasivo = () => {
    setDlgSyncMasivo(false);
    if (!syncMasivoRunning) {
      setSyncMasivoTarget(null);
      setSyncMasivoItems([]);
    }
  };

  return {
    dlgSyncMasivo,
    syncMasivoTarget,
    syncMasivoItems,
    syncMasivoBusqueda,
    setSyncMasivoBusqueda,
    syncMasivoSeleccionadas,
    setSyncMasivoSeleccionadas,
    avisoSyncOcultas,
    setAvisoSyncOcultas,
    syncMasivoRunning,
    syncMasivoItemsFiltrados,
    abrirDlgSyncMasivo,
    iniciarSyncMasivo,
    cancelarSyncMasivo,
    cerrarDlgSyncMasivo,
  };
}
