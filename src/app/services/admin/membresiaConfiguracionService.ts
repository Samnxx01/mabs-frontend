/**
 * @module
 * Servicio de dominio y casos de uso de configuracion de membresias.
 * Valida altas, compras, ediciones y catalogos; prepara payloads y normaliza respuestas.
 * Usa los adaptadores HTTP existentes. No administra estado React, JSX, dialogs ni notificaciones.
 * Las comprobaciones de permisos y datos del frontend no sustituyen las del backend.
 */
import productosService from '../productosService';
import { getAuthToken } from '../sesionService';
import * as api from './configuracionmembresiaService';
import {
    normalizeMonedaFromApi, normalizeMembresiaPrecioFromApi, resolveMonedaIdForApiBody,
    type MonedaApiRow, type MonedaRow, type MembresiaPrecioApiRow, type MembresiaPrecioRow, type VigenciaAtribucionRow,
} from './parametrizacionMembresiaApi';
import { cambiosMembresia, formularioMembresia, payloadRenovacion, type MembresiaEdicionForm, type TipoPagoOption } from './membresiaEdicionService';

export interface CompraMembresiaForm {
    emailInvitado: string;
    pagoEfectivoRecibido: boolean;
    /** Referidor elegido; vacío usa USER_REFERIDOS_PADRE. Solo aplica a pagos en efectivo. */
    referidorId?: string;
}

/**
 * Lista monedas activas habilitadas para Wompi; devuelve null si falta el catalogo para conservar la lista actual.
 * Endpoint: GET /api/monedas/seguridad/listar/monedas
 * Respuesta: monedas activas y habilitadas para Wompi, o null
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function listarMonedasMembresia() {
    const res = await api.getApi();
    // null conserva el comportamiento anterior cuando la respuesta no incluye monedas.
    if (!res?.monedas) return null;
    return (res.monedas as MonedaApiRow[]).map(normalizeMonedaFromApi)
        .filter((m): m is MonedaRow => m !== null && m.estadoMoneda && m.activoWompi === true);
}

/**
 * Lista y normaliza precios de membresia; una respuesta sin data produce una lista vacia.
 * Endpoint: GET /api/membresia/seguridad/crear/parametrizacion/membresia
 * Respuesta: filas normalizadas (precio en centavos)
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia, useZonaCriticaMembresia
 */
export async function listarConfiguracionesMembresia() {
    const res = await api.getApi2();
    const raw: MembresiaPrecioApiRow[] = Array.isArray(res?.data) ? res.data : [];
    return raw.map(normalizeMembresiaPrecioFromApi).filter((m): m is MembresiaPrecioRow => m !== null);
}

/**
 * Consulta tipos de producto y excluye los desactivados.
 * Endpoint: GET del catalogo de tipos de producto (productosService#listarTiposProducto)
 * Respuesta: tipos activos
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function listarTiposProductoMembresia() {
    return (await productosService.listarTiposProducto()).filter(tipo => tipo.estado !== false);
}

/**
 * Adapta iud o _id a id para los consumidores del catalogo de vigencias.
 * Endpoint: GET /api/membresia/seguridad/parametrizacion/membresia/vigencias?soloActivas=true
 * Respuesta: vigencias con id
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function listarVigenciasMembresia() {
    const res = await api.getApi4();
    return Array.isArray(res?.data) ? res.data.map((v: Record<string, unknown>) => ({ ...v, id: v.iud || v._id })) : [];
}

/**
 * Obtiene referidores y politicas disponibles; normaliza campos ausentes a listas vacias.
 * Endpoint: GET /api/membresia/seguridad/aprobacion-efectivo/opciones
 * Respuesta: { referidores, politicas }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function cargarAprobacionMembresia() {
    const res = await api.getMembresiaSeguridadAprobacionEfectivoOpciones();
    const data = res?.data ?? {};
    return {
        referidores: Array.isArray(data.referidores) ? data.referidores : [],
        politicas: Array.isArray(data.politicas) ? data.politicas : [],
        referidoresConMembresia: Array.isArray(data.referidoresConMembresia) ? data.referidoresConMembresia : [],
    };
}

/**
 * Carga el detalle por id y construye su formulario en pesos. Lanza error si el detalle no existe.
 * Endpoint: GET /api/membresia/seguridad/crear/parametrizacion/membresia/{id}
 * Respuesta: { detalle, formulario }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function cargarEdicionMembresia(id: string) {
    const response = await api.getApi6({ id });
    const detalle = response?.data && normalizeMembresiaPrecioFromApi(response.data);
    if (!detalle) throw new Error('No se pudo cargar la membresia.');
    return { detalle, formulario: formularioMembresia(detalle) };
}

/** Valida correo, politica unica y sesion antes de registrar una compra. Propaga los errores del servidor. */
export async function crearCompraMembresia(form: CompraMembresiaForm, aprobacion: { cargando: boolean; referidores: number; politicas: number }) {
    if (!form.emailInvitado.trim()) throw new Error('El email del invitado es obligatorio.');
    const elegido = form.referidorId || '';
    if (elegido && !form.pagoEfectivoRecibido) throw new Error('Para elegir otro referidor marca «Pago en efectivo recibido».');
    if (!elegido && (aprobacion.cargando || aprobacion.referidores !== 1 || aprobacion.politicas !== 1)) {
        throw new Error('USER_REFERIDOS_PADRE no tiene una política activa válida para Pipeline A / REFERIDOS.');
    }
    const token = getAuthToken();
    if (!token) throw new Error('No hay sesión activa. Inicia sesión nuevamente.');
    // El efectivo tiene su propia ruta de administrador; la compra publica lo rechaza.
    if (form.pagoEfectivoRecibido) return api.postMembresiaSeguridadAprobacionEfectivo(form.emailInvitado, elegido || undefined);
    return api.postMembresiaSeguridadCrearCrearmembresia(token, form);
}

/** Valida los campos requeridos y prepara el alta sin mutar el formulario; conserva el precio en pesos. */
export function prepararAltaMembresia(form: MembresiaEdicionForm) {
    if (!form.nombreMembresia.trim()) throw new Error('El nombre de la membresía es obligatorio.');
    if (!form.precioMembresia || Number(form.precioMembresia) <= 0) throw new Error('Ingresa un precio válido mayor a cero.');
    if (!form.monedasId) throw new Error('Selecciona una moneda para crear la membresía.');
    if (!form.vigenciaAtribucionId) throw new Error('Selecciona una vigencia de enlace parametrizada.');
    const body: Record<string, unknown> = {
        nombreMembresia: form.nombreMembresia.trim(), descripcion: form.descripcion.trim(),
        renovacion: payloadRenovacion(form.renovacion),
        beneficios: form.beneficios.map(texto => texto.trim()).filter(Boolean),
        precioMembresia: Number(form.precioMembresia), tipoPagos: form.tipoPagos || null,
        vigenciaMembresiaId: form.vigenciaMembresiaId || null,
        tipoProducto: form.tipoProducto || null, metodosPagoCodigos: form.metodosPagoCodigos,
        vigenciaAtribucionId: form.vigenciaAtribucionId || null, reglaContableCodigo: form.reglaContableCodigo || null,
    };
    if (form.monedasId !== '__none__') body.monedasId = resolveMonedaIdForApiBody(form.monedasId);
    return body;
}

/**
 * Valida y envia una nueva configuracion de membresia al adaptador HTTP.
 * Endpoint: POST /api/membresia/seguridad/crear/parametrizacion/membresia/moneda
 * Respuesta: 201 { success, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export const crearConfiguracionMembresia = (form: MembresiaEdicionForm) => api.postApi(prepararAltaMembresia(form));

/**
 * Valida la edicion y escribe solo las diferencias. Devuelve false sin HTTP cuando no hay cambios.
 * Endpoint: PUT /api/membresia/seguridad/crear/parametrizacion/membresia/{id}
 * Respuesta: false sin cambios; true si guardo
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function guardarEdicionMembresia(id: string, actual: MembresiaEdicionForm, original: MembresiaEdicionForm) {
    if (!actual.nombreMembresia.trim()) throw new Error('El nombre es obligatorio.');
    if (!actual.precioMembresia || Number(actual.precioMembresia) <= 0) throw new Error('Ingresa un precio válido mayor a cero.');
    if (!actual.monedasId && original.monedasId) throw new Error('Selecciona una moneda para guardar la membresía.');
    const body = cambiosMembresia(actual, original);
    if (Object.keys(body).length === 0) return false;
    await api.putApi2(id, body);
    return true;
}

/**
 * Valida el nombre y guarda un tipo de pago mediante su codigo normalizado.
 * Endpoint: POST|PUT /api/membresia/seguridad/parametrizacion/tipos-pago
 * Respuesta: { ok, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function guardarTipoPagoMembresia(form: TipoPagoOption) {
    if (!form.nombre.trim()) throw new Error('El nombre del tipo de pago es obligatorio.');
    return api.getMembresiaSeguridadParametrizacionTiposPago(form.codigo.trim(), form);
}

export interface VigenciaMembresiaForm {
    nombre: string;
    tipo: 'CON_LIMITE' | 'SIN_LIMITE';
    valor: string;
    unidad: 'MINUTOS' | 'HORAS' | 'DIAS';
}

/**
 * Valida el nombre y crea o actualiza una vigencia segun la presencia del id.
 * Endpoint: POST|PUT /api/membresia/seguridad/parametrizacion/membresia/vigencias
 * Respuesta: { success, msg, data }
 * Errores: apiFetch lanza ante respuestas no 2xx y fallo de red; no los captura. Cache: NO EXISTE (apiFetch solo comparte GET identicos en vuelo).
 * Usado por: useConfiguracionMembresia
 */
export async function guardarVigenciaMembresia(id: string | null, form: VigenciaMembresiaForm) {
    if (!form.nombre.trim()) throw new Error('Escribe el nombre de la vigencia.');
    return api.getApi5(Boolean(id), id, form);
}

/** Convierte una vigencia persistida en un borrador editable, conservando valores por defecto. */
export function formularioVigenciaMembresia(v: VigenciaAtribucionRow): VigenciaMembresiaForm {
    return {
        nombre: v.nombre, tipo: v.tipo === 'SIN_LIMITE' ? 'SIN_LIMITE' : 'CON_LIMITE',
        valor: String(v.valor ?? 24), unidad: v.unidad || 'HORAS',
    };
}

/** Selecciona los ambitos contables de membresia; conserva el codigo legacy IMPUESTO_MEMREBSIA. */
export function reglasContablesMembresia<T extends { aplicaEn?: string }>(reglas: T[]): T[] {
    return reglas.filter(regla => ['MEMBRESIA', 'IMPUESTO_MEMREBSIA'].includes(String(regla.aplicaEn || '').trim().toUpperCase()));
}
