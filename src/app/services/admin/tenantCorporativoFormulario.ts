/**
 * Lee una propiedad anidada (`a.b.c`) sin lanzar; `undefined` si algún tramo no es objeto.
 * Copia local de `comun/objetoAbierto`: este módulo se carga aislado en las pruebas de arnés.
 */
const leerProp = (valor: unknown, ...ruta: string[]): unknown => {
  let actual: unknown = valor;
  for (const clave of ruta) {
    if (actual === null || actual === undefined || (typeof actual !== 'object' && typeof actual !== 'function')) return undefined;
    actual = (actual as Record<string, unknown>)[clave];
  }
  return actual;
};
import type { EndpointSpec, GenericSelectOption } from '@/app/types/admin/tenantCorporativo';

/** Normaliza opciones y peticiones sin transporte ni estado de componentes. */
export const parseMaybeJson = (rawValue: string): unknown => {
  const value = rawValue.trim();
  if (!value) return '';
  if (value.startsWith('[') || value.startsWith('{') || value === 'true' || value === 'false') {
    return JSON.parse(value);
  }
  return value;
};

export const mapSelectOptions = (rows: unknown[] | undefined, fallbackKeys: string[]): GenericSelectOption[] =>
  (Array.isArray(rows) ? rows : [])
    .map((row) => {
      const id = String(leerProp(row, 'id') || leerProp(row, 'iud') || leerProp(row, '_id') || '').trim();
      if (!id) return null;
      const label =
        fallbackKeys
          .map((key) => String(leerProp(row, key) || '').trim())
          .find(Boolean) || id;
      const rol = String(leerProp(row, 'rol') || '').trim();
      return { id, label, rol: rol || undefined };
    })
    .filter(Boolean) as GenericSelectOption[];

export const construirPeticionTenantCorporativo = (endpoint: EndpointSpec, getField: (endpointId: string, name: string) => string): { path: string; body: Record<string, unknown>; headers: Record<string, string> } => {
    let resolvedPath = endpoint.path;
    const body: Record<string, unknown> = {};
    const headers: Record<string, string> = {};

    endpoint.fields.forEach((field) => {
      const rawValue = getField(endpoint.id, field.name);
      const value = rawValue.trim();

      if (field.required && !value) throw new Error(`Completa: ${field.label}`);
      if (!value) return;

      if (field.pathParam) {
        resolvedPath = resolvedPath.replace(`:${field.name}`, encodeURIComponent(value));
        return;
      }
      if (field.header) {
        headers[field.name] = value;
        return;
      }
      if (field.name === 'accionesUsu') {
        const selected = value.split(',').map((item) => item.trim()).filter(Boolean);
        body[field.name] = selected.length <= 1 ? (selected[0] || '') : selected;
        return;
      }
      body[field.name] = field.type === 'json' ? parseMaybeJson(value) : value;
    });

    return { path: resolvedPath, body, headers };
  };
