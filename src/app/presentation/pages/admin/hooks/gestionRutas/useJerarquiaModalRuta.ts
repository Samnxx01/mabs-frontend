import { useEffect, useMemo } from 'react';
import { resolveRouteId } from '../gestionRutasResolvers';
import { getJerarquiaOpcionesFromCounter, type Route } from '@/app/services/routesService';
import type { useGestionRutasContadorJerarquia } from '../useGestionRutasContadorJerarquia';
import type { useEstadoFormularioRuta } from './useEstadoFormularioRuta';
import type { crearTiposRuta } from './tiposRuta';

type Opciones = {
  formulario: ReturnType<typeof useEstadoFormularioRuta>;
  tipos: ReturnType<typeof crearTiposRuta>;
  jerarquiaContadores: Pick<
    ReturnType<typeof useGestionRutasContadorJerarquia>,
    'setCounterJerarquiaSuites' | 'setCounterJerarquiaModulos' | 'counterJerarquiaFormularios' | 'setCounterJerarquiaFormularios'
  >;
  matchesRouteSearch: (route: Route, search: string) => boolean;
};

/** Consulta las opciones de suite, módulo y formulario según el tipo elegido en el modal. */
export function useJerarquiaModalRuta({ formulario, tipos, jerarquiaContadores, matchesRouteSearch }: Opciones) {
  const {
    isModalOpen, editingRoute, creationType, formData, parentSelectSearch,
    selectedSuiteIdForForm, selectedSuiteIdForSubForm, selectedModuloIdForSubForm,
  } = formulario;
  const { getTypeById, getTypeByCode, moduloType, formularioType, subFormularioType } = tipos;
  const {
    setCounterJerarquiaSuites, setCounterJerarquiaModulos, counterJerarquiaFormularios, setCounterJerarquiaFormularios,
  } = jerarquiaContadores;

  const selectedTypeDoc = getTypeById(String(formData.tipoNodoId || creationType || ''))
    || getTypeByCode(String(formData.tipoNodo || ''))
    || (editingRoute ? getTypeByCode(String(editingRoute.tipoNodo || '')) : undefined)
    || (editingRoute && String(editingRoute.component || '').trim() ? formularioType : undefined);
  const selectedTypeOrder = Number(selectedTypeDoc?.order ?? 0);

  const isModuloType = selectedTypeOrder === Number(moduloType?.order ?? 2);
  const isFormularioType = selectedTypeOrder === Number(formularioType?.order ?? 3);
  const isSubFormularioType = selectedTypeOrder === Number(subFormularioType?.order ?? 4);

  const needsCounterHierarchySelects = isModalOpen
    && (isModuloType || isFormularioType || isSubFormularioType);

  const activeSuiteIdForCounterModulos = isFormularioType
    ? selectedSuiteIdForForm
    : isSubFormularioType
      ? selectedSuiteIdForSubForm
      : '';

  useEffect(() => {
    if (!needsCounterHierarchySelects) {
      setCounterJerarquiaSuites([]);
      return;
    }
    void (async () => {
      try {
        const res = await getJerarquiaOpcionesFromCounter({ nivelOrder: 1 });
        if (res.success && Array.isArray(res.data)) {
          setCounterJerarquiaSuites(res.data);
        } else {
          setCounterJerarquiaSuites([]);
        }
      } catch {
        setCounterJerarquiaSuites([]);
      }
    })();
  }, [needsCounterHierarchySelects, setCounterJerarquiaSuites]);

  useEffect(() => {
    if (!isModalOpen || !(isFormularioType || isSubFormularioType) || !String(activeSuiteIdForCounterModulos || '').trim()) {
      setCounterJerarquiaModulos([]);
      return;
    }
    void (async () => {
      try {
        const res = await getJerarquiaOpcionesFromCounter({
          nivelOrder: 2,
          padreRutaSeguridadId: activeSuiteIdForCounterModulos,
        });
        if (res.success && Array.isArray(res.data)) {
          setCounterJerarquiaModulos(res.data);
        } else {
          setCounterJerarquiaModulos([]);
        }
      } catch {
        setCounterJerarquiaModulos([]);
      }
    })();
  }, [isModalOpen, isFormularioType, isSubFormularioType, activeSuiteIdForCounterModulos, setCounterJerarquiaModulos]);

  useEffect(() => {
    if (!isModalOpen || !isSubFormularioType || !String(selectedModuloIdForSubForm || '').trim()) {
      setCounterJerarquiaFormularios([]);
      return;
    }
    void (async () => {
      try {
        const res = await getJerarquiaOpcionesFromCounter({
          nivelOrder: 3,
          padreRutaSeguridadId: selectedModuloIdForSubForm,
          suiteRutaSeguridadId: selectedSuiteIdForSubForm || undefined,
        });
        if (res.success && Array.isArray(res.data)) {
          setCounterJerarquiaFormularios(res.data);
        } else {
          setCounterJerarquiaFormularios([]);
        }
      } catch {
        setCounterJerarquiaFormularios([]);
      }
    })();
  }, [isModalOpen, isSubFormularioType, selectedModuloIdForSubForm, selectedSuiteIdForSubForm, setCounterJerarquiaFormularios]);

  const subFormParentOptions = useMemo(
    () => {
      if (!selectedModuloIdForSubForm) return [];
      const editingId = editingRoute ? resolveRouteId(editingRoute) : '';
      return counterJerarquiaFormularios.filter((route) => {
        if (editingId && resolveRouteId(route) === editingId) return false;
        return true;
      });
    },
    [counterJerarquiaFormularios, selectedModuloIdForSubForm, editingRoute]
  );

  const filteredSubFormParentOptions = useMemo(
    () => subFormParentOptions.filter((route) => matchesRouteSearch(route, parentSelectSearch)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- matchesRouteSearch se recrea en cada render; solo cambia el resultado con la lista y el texto de búsqueda
    [subFormParentOptions, parentSelectSearch]
  );

  return { subFormParentOptions, filteredSubFormParentOptions };
}
