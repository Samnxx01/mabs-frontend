// Copia identica en frontend: la prueba de paridad evita diferencias de privacidad.
export const OFUSCADO = '[OFUSCADO]';
const INSTALADA = Symbol.for('mabs.consolaPrivada');
const ETIQUETAS = new Set([
  '[ACCESO-DENEGADO]', '[ACCESO-401]', '[HTTP]', '[API Error]',
  '[validarPermisos]', '[Presencia]', '[Tiempo]', '[techo:observacion]', '[VITE]', '[SOCKET]', '[API 401]', '[ROLES-SYNC]',
]);
const METODOS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const POLITICAS = new Set(['PUBLIC', 'PRIVATE', 'HYBRID', 'HYBRID_PUBLIC', 'HYBRID_PRIVATE']);
const MOTIVOS = new Set([
  'ACCION_NO_ASIGNADA_AL_ROL', 'ACCION_NO_HABILITADA_EN_TENANT', 'SIN_CONTEXTO_ACCION',
  'USUARIO_INACTIVO', 'SESSION_REVOKED', 'TENANT_FUERA_DE_ALCANCE', 'ROL_FUERA_DE_TENANT',
  'SIN_ROL_CORPORATIVO', 'TENANT_INACTIVO', 'ROL_INACTIVO', 'SIN_AUTH',
  'ROL_DE_SESION_DESACTUALIZADO', 'PUBLIC_ID_INVALIDO',
  'POLITICA_DENY', 'POLITICA_ALLOW', 'FUERA_DE_TECHO', 'HERENCIA', 'BYPASS_HERENCIA',
  'NO_ES_USUARIO_PRINCIPAL', 'VISTA_NO_REGISTRADA', 'ACCION_NO_EXISTE',
  'TOKEN_DE_SESION_VENCIDO', 'TOKEN_NO_ES_DE_SESION', 'API_SIN_PARAMETRIZAR',
  'CATALOGO_ACCIONES_VACIO', 'ACCIONES_ROLES_SINCRONIZADAS', 'SINCRONIZACION_ACCIONES_FALLIDA',
  'SINCRONIZACION_INICIAL_YA_REGISTRADA', 'SIN_ROLES_PARA_SINCRONIZAR',
  'API_SIN_ACCESS_TYPE', 'API_ACCION_NO_PERMITIDA', 'PERMITE', 'BLOQUEA',
]);
const CAMPOS_OCULTOS = new Set([
  'usuario', 'usuarioId', 'userId', 'uid', '_id', 'id', 'iud', 'rol', 'vista', 'api',
  'path', 'url', 'originalUrl', 'correo', 'email', 'nombre', 'apellido', 'tenant',
  'tenantId', 'tenantScope', 'token', 'accessToken', 'refreshToken', 'jwt', 'password',
  'contrasena', 'authorization', 'Authorization', 'cookie', 'cookies', 'headers',
  'body', 'data', 'datos', 'message', 'mensaje', 'stack', 'detalle', 'ip',
]);

/** Lista permitida: ningun texto libre, identificador, payload, URL ni stack sale a consola.
 * No ejecuta getters, toJSON ni inspect personalizados y no modifica los datos originales.
 */
export function ofuscarLog(valor) {
  try {
    if (typeof valor === 'string') {
      const texto = valor.trim();
      const etiqueta = [...ETIQUETAS].find(item => texto.startsWith(item));
      if (etiqueta) return etiqueta; // El resto puede contener interpolaciones privadas.
      if (texto.startsWith('{') && texto.length <= 32_768) {
        try { return ofuscarLog(JSON.parse(texto)); } catch { return OFUSCADO; }
      }
      return OFUSCADO;
    }
    if (!valor || typeof valor !== 'object') return OFUSCADO;
    if (valor instanceof Error) return { error: 'Error', detalle: OFUSCADO };
    if (Array.isArray(valor)) return OFUSCADO;
    const campos = Object.getOwnPropertyDescriptors(valor);
    const salida = {};
    let ocultos = false;
    for (const [campo, descriptor] of Object.entries(campos)) {
      if (!Object.hasOwn(descriptor, 'value')) { ocultos = true; continue; }
      const dato = descriptor.value;
      if (campo === 'metodo' && METODOS.has(dato)) salida.metodo = dato;
      else if (campo === 'politica' && POLITICAS.has(dato)) salida.politica = dato;
      else if (['motivo', 'code', 'decision'].includes(campo) && MOTIVOS.has(dato)) salida[campo] = dato;
      else if (['status', 'statusCode'].includes(campo) && Number.isInteger(dato) && dato >= 100 && dato <= 599) salida[campo] = dato;
      else if (['duracionMs', 'responseTimeMs'].includes(campo) && typeof dato === 'number' && Number.isFinite(dato) && dato >= 0) salida[campo] = Math.round(dato);
      else if (['roles', 'rolesGlobales', 'marcosAfiliados', 'reparacionesRaiz', 'acciones'].includes(campo) && Number.isSafeInteger(dato) && dato >= 0) salida[campo] = dato;
      else if (['ok', 'success', 'aplicado', 'omitido'].includes(campo) && typeof dato === 'boolean') salida[campo] = dato;
      else if (CAMPOS_OCULTOS.has(campo)) salida[campo] = OFUSCADO;
      else ocultos = true; // No exponer claves dinamicas (pueden ser datos de usuarios).
    }
    if (ocultos || !Object.keys(salida).length) salida.datos = OFUSCADO;
    return salida;
  } catch {
    return OFUSCADO;
  }
}

/** Protege tambien librerias que llaman console directamente. No hay opcion de mostrar datos en desarrollo. */
export function instalarConsolaPrivada(destino = globalThis.console) {
  if (!destino || destino[INSTALADA]) return;
  const originales = {};
  for (const metodo of ['log', 'info', 'warn', 'error', 'debug', 'dir', 'dirxml', 'table', 'trace', 'group', 'groupCollapsed']) {
    if (typeof destino[metodo] === 'function') originales[metodo] = destino[metodo].bind(destino);
  }
  const fallback = originales.log || (() => {});
  for (const [metodo, original] of Object.entries(originales)) {
    const emitir = ['dir', 'dirxml', 'table', 'trace'].includes(metodo) ? fallback : original;
    destino[metodo] = (...args) => {
      const seguros = args.map(ofuscarLog);
      if (['log', 'info', 'debug'].includes(metodo) && seguros.every(valor => valor === OFUSCADO)) return;
      emitir(...seguros);
    };
  }
  if (typeof destino.assert === 'function') {
    destino.assert = (condicion, ...args) => { if (!condicion) (originales.error || fallback)(...args.map(ofuscarLog)); };
  }
  // Evitar que etiquetas arbitrarias salgan por APIs de temporizacion y contadores.
  for (const metodo of ['time', 'timeEnd', 'timeLog', 'count', 'countReset', 'profile', 'profileEnd', 'timeStamp']) {
    if (typeof destino[metodo] === 'function') destino[metodo] = () => fallback(OFUSCADO);
  }
  Object.defineProperty(destino, INSTALADA, { value: true });
}
