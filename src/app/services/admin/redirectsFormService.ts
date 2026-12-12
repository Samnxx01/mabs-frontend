/**
 * Reglas puras del formulario de redirects gobernados: estado vacío, campos, hidratación desde branding,
 * opciones de path, vinculación con rutasSeguridad y armado del payload de guardado.
 */
import { adminEntityId } from '@/app/utils/adminEntityId';
import type { BrandingConfig } from '@/app/services/brandingWidget';
import type { RouteCatalogItem } from '@/app/services/routeService';
import type { TenantGlobalNode } from '@/app/services/tenantUsuariosService';

export interface RedirectEntryState {
  path: string;
  enabled: boolean;
  rutaSeguridadId?: string | null;
}

export interface RedirectFormState {
  login: RedirectEntryState;
  postLogin: RedirectEntryState;
  logout: RedirectEntryState;
  register: RedirectEntryState;
  forgotPassword: RedirectEntryState;
  publicHome: RedirectEntryState;
  adminLogo: RedirectEntryState;
  accountActivation: RedirectEntryState;
  reglasContablesCompleta: RedirectEntryState;
  afiliadosUnirme: RedirectEntryState;
  tienda: RedirectEntryState;
  allowedPathsJson: string;
}

export type RedirectKey = keyof Omit<RedirectFormState, 'allowedPathsJson'>;

/** Opción del selector de alcance (global o un tenantGlobal). */
export interface ScopeOption {
  value: string;
  label: string;
}

export const GLOBAL_SCOPE_VALUE = '__global__';

// Estado vacío — los paths se cargan exclusivamente desde branding (backend) o se seleccionan del catálogo
export const EMPTY_FORM: RedirectFormState = {
  login: { path: '', enabled: true },
  postLogin: { path: '', enabled: true },
  logout: { path: '', enabled: true },
  register: { path: '', enabled: true },
  forgotPassword: { path: '', enabled: true },
  publicHome: { path: '', enabled: true },
  adminLogo: { path: '', enabled: true },
  accountActivation: { path: '', enabled: true },
  reglasContablesCompleta: { path: '', enabled: true },
  afiliadosUnirme: { path: '', enabled: true },
  tienda: { path: '', enabled: true },
  allowedPathsJson: '[]',
};

export const REDIRECT_FIELDS: Array<{
  key: keyof Omit<RedirectFormState, 'allowedPathsJson'>;
  label: string;
  description: string;
}> = [
  { key: 'login',          label: 'Login',           description: 'Destino base para autenticacion y sesiones expiradas.' },
  { key: 'postLogin',      label: 'Post Login',       description: 'Destino por defecto al entrar al modulo privado.' },
  { key: 'logout',         label: 'Logout',           description: 'Destino al cerrar sesion o perder autenticacion.' },
  { key: 'register',       label: 'Registro',         description: 'Destino usado por pantallas que envian al registro.' },
  { key: 'forgotPassword', label: 'Recuperar clave',  description: 'Destino para flujos de recuperacion de contrasena.' },
  { key: 'adminLogo', label: 'Logo del panel administrativo', description: 'Destino al pulsar el logo de la barra superior del panel administrativo.' },
  { key: 'publicHome',     label: 'Home publica',     description: 'Fallback seguro cuando una ruta privada no aplica.' },
  { key: 'accountActivation', label: 'Activación de cuenta', description: 'Destino del botón Continuar en el resultado de activación de cuenta.' },
  { key: 'reglasContablesCompleta', label: 'Reglas contables (completa)', description: 'Destino del boton «Parametrizacion completa» del modal de reglas contables en Inventario.' },
  { key: 'afiliadosUnirme', label: 'Programa de afiliados (Quiero Unirme)', description: 'Base del checkout de membresia por referido. El sistema agrega el token de Pipeline A al final del path.' },
  { key: 'tienda', label: 'Tienda (botón «Conoce más nuestra tienda»)', description: 'Destino del botón de la ventana de bienvenida y de los banners de publicidad que llevan a la tienda.' },
];

/** Interpreta la lista blanca de rutas (JSON) y deja solo paths internos. Lanza si no es un arreglo. */
export const parseAllowedPaths = (value: string): string[] => {
  const parsed = JSON.parse(value || '[]');
  if (!Array.isArray(parsed)) {
    throw new Error('La whitelist debe ser un arreglo JSON');
  }
  return parsed
    .map((item) => String(item || '').trim())
    .filter((item) => item.startsWith('/'));
};

/** Id de rutasSeguridad ya vinculado a un redirect, o null. */
export const getRedirectRouteId = (entry?: { rutaSeguridadId?: string | null }): string | null =>
  String(entry?.rutaSeguridadId || '').trim() || null;

/** Aplana el árbol de tenantsGlobales en opciones del selector de alcance. */
export const collectTenantGlobalOptions = (nodes: TenantGlobalNode[] = [], acc: ScopeOption[] = []): ScopeOption[] => {
  nodes.forEach((node) => {
    const tenant = node?.tenantGlobal;
    const id = adminEntityId(tenant);
    if (id) {
      acc.push({ value: id, label: tenant?.razon_social || tenant?.titulo || `Tenant ${id.slice(0, 8)}` });
    }
    if (Array.isArray(node?.subTenantGlobales) && node.subTenantGlobales.length > 0) {
      collectTenantGlobalOptions(node.subTenantGlobales, acc);
    }
  });
  return acc;
};

/** Hidrata el formulario desde la configuración guardada en backend, sin fallbacks fijos. */
export const hidratarFormularioRedirects = (brandingData: BrandingConfig | null): RedirectFormState => {
  const navigation = brandingData?.widgets?.navigation;
  const allowedPaths = Array.isArray(navigation?.allowedPaths) ? navigation.allowedPaths : [];

  return {
    login:          { path: String(navigation?.login?.path          || ''), enabled: navigation?.login?.enabled          !== false, rutaSeguridadId: getRedirectRouteId(navigation?.login) },
    postLogin:      { path: String(navigation?.postLogin?.path      || ''), enabled: navigation?.postLogin?.enabled      !== false, rutaSeguridadId: getRedirectRouteId(navigation?.postLogin) },
    logout:         { path: String(navigation?.logout?.path         || ''), enabled: navigation?.logout?.enabled         !== false, rutaSeguridadId: getRedirectRouteId(navigation?.logout) },
    register:       { path: String(navigation?.register?.path       || ''), enabled: navigation?.register?.enabled       !== false, rutaSeguridadId: getRedirectRouteId(navigation?.register) },
    forgotPassword: { path: String(navigation?.forgotPassword?.path || ''), enabled: navigation?.forgotPassword?.enabled !== false, rutaSeguridadId: getRedirectRouteId(navigation?.forgotPassword) },
    publicHome:     { path: String(navigation?.publicHome?.path     || ''), enabled: navigation?.publicHome?.enabled     !== false, rutaSeguridadId: getRedirectRouteId(navigation?.publicHome) },
    accountActivation: { path: String(navigation?.accountActivation?.path || ''), enabled: navigation?.accountActivation?.enabled !== false, rutaSeguridadId: getRedirectRouteId(navigation?.accountActivation) },
    reglasContablesCompleta: { path: String(navigation?.reglasContablesCompleta?.path || ''), enabled: navigation?.reglasContablesCompleta?.enabled !== false, rutaSeguridadId: getRedirectRouteId(navigation?.reglasContablesCompleta) },
    afiliadosUnirme: { path: String(navigation?.afiliadosUnirme?.path || ''), enabled: navigation?.afiliadosUnirme?.enabled !== false, rutaSeguridadId: getRedirectRouteId(navigation?.afiliadosUnirme) },
    tienda: { path: String(navigation?.tienda?.path || ''), enabled: navigation?.tienda?.enabled !== false, rutaSeguridadId: getRedirectRouteId(navigation?.tienda) },
    adminLogo: { path: String(navigation?.adminLogo?.path || ''), enabled: navigation?.adminLogo?.enabled !== false, rutaSeguridadId: getRedirectRouteId(navigation?.adminLogo) },
    allowedPathsJson: JSON.stringify(allowedPaths, null, 2),
  };
};

/** Opciones de alcance: la global más los tenantsGlobales visibles, sin repetidos. */
export const construirOpcionesScope = (nodes: TenantGlobalNode[]): ScopeOption[] =>
  Array.from(
    new Map(
      [{ value: GLOBAL_SCOPE_VALUE, label: 'Global del sistema' }, ...collectTenantGlobalOptions(nodes)].map((o) => [o.value, o]),
    ).values(),
  );

/** Paths únicos del catálogo de rutasSeguridad (la fuente dinámica de verdad), ordenados. */
export const pathsDeCatalogo = (routeCatalog: RouteCatalogItem[]): string[] =>
  Array.from(
    new Set(
      routeCatalog
        .map((route) => String(route.path || '').trim())
        .filter((path) => path.startsWith('/')),
    ),
  ).sort((a, b) => a.localeCompare(b));

/** Id de la rutaSeguridad cuyo path coincide, o null. */
export const idRutaSeguridadPorPath = (routeCatalog: RouteCatalogItem[], path: string): string | null => {
  const normalizedPath = String(path || '').trim();
  if (!normalizedPath) return null;
  const route = routeCatalog.find((row) => String(row.path || '').trim() === normalizedPath);
  return route?.iud ? String(route.iud) : null;
};

/** Incluye el path actual del campo para que el selector lo muestre aunque no esté en el catálogo. */
export const opcionesDePath = (currentPath: string, routePaths: string[]): string[] => {
  const current = String(currentPath || '').trim();
  const base = current.startsWith('/') ? [current] : [];
  return Array.from(new Set([...base, ...routePaths])).sort((a, b) => a.localeCompare(b));
};

/**
 * Fusiona los paths configurados en los campos de redirect con la lista blanca existente.
 * Elimina el desfase entre lo configurado y lo permitido.
 */
export const construirPathsPermitidos = (formData: RedirectFormState): string[] => {
  const configuredPaths = REDIRECT_FIELDS
    .map((field) => String(formData[field.key].path || '').trim())
    .filter((path) => path.startsWith('/') && path !== '/');

  const existingPaths: string[] = (() => {
    try { return parseAllowedPaths(formData.allowedPathsJson); } catch { return []; }
  })();

  return Array.from(new Set([...existingPaths, ...configuredPaths])).sort((a, b) => a.localeCompare(b));
};

/**
 * Arma el branding a guardar. Ningún redirect puede apuntar a "/" porque rompe la navegación.
 * @throws Error si algún campo apunta a la raíz.
 */
export const construirPayloadRedirects = (branding: BrandingConfig, formData: RedirectFormState): BrandingConfig => {
  const allowedPaths = construirPathsPermitidos(formData);

  const invalidField = REDIRECT_FIELDS.find((field) => formData[field.key].path.trim() === '/');
  if (invalidField) {
    throw new Error(`La accion ${invalidField.label} no puede apuntar a "/". Usa una ruta especifica del modulo.`);
  }

  return {
    ...branding,
    widgets: {
      ...(branding.widgets || {}),
      navigation: {
        login:          formData.login,
        postLogin:      formData.postLogin,
        logout:         formData.logout,
        register:       formData.register,
        forgotPassword: formData.forgotPassword,
        publicHome:     formData.publicHome,
        accountActivation: formData.accountActivation,
        reglasContablesCompleta: formData.reglasContablesCompleta,
        afiliadosUnirme: formData.afiliadosUnirme,
        tienda: formData.tienda,
        adminLogo: formData.adminLogo,
        etiqueta: 'navegacion',
        allowedPaths,
      },
    },
  };
};

/**
 * Re-vincula cada redirect con su rutaSeguridadId vigente según el catálogo activo.
 * @returns Formulario sincronizado, cuántos cambiaron y los que no tienen ruta activa.
 */
export const vincularRedirectsConCatalogo = (form: RedirectFormState, routeCatalog: RouteCatalogItem[]) => {
  const faltantes: string[] = [];
  let vinculados = 0;
  const synced: RedirectFormState = { ...form };

  REDIRECT_FIELDS.forEach((field) => {
    const entry = form[field.key];
    const path = String(entry.path || '').trim();
    if (!path) return;

    const rutaId = idRutaSeguridadPorPath(routeCatalog, path);
    if (!rutaId) {
      faltantes.push(`${field.label} (${path})`);
      return;
    }
    if (entry.rutaSeguridadId !== rutaId) vinculados += 1;
    synced[field.key] = { ...entry, rutaSeguridadId: rutaId };
  });

  return { synced, vinculados, faltantes };
};
