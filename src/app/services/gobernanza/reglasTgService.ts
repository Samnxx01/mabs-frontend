import { apiFetch } from '@/app/services/api';
import { gobernanzaEntityId } from './support/gobernanzaEntityId';
import { normalizeGobernanzaRequestPayloadIds } from './support/parametrosGobernanzaPureHelpers';

/**
 * Cliente de la API de reglas de TENANT GLOBAL (colección `reglasglobales`).
 * No toca los endpoints de reglas SA / DIOS.
 */
export type TenantGlobalOpcion = { id: string; label: string };
export type VistaTg = { id: string; name: string; path: string };
export type AccionTg = { id: string; method: string; etiqueta: string };

export type ReglaTg = {
  /** Valor para el header x-regla-id (id encriptado). */
  xReglaId: string;
  rid: string;
  tenantGlobalId: string;
  vistaIds: string[];
  accionIds: string[];
  politicaIds: string[];
  actualizadaEn: string;
};

export type CatalogoTg = {
  origenTecho: string;
  vistas: VistaTg[];
  acciones: AccionTg[];
  /** Políticas que el actor puede asignar (null = todas las del catálogo). */
  politicaIds: string[] | null;
};

export type CuerpoReglaTg = {
  vistaIds: string[];
  accionIds: string[];
  politicaIds: string[];
};

const BASE = '/api/config/tenant';

const idDe = (ref: unknown): string => {
  if (ref && typeof ref === 'object') {
    // La API enmascara `_id` como `iud` (id público) en las respuestas.
    const o = ref as { iud?: unknown; _id?: unknown; id?: unknown };
    return String(o.iud ?? o._id ?? o.id ?? '').trim();
  }
  return String(ref ?? '').trim();
};

const lista = (ref: unknown): string[] => (Array.isArray(ref) ? ref.map(idDe).filter(Boolean) : []);

export async function listarTenantGlobalesTg(): Promise<TenantGlobalOpcion[]> {
  const res: any = await apiFetch(`${BASE}/global/reglas/tenants`, { method: 'GET' });
  const rows: any[] = Array.isArray(res?.data) ? res.data : [];
  return rows
    .map((t) => ({ id: idDe(t?.id), label: String(t?.label || t?.id || '').trim() }))
    .filter((t) => t.id);
}

export async function listarReglasTg(tenantGlobalId: string): Promise<ReglaTg[]> {
  const q = new URLSearchParams({ tenantGlobal: gobernanzaEntityId(tenantGlobalId) });
  const res: any = await apiFetch(`${BASE}/global/listar/reglas?${q.toString()}`, { method: 'GET' });
  const rows: any[] = Array.isArray(res?.data) ? res.data : [];
  return rows
    .map((r) => ({
      xReglaId: String(r?.['x-regla-id'] || r?.iud || r?.reglaIdEncrypted || ''),
      rid: String(r?.rid || ''),
      tenantGlobalId: idDe(Array.isArray(r?.generacionGlovallNvlRoles) ? r.generacionGlovallNvlRoles[0] : null),
      vistaIds: lista(r?.recurso),
      accionIds: lista(r?.accionesUsu),
      politicaIds: lista(r?.politicasRuntimeIds),
      actualizadaEn: String(r?.updatedAt || r?.createdAt || ''),
    }))
    .filter((r) => r.xReglaId);
}

export async function obtenerCatalogoTg(tenantGlobalId: string): Promise<CatalogoTg> {
  const q = new URLSearchParams({ tenantGlobal: gobernanzaEntityId(tenantGlobalId) });
  const res: any = await apiFetch(`${BASE}/global/reglas/catalogo?${q.toString()}`, { method: 'GET' });
  const data = res?.data ?? {};
  return {
    origenTecho: data?.techoJerarquia?.origen === 'propio'
      ? 'reglas parametrizadas del tenant global'
      : data?.techoJerarquia?.origen === 'saPadre' ? 'tenant padre' : 'regla DIOS / plataforma',
    vistas: Array.isArray(data?.vistas) ? data.vistas : [],
    acciones: Array.isArray(data?.acciones) ? data.acciones : [],
    politicaIds: Array.isArray(data?.politicaIds) ? data.politicaIds.map(String) : null,
  };
}

const cuerpoPermisos = ({ vistaIds, accionIds, politicaIds }: CuerpoReglaTg) => ({
  permisos: vistaIds.map((vistaId) => ({ vistaId, accionId: accionIds })),
  politicasRuntimeIds: politicaIds,
});

export async function crearReglaTg(tenantGlobalId: string, cuerpo: CuerpoReglaTg): Promise<string> {
  const res: any = await apiFetch(
    `${BASE}/tipo/crear/globales/reglas/jerarquia/roles`,
    normalizeGobernanzaRequestPayloadIds({
      method: 'POST',
      body: { tenantGlobal: tenantGlobalId, contextoDefi: null, ...cuerpoPermisos(cuerpo) },
    }),
  );
  return String(res?.msg || 'Regla de tenant global creada correctamente.');
}

export async function actualizarReglaTg(
  xReglaId: string,
  tenantGlobalId: string,
  cuerpo: CuerpoReglaTg,
): Promise<string> {
  const res: any = await apiFetch(
    `${BASE}/tipo/actualizar/globales/reglas/jerarquia`,
    normalizeGobernanzaRequestPayloadIds({
      method: 'PUT',
      headers: { 'x-regla-id': xReglaId },
      body: { tenantGlobal: tenantGlobalId, ...cuerpoPermisos(cuerpo) },
    }),
  );
  return String(res?.msg || 'Regla de tenant global actualizada correctamente.');
}

export async function desactivarReglaTg(xReglaId: string): Promise<string> {
  const res: any = await apiFetch(`${BASE}/tipo/desactivar/globales/reglas/jerarquia`, {
    method: 'DELETE',
    headers: { 'x-regla-id': xReglaId },
  });
  return String(res?.msg || 'Regla de tenant global desactivada correctamente.');
}

export async function eliminarReglaTg(xReglaId: string): Promise<string> {
  const res: any = await apiFetch(`${BASE}/tipo/eliminar/globales/reglas/jerarquia`, {
    method: 'DELETE',
    headers: { 'x-regla-id': xReglaId },
  });
  return String(res?.msg || 'Regla de tenant global eliminada correctamente.');
}

/** Consulta cancelable de metodos de la vista; el backend conserva la autoridad de permisos. */
export async function obtenerMetodosVistaTg(paths: string[], signal?: AbortSignal): Promise<string[]> {
 const res: any = await apiFetch('/api/seguridad/rutas/mis-acciones?paths='+encodeURIComponent(paths.join(',')),{method:'GET',signal});
 return Array.isArray(res?.data?.metodos) ? res.data.metodos.map((m:unknown)=>String(m).toUpperCase()) : [];
}
