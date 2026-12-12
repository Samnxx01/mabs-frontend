import { type Publicidad, type PublicidadForm, type DiapositivaForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { type RouteCatalogItem } from '@/app/services/routeService';
import { getPublicidadImageUrls, getDiapositivaImageUrl } from '@/app/services/contenidoDestacadoService';
import { TOKENS_PALETA_SEMANTICA } from '@/app/utils/paletaSemanticaTokens';

/** Tipos, constantes y utilidades de PublicidadPanel, separados del componente y de su hook. */
export const etiquetaDeToken = (token: string): string =>
  TOKENS_PALETA_SEMANTICA.find((item) => item.token === token)?.label || token;

export const stripHtml = (value?: string): string => String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

export const LIST_URL = `${API_BASE_URL}/configuration/listar/todas/publicidad`;

export const SAVE_URL = `${API_BASE_URL}/configuration/guardar/publicidad/modal`;

export const UPDATE_URL = (id: string) => `${API_BASE_URL}/configuration/actualizar/contenido/publicitario/${id}`;

export const DELETE_URL = (id: string) => `${API_BASE_URL}/configuration/eliminar/contenido/${id}`;

export const NONE_VALUE = '__none__';

export const NUEVA_ETIQUETA_VALUE = '__nueva_etiqueta__';

export const MEDIDAS_BANNER_CARRUSEL = 'Recomendado: 2432 × 1040 px (ancho × alto). Tamaño base: 1216 × 520 px, proporción 152:65. Formatos: JPG, PNG o WebP. Usa esta proporción para llenar el carrusel sin recortes; otras proporciones pueden recortarse al ampliar o dejar franjas al centrar.';
/** Código del tipo; el catálogo es parametrizable, no una lista fija. */

export const emptyDiapositiva: DiapositivaForm = {
  tittle: '',
  subtittle: '',
  body: '',
  price: '',
  buttonText: '',
  buttonLink: '',
  imgId: '',
  imgUrl: '',
  archivo: null,
};

export const emptyForm: PublicidadForm = {
  tittle: '',
  subtittle: '',
  body: '',
  etiqueta: '',
  presentacion: 'SECCION',
  ajusteImagen: 'COVER',
  patrocinadorCorporativoId: '',
  patrocinadorReferidos: '',
  bannerResponsive: null,
  imagenModo: 'LATERAL',
  buttonAction: 'AUTO',
  prioridad: '0',
  seccionRutaId: '',
  seccionPath: '',
  puntosClave: '',
  price: '',
  buttonText: '',
  buttonLink: '',
  estado: true,
  scopeTipo: 'TENANT_RUTA',
  tenantSuperAdminId: '',
  tenantGlobalId: '',
  tenantCorporativoId: '',
  routeIds: [],
  routePaths: [],
  imgs: [],
  diapositivas: [],
};

export const getPublicidadId = (pub: Publicidad): string => pub.iud || pub.id || pub._id || '';
/** Id de una referencia populada o cruda (iud público u ObjectId legacy). */

export const refIdDe = (ref: unknown): string => {
  const referencia = typeof ref === 'object' && ref !== null ? (ref as { iud?: unknown; _id?: unknown; id?: unknown }) : null;
  return String((referencia ? (referencia.iud || referencia._id || referencia.id) : ref) || '');
};
/**
 * Diapositivas del registro para editarlas. Si es un carrusel que aún no las
 * tiene, se siembra la primera con el contenido principal: así lo que hoy se ve
 * como una diapositiva queda explícito y solo hay que agregar las siguientes.
 */

export const diapositivasDeRegistro = (pub: Publicidad): DiapositivaForm[] => {
  const existentes = (pub.diapositivas || [])
    .slice()
    .sort((a, b) => Number(a.orden ?? 0) - Number(b.orden ?? 0))
    .map((diapo) => ({
      tittle: diapo.tittle || '',
      subtittle: diapo.subtittle || '',
      body: diapo.body || '',
      price: diapo.price || '',
      buttonText: diapo.buttonText || '',
      buttonLink: diapo.buttonLink || '',
      imgId: refIdDe(diapo.img),
      imgUrl: getDiapositivaImageUrl(diapo),
      archivo: null,
    }));
  if (existentes.length || pub.presentacion !== 'CARRUSEL') return existentes;
  return [{
    tittle: pub.tittle || '',
    subtittle: pub.subtittle || '',
    body: pub.body || '',
    price: pub.price || '',
    buttonText: pub.buttonText || '',
    buttonLink: pub.buttonLink || '',
    imgId: refIdDe(pub.img),
    imgUrl: getPublicidadImageUrls(pub)[0] || '',
    archivo: null,
  }];
};

export const normalizeRoutePath = (path: string): string => {
  const raw = String(path || '').trim();
  if (!raw) return '/';
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withSlash.replace(/\/{2,}/g, '/').replace(/\/+$/, '') || '/';
};

export const mapPublicRouteCatalog = (rows: Array<Record<string, unknown>>): RouteCatalogItem[] => rows
  .map((route) => {
    const iud = String(route?.iud || route?._id || '').trim();
    if (!iud) return null;
    return {
      iud,
      path: normalizeRoutePath(String(route?.path || '')),
      layout: String(route?.layout || 'PublicLayout').replace('/', '').trim(),
      component: String(route?.component || '').replace(/\.(jsx|tsx|js|ts)$/i, ''),
      name: String(route?.name || route?.tiquetaNavb || route?.path || 'Ruta publica'),
      icon: route?.icon ?? null,
      tipoNodo: route?.tipoNodo ?? null,
      tipoNodoId: route?.tipoNodoId ?? null,
      accessType: Array.isArray(route?.accessType) ? route.accessType : (route?.accessType ? [route.accessType] : []),
      mostrarEnNavbarPublico: route?.mostrarEnNavbarPublico === true,
      mostrarEnSidebar: route?.mostrarEnSidebar === true,
      mostrarEnMenuUsuario: route?.mostrarEnMenuUsuario === true,
      tiquetaNavb: String(route?.tiquetaNavb || '').trim() || null,
      menuUsuarioLabel: String(route?.menuUsuarioLabel || '').trim() || null,
      menuUsuarioOrder: Number(route?.menuUsuarioOrder ?? 0),
    } as RouteCatalogItem;
  })
  .filter((route): route is RouteCatalogItem => route !== null);

export const getRouteTipoCodigo = (route: RouteCatalogItem): string => {
  const tipoRef = route.tipoNodoId;
  const fromRef = typeof tipoRef === 'object' && tipoRef !== null
    ? String(tipoRef.codigo || '').trim()
    : '';
  return (fromRef || String(route.tipoNodo || '').trim()).toUpperCase();
};

export const esFormularioOSubformulario = (route: RouteCatalogItem): boolean => {
  const codigo = getRouteTipoCodigo(route);
  return codigo === 'FORMULARIO' || codigo === 'SUBFORMULARIO' || /^SUB[\s_-]*FORMULARIO$/i.test(codigo);
};

export const normalizeSearch = (value: string): string =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const routeMatchesSearch = (route: RouteCatalogItem, search: string): boolean => {
  const query = normalizeSearch(search);
  if (!query) return true;
  return normalizeSearch(`${route.name} ${route.path} ${route.component || ''}`).includes(query);
};

export const optionMatchesSearch = (label: string, search: string): boolean => {
  const query = normalizeSearch(search);
  return !query || normalizeSearch(label).includes(query);
};

export const parsePuntosClave = (pub: PublicidadForm | Publicidad): string[] => {
  const raw = (pub as PublicidadForm).puntosClave;
  if (typeof raw === 'string') {
    return raw.split('\n').map((punto) => punto.trim()).filter(Boolean);
  }
  return ((pub as Publicidad).puntosClave || []).map((punto) => String(punto || '').trim()).filter(Boolean);
};

export const appendPublicidadFields = (formData: FormData, pub: PublicidadForm | Publicidad, estado?: boolean): void => {
  formData.append('tittle', pub.tittle || '');
  formData.append('subtittle', pub.subtittle || '');
  formData.append('body', pub.body || '');
  formData.append('etiqueta', pub.etiqueta || '');
  formData.append('presentacion', pub.presentacion || 'SECCION');
  formData.append('ajusteImagen', pub.ajusteImagen || 'COVER');
  const formSeccion = pub as PublicidadForm;
  const currentSeccionRuta = (pub as Publicidad).seccionRuta;
  const seccionRutaId = formSeccion.seccionRutaId !== undefined
    ? formSeccion.seccionRutaId
    : String((typeof currentSeccionRuta === 'object' && currentSeccionRuta !== null
      ? currentSeccionRuta._id || currentSeccionRuta.iud
      : currentSeccionRuta) || '');
  const seccionPath = formSeccion.seccionPath !== undefined
    ? formSeccion.seccionPath
    : String((pub as Publicidad).seccionPath || '');
  formData.append('seccionRutaId', seccionRutaId);
  formData.append('seccionPath', seccionPath);
  formData.append('puntosClave', JSON.stringify(parsePuntosClave(pub)));
  formData.append('price', pub.price || '');
  formData.append('buttonText', pub.buttonText || '');
  formData.append('buttonLink', pub.buttonLink || '');
  formData.append('patrocinadorCorporativoId', pub.patrocinadorCorporativoId || '');
  formData.append('patrocinadorReferidos', pub.patrocinadorReferidos || '');
  formData.append('bannerResponsive', JSON.stringify(pub.bannerResponsive || null));
  formData.append('imagenModo', pub.imagenModo || 'LATERAL');
  formData.append('buttonAction', pub.buttonAction || 'AUTO');
  formData.append('estado', String(estado ?? pub.estado ?? true));
  const formScope = pub as PublicidadForm;
  const currentScope = (pub as Publicidad).scope;
  const scopeTipo = formScope.scopeTipo || currentScope?.tipo || 'GENERAL';
  const tenantSuperAdminId = formScope.tenantSuperAdminId || '';
  const tenantGlobalId = formScope.tenantGlobalId || String(currentScope?.tenantGlobal?._id || currentScope?.tenantGlobal?.iud || currentScope?.tenantGlobal || '');
  const tenantCorporativoId = formScope.tenantCorporativoId || String(currentScope?.tenantCorporativo?._id || currentScope?.tenantCorporativo?.iud || currentScope?.tenantCorporativo || '');
  const routeIds = formScope.routeIds || (currentScope?.rutasSeguridad || []).map((route) => String(route?._id || route?.iud || route || '')).filter(Boolean);
  const routePaths = formScope.routePaths || currentScope?.rutasPaths || [];
  formData.append('scopeTipo', scopeTipo);
  formData.append('tenantSuperAdminId', tenantSuperAdminId);
  formData.append('tenantGlobalId', tenantGlobalId);
  formData.append('tenantCorporativoId', tenantCorporativoId);
  formData.append('routeIds', JSON.stringify(routeIds));
  formData.append('rutasPaths', JSON.stringify(routePaths));
  // El formulario manda su propio orden; desde el listado se conserva el guardado.
  const prioridadForm = (pub as PublicidadForm).prioridad;
  formData.append(
    'prioridad',
    String(prioridadForm !== undefined ? (Number(prioridadForm) || 0) : ((pub as Publicidad).prioridad ?? 0))
  );
};
