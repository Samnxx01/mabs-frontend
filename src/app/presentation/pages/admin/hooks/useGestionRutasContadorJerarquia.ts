import { useState } from 'react';
import { resolveRouteId, hasCounterRouteIndexData } from './gestionRutasResolvers';
import { toast } from 'react-toastify';
import { migrarTipoNodoRutas, getJerarquiaOpcionesFromCounter, sincronizarJerarquiaCounter, type SincronizarJerarquiaCounterResult, type MigracionTipoNodoResult, type Route } from '@/app/services/routesService';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import { CounterRouteIndex, EMPTY_COUNTER_ROUTE_INDEX } from './gestionRutasTipos';

/** Dependencias que el hook principal de Gestión de Rutas le entrega al contador de jerarquía. */
interface ContadorJerarquiaDeps {
  /** Suite elegida en el formulario de ruta. */
  selectedSuiteIdForForm: string;
  /** Suite elegida en el formulario de subformulario. */
  selectedSuiteIdForSubForm: string;
  /** Módulo elegido en el formulario de subformulario. */
  selectedModuloIdForSubForm: string;
  /** Resuelve el tipo de nodo de una ruta (se evalúa al invocarse, no al montar). */
  resolveTypeIdForRoute: (route: Route) => string;
  /** Recarga las rutas de la pantalla (se evalúa al invocarse, no al montar). */
  loadRoutes: () => Promise<void>;
}

/**
 * Índice y opciones de la jerarquía materializada en countertiponodorutas (suites, módulos, formularios),
 * sincronización del contador y migración de tipos de nodo de Gestión de Rutas.
 */
export function useGestionRutasContadorJerarquia({
  selectedSuiteIdForForm,
  selectedSuiteIdForSubForm,
  selectedModuloIdForSubForm,
  resolveTypeIdForRoute,
  loadRoutes,
}: ContadorJerarquiaDeps) {
  const [counterJerarquiaSuites, setCounterJerarquiaSuites] = useState<Route[]>([]);
  const [counterJerarquiaModulos, setCounterJerarquiaModulos] = useState<Route[]>([]);
  const [counterJerarquiaFormularios, setCounterJerarquiaFormularios] = useState<Route[]>([]);
  const [counterRouteIndex, setCounterRouteIndex] = useState<CounterRouteIndex>(EMPTY_COUNTER_ROUTE_INDEX);
  const [syncingCounterJerarquia, setSyncingCounterJerarquia] = useState<boolean>(false);
  const [migratingNodeTypes, setMigratingNodeTypes] = useState<boolean>(false);
  const [migracionResult, setMigracionResult] = useState<MigracionTipoNodoResult | null>(null);

  const loadCounterRouteIndex = async (): Promise<CounterRouteIndex> => {
    const parentByRouteId: Record<string, string | null> = {};
    const nivelOrderByRouteId: Record<string, number> = {};
    const tipoNodoIdByRouteId: Record<string, string> = {};

    const ingestCounterRoute = (route: Route, fallbackNivel: number): void => {
      const id = resolveRouteId(route);
      if (!id) return;
      const raw = route as Route & { padreRutaSeguridadId?: string | null; nivelOrder?: number };
      parentByRouteId[id] = raw.padreRutaSeguridadId
        ? String(raw.padreRutaSeguridadId)
        : null;
      nivelOrderByRouteId[id] = Number(raw.nivelOrder ?? fallbackNivel);
      const tipoId = normalizeMongoId(raw.tipoNodoId) || resolveTypeIdForRoute(route);
      if (tipoId) tipoNodoIdByRouteId[id] = tipoId;
    };

    try {
      const suitesRes = await getJerarquiaOpcionesFromCounter({ nivelOrder: 1 });
      const suites = Array.isArray(suitesRes?.data) ? suitesRes.data : [];
      suites.forEach((suite) => ingestCounterRoute(suite, 1));

      const modulosRes = await getJerarquiaOpcionesFromCounter({ nivelOrder: 2 });
      const modulos: Route[] = [];
      (Array.isArray(modulosRes?.data) ? modulosRes.data : []).forEach((modulo) => {
        ingestCounterRoute(modulo, 2);
        modulos.push(modulo);
      });

      const formsRes = await getJerarquiaOpcionesFromCounter({ nivelOrder: 3 });
      const formularios: Route[] = [];
      (Array.isArray(formsRes?.data) ? formsRes.data : []).forEach((form) => {
        ingestCounterRoute(form, 3);
        formularios.push(form);
      });

      const subFormsRes = await getJerarquiaOpcionesFromCounter({ nivelOrder: 4 });
      (Array.isArray(subFormsRes?.data) ? subFormsRes.data : []).forEach((subForm) =>
        ingestCounterRoute(subForm, 4)
      );

      const nextIndex = { parentByRouteId, nivelOrderByRouteId, tipoNodoIdByRouteId };
      setCounterRouteIndex(nextIndex);
      return nextIndex;
    } catch {
      setCounterRouteIndex(EMPTY_COUNTER_ROUTE_INDEX);
      return EMPTY_COUNTER_ROUTE_INDEX;
    }
  };

  const refreshCounterJerarquiaOptions = async (): Promise<void> => {
    try {
      const suitesRes = await getJerarquiaOpcionesFromCounter({ nivelOrder: 1 });
      if (suitesRes.success && Array.isArray(suitesRes.data)) {
        setCounterJerarquiaSuites(suitesRes.data);
      }
      if (String(selectedSuiteIdForForm || '').trim()) {
        const modulosRes = await getJerarquiaOpcionesFromCounter({
          nivelOrder: 2,
          padreRutaSeguridadId: selectedSuiteIdForForm,
        });
        if (modulosRes.success && Array.isArray(modulosRes.data)) {
          setCounterJerarquiaModulos(modulosRes.data);
        }
      }
      if (String(selectedSuiteIdForSubForm || '').trim()) {
        const modulosSubRes = await getJerarquiaOpcionesFromCounter({
          nivelOrder: 2,
          padreRutaSeguridadId: selectedSuiteIdForSubForm,
        });
        if (modulosSubRes.success && Array.isArray(modulosSubRes.data)) {
          setCounterJerarquiaModulos(modulosSubRes.data);
        }
        if (String(selectedModuloIdForSubForm || '').trim()) {
          const formsRes = await getJerarquiaOpcionesFromCounter({
            nivelOrder: 3,
            padreRutaSeguridadId: selectedModuloIdForSubForm,
            suiteRutaSeguridadId: selectedSuiteIdForSubForm,
          });
          if (formsRes.success && Array.isArray(formsRes.data)) {
            setCounterJerarquiaFormularios(formsRes.data);
          }
        }
      }
    } catch {
      /* opciones counter opcionales tras sync/refresh */
    }
  };

  const handleSincronizarCounterJerarquia = async (): Promise<void> => {
    setSyncingCounterJerarquia(true);
    try {
      const currentIndex = await loadCounterRouteIndex();
      if (hasCounterRouteIndexData(currentIndex)) {
        await loadRoutes();
        await refreshCounterJerarquiaOptions();
        toast.info('La jerarquía ya existe. Se refrescó la data creada.');
        return;
      }

      const counterRes = await sincronizarJerarquiaCounter();
      const data = counterRes?.data as SincronizarJerarquiaCounterResult | undefined;
      if (!counterRes?.success) {
        toast.error(counterRes?.message || 'No se pudo sincronizar countertiponodorutas');
        return;
      }
      const creadas = Number(data?.creadas ?? 0);
      const actualizadas = Number(data?.actualizadas ?? 0);
      const sinCambios = Number(data?.sinCambios ?? data?.omitidas ?? 0);
      const errores = Number(data?.errores ?? 0);
      const relacionesActivas = Number(data?.relacionesActivas ?? 0);
      toast.success(
        `Counter sincronizado: ${relacionesActivas} relaciones activas (${creadas} creadas, ${actualizadas} actualizadas, ${sinCambios} sin cambios${errores ? `, ${errores} con error` : ''}).`
      );
      await loadRoutes();
      await refreshCounterJerarquiaOptions();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error al sincronizar counter';
      toast.error(message);
    } finally {
      setSyncingCounterJerarquia(false);
    }
  };

  const handleMigrarTipoNodoRutas = async (): Promise<void> => {
    setMigratingNodeTypes(true);
    try {
      const res = await migrarTipoNodoRutas();
      const counterRes = await sincronizarJerarquiaCounter();
      setMigracionResult({
        ...res,
        counterJerarquia: counterRes?.data,
      } as MigracionTipoNodoResult & { counterJerarquia?: unknown });
      if (counterRes?.success) {
        toast.success('Tipos de nodo y relaciones counter sincronizados (sin borrar rutas).');
      }
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Error al ejecutar migración');
    } finally {
      setMigratingNodeTypes(false);
    }
  };

  return {
    counterJerarquiaSuites,
    setCounterJerarquiaSuites,
    counterJerarquiaModulos,
    setCounterJerarquiaModulos,
    counterJerarquiaFormularios,
    setCounterJerarquiaFormularios,
    counterRouteIndex,
    syncingCounterJerarquia,
    migratingNodeTypes,
    migracionResult,
    setMigracionResult,
    loadCounterRouteIndex,
    handleSincronizarCounterJerarquia,
    handleMigrarTipoNodoRutas,
  };
}
