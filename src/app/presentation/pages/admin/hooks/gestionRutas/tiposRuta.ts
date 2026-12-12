import { resolveRouteId, resolveNodeTypeId } from '../gestionRutasResolvers';
import { type Route, type TipoNodoRuta } from '@/app/services/routesService';
import { type RutaPoblada } from '../gestionRutasTipos';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';
import type { useGestionRutasContadorJerarquia } from '../useGestionRutasContadorJerarquia';

/** Índice de jerarquía construido a partir de los contadores de rutas. */
type CounterRouteIndex = ReturnType<typeof useGestionRutasContadorJerarquia>['counterRouteIndex'];

type Contexto = {
  nodeTypes: TipoNodoRuta[];
  counterRouteIndex: CounterRouteIndex;
  resolveTableParentId: (route: Route) => string | null;
  findRouteByAnyId: (id: string | null | undefined) => Route | undefined;
};

/** Tipo de nodo efectivo de cada ruta (alineado al backend) y los cuatro tipos del catálogo. */
export function crearTiposRuta({ nodeTypes, counterRouteIndex, resolveTableParentId, findRouteByAnyId }: Contexto) {
  const getTypeByCode = (code?: string | null): TipoNodoRuta | undefined =>
    nodeTypes.find((t) => String(t.codigo || '').toUpperCase() === String(code || '').toUpperCase());

  const getTypeById = (id?: string | null): TipoNodoRuta | undefined => {
    const normalized = String(id || '').trim();
    if (!normalized) return undefined;
    return nodeTypes.find((t) => {
      const typeId = resolveNodeTypeId(t);
      return typeId === normalized
        || String((t as { _id?: string })?._id || '').trim() === normalized
        || String(t?.iud || '').trim() === normalized;
    });
  };

  const getTypeByName = (name?: string | null): TipoNodoRuta | undefined =>
    nodeTypes.find((t) => String(t.nombre || '').toUpperCase() === String(name || '').toUpperCase());

  const getTypeOrderByCode = (code?: string | null): number => {
    const found = getTypeByCode(code || '');
    return Number(found?.order ?? 0);
  };

  const suiteType = nodeTypes.find((t) => Number(t.order) === 1)
    || getTypeByName('SUITE')
    || getTypeByCode('SUITE');
  const moduloType = nodeTypes.find((t) => Number(t.order) === 2)
    || getTypeByName('MODULO')
    || getTypeByCode('MODULO');
  const formularioType = nodeTypes.find((t) => Number(t.order) === 3)
    || getTypeByName('FORMULARIO')
    || getTypeByCode('FORMULARIO');
  const subFormularioType = nodeTypes.find((t) => Number(t.order) === 4)
    || getTypeByName('SUBFORMULARIO')
    || getTypeByCode('SUBFORMULARIO');

  const suiteOrder = Number(suiteType?.order ?? 1);

  /** Alineado a resolverTipoNodoPorRutaDoc (backend): recorre padre hasta la raíz. */
  const inferRouteTypeOrderFromDepth = (route: Route): number => {
    const routeId = resolveRouteId(route);
    const nivelCounter = routeId ? counterRouteIndex.nivelOrderByRouteId[routeId] : 0;
    if (nivelCounter > 0) return nivelCounter;

    let depth = 1;
    let current: Route | undefined = route;
    const visited = new Set<string>();
    while (current && depth < 20) {
      const parentId = resolveTableParentId(current);
      if (!parentId || visited.has(parentId)) break;
      visited.add(parentId);
      depth += 1;
      current = findRouteByAnyId(parentId);
    }
    const byDepth = nodeTypes.find((t) => Number(t.order) === depth);
    return Number(byDepth?.order ?? depth);
  };

  /** Profundidad jerárquica: 1=Suite, 2=Modulo, 3=Formulario, 4=SubFormulario. */
  const calcularProfundidadRuta = (route: Route): number => {
    const ancestors = (route as RutaPoblada)?.ancestors;
    if (Array.isArray(ancestors) && ancestors.length > 0) {
      return ancestors.length + 1;
    }
    return inferRouteTypeOrderFromDepth(route);
  };

  /**
   * Tipo efectivo alineado al backend: si tipoNodoId no coincide con la profundidad jerárquica,
   * prevalece el tipo inferido por ancestors/padreId.
   */
  const resolveEffectiveRouteTypeDoc = (route: Route): TipoNodoRuta | undefined => {
    const profundidad = calcularProfundidadRuta(route);
    const typeByDepth = nodeTypes.find((t) => Number(t.order ?? 0) === profundidad);

    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;
    let typeByCatalog: TipoNodoRuta | undefined;

    if (typeof populatedTipo === 'object' && populatedTipo != null) {
      const id = normalizeMongoId(populatedTipo);
      typeByCatalog = id ? getTypeById(id) : undefined;
      if (!typeByCatalog) {
        const codigo = String(populatedTipo.codigo || '').trim();
        if (codigo) typeByCatalog = getTypeByCode(codigo);
      }
    } else {
      const id = normalizeMongoId(route?.tipoNodoId);
      if (id) typeByCatalog = getTypeById(id);
    }

    if (!typeByCatalog) {
      const legacyCodigo = String(route?.tipoNodo || '').trim();
      if (legacyCodigo) typeByCatalog = getTypeByCode(legacyCodigo) || getTypeByName(legacyCodigo);
    }

    if (typeByCatalog && typeByDepth) {
      const orderCatalogo = Number(typeByCatalog.order ?? 0);
      const orderProfundidad = Number(typeByDepth.order ?? 0);
      if (orderCatalogo !== orderProfundidad && profundidad > 1) {
        return typeByDepth;
      }
    }

    return typeByCatalog || typeByDepth;
  };

  const resolveTypeIdForRoute = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective) return resolveNodeTypeId(effective);

    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;
    const routeTypeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (routeTypeId) return routeTypeId;

    const codigoFromPopulate = typeof populatedTipo === 'object'
      ? String(populatedTipo?.codigo || '').trim()
      : '';
    const tipoText = codigoFromPopulate || String(route?.tipoNodo || '').trim();
    if (tipoText) {
      const byCode = getTypeByCode(tipoText);
      if (byCode) return resolveNodeTypeId(byCode);
    }

    const orderFromPopulate = typeof populatedTipo === 'object'
      ? Number(populatedTipo?.order ?? 0)
      : 0;
    if (orderFromPopulate > 0) {
      const byOrder = nodeTypes.find((t) => Number(t.order) === orderFromPopulate);
      if (byOrder) return resolveNodeTypeId(byOrder);
    }

    if (String(route?.component || '').trim()) {
      return resolveNodeTypeId(formularioType || getTypeByCode('FORMULARIO') || subFormularioType);
    }

    return '';
  };

  const resolveTypeOrderForRoute = (route: Route, routeTypeId = ''): number => {
    const typeId = routeTypeId || resolveTypeIdForRoute(route);
    const byId = getTypeById(typeId);
    if (byId) return Number(byId.order ?? 0);
    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo?.order != null) {
      return Number(populatedTipo.order);
    }
    return getTypeOrderByCode(String(route?.tipoNodo || ''));
  };

  const getRouteType = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective?.nombre) return String(effective.nombre);
    if (effective?.codigo) return String(effective.codigo);
    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo?.nombre) return String(populatedTipo.nombre);
    if (typeof populatedTipo === 'object' && populatedTipo?.codigo) return String(populatedTipo.codigo);
    return String(route?.tipoNodo || '-');
  };

  const routeMatchesTypeFilter = (route: Route, filterValue: string): boolean => {
    const normalizedFilter = String(filterValue || '').trim();
    if (!normalizedFilter || normalizedFilter.toUpperCase() === 'ALL') return true;

    const filterTypeDoc = nodeTypes.find((type) => resolveNodeTypeId(type) === normalizedFilter)
      || nodeTypes.find((type) => {
        const label = String(type.nombre || type.codigo || '').trim().toUpperCase();
        return label === normalizedFilter.toUpperCase();
      });

    if (!filterTypeDoc) return false;

    const routeId = resolveRouteId(route);
    const filterTypeId = resolveNodeTypeId(filterTypeDoc);
    const expectedOrder = Number(filterTypeDoc.order ?? 0);

    const counterTipoId = routeId ? counterRouteIndex.tipoNodoIdByRouteId[routeId] : '';
    if (counterTipoId && filterTypeId && counterTipoId === filterTypeId) return true;

    const counterNivel = routeId ? counterRouteIndex.nivelOrderByRouteId[routeId] : 0;
    if (counterNivel > 0 && counterNivel === expectedOrder && counterTipoId && filterTypeId) {
      return counterTipoId === filterTypeId;
    }

    const routeTypeId = resolveTypeIdForRoute(route);
    if (routeTypeId && filterTypeId && routeTypeId === filterTypeId) return true;

    return routeMatchesNodeType(
      route,
      filterTypeDoc,
      String(filterTypeDoc.nombre || filterTypeDoc.codigo || '')
    );
  };

  const resolveRouteNodeTypeCodigo = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective?.codigo) return String(effective.codigo).trim().toUpperCase();

    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;

    if (typeof populatedTipo === 'object' && populatedTipo != null) {
      const codigo = String(populatedTipo.codigo || '').trim().toUpperCase();
      if (codigo) return codigo;
    }

    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc?.codigo) return String(typeDoc.codigo).trim().toUpperCase();
      return '';
    }

    return String(route?.tipoNodo || '').trim().toUpperCase();
  };

  /** Nombre del tipo (SUITE, MODULO, …) alineado al catálogo y profundidad jerárquica. */
  const resolveRouteNodeTypeNombre = (route: Route): string => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective?.nombre) return String(effective.nombre).trim().toUpperCase();
    if (effective?.codigo) return String(effective.codigo).trim().toUpperCase();

    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;
    if (typeof populatedTipo === 'object' && populatedTipo != null) {
      const nombre = String(populatedTipo.nombre || '').trim().toUpperCase();
      if (nombre) return nombre;
    }

    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);
    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc?.nombre) return String(typeDoc.nombre).trim().toUpperCase();
    }

    const legacy = String(route?.tipoNodo || '').trim().toUpperCase();
    if (legacy) {
      const byName = getTypeByName(legacy);
      if (byName?.nombre) return String(byName.nombre).trim().toUpperCase();
      const order = resolveRouteTypeOrderLikeBackend(route);
      const byOrder = nodeTypes.find((t) => Number(t.order ?? 0) === order);
      if (byOrder?.nombre) return String(byOrder.nombre).trim().toUpperCase();
      return legacy;
    }

    const order = resolveRouteTypeOrderLikeBackend(route);
    const byOrder = nodeTypes.find((t) => Number(t.order ?? 0) === order);
    return String(byOrder?.nombre || '').trim().toUpperCase();
  };

  const routeMatchesNodeType = (
    route: Route,
    typeDoc: TipoNodoRuta | undefined,
    fallbackNombre: string
  ): boolean => {
    if (!typeDoc) return false;
    const expectedOrder = Number(typeDoc.order ?? 0);
    const expectedNombre = String(typeDoc.nombre || fallbackNombre).trim().toUpperCase();
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective) {
      const effectiveNombre = String(effective.nombre || effective.codigo || '').trim().toUpperCase();
      return effectiveNombre === expectedNombre && Number(effective.order ?? 0) === expectedOrder;
    }
    const routeNombre = resolveRouteNodeTypeNombre(route);
    const routeOrder = resolveRouteTypeOrderLikeBackend(route);
    return routeNombre === expectedNombre && routeOrder === expectedOrder;
  };

  const isSuiteTypeRoute = (route: Route): boolean =>
    routeMatchesNodeType(route, suiteType, 'SUITE');

  const isFormularioTypeRoute = (route: Route): boolean =>
    routeMatchesNodeType(route, formularioType, 'FORMULARIO');

  const resolveRouteTypeOrderLikeBackend = (route: Route): number => {
    const effective = resolveEffectiveRouteTypeDoc(route);
    if (effective) return Number(effective.order ?? 0);

    const populatedTipo = (route as RutaPoblada)?.tipoNodoId;
    const typeId = normalizeMongoId(populatedTipo) || normalizeMongoId(route?.tipoNodoId);

    if (typeId) {
      const typeDoc = getTypeById(typeId);
      if (typeDoc) return Number(typeDoc.order ?? 0);
      if (typeof populatedTipo === 'object' && populatedTipo != null) {
        if (populatedTipo.order != null) return Number(populatedTipo.order);
        const populatedCodigo = String(populatedTipo.codigo || '').trim().toUpperCase();
        if (populatedCodigo) {
          const orderByPopulatedCode = getTypeOrderByCode(populatedCodigo);
          if (orderByPopulatedCode > 0) return orderByPopulatedCode;
        }
      }
      return inferRouteTypeOrderFromDepth(route);
    }

    const codigo = resolveRouteNodeTypeCodigo(route);
    if (codigo) {
      const orderByCode = getTypeOrderByCode(codigo);
      if (orderByCode > 0) return orderByCode;
    }
    return inferRouteTypeOrderFromDepth(route);
  };

  const isSubFormularioTypeRoute = (route: Route): boolean =>
    routeMatchesNodeType(route, subFormularioType, 'SUBFORMULARIO');

  const isVisibilityConfigurableRoute = (route: Route): boolean =>
    isFormularioTypeRoute(route) || isSubFormularioTypeRoute(route);

  return {
    getTypeById,
    getTypeByCode,
    suiteType,
    moduloType,
    formularioType,
    subFormularioType,
    suiteOrder,
    resolveTypeIdForRoute,
    resolveTypeOrderForRoute,
    getRouteType,
    routeMatchesTypeFilter,
    isSuiteTypeRoute,
    isFormularioTypeRoute,
    isSubFormularioTypeRoute,
    isVisibilityConfigurableRoute,
  };
}
