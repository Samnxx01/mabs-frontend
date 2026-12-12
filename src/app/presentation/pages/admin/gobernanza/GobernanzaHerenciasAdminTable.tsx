import React from 'react';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import { pickArray } from './parametrosGobernanzaPureHelpers';

/** Lee una propiedad de un valor desconocido (devuelve undefined si no es un objeto). */
const prop = (valor: unknown, clave: string): unknown =>
  valor !== null && typeof valor === 'object' ? (valor as Record<string, unknown>)[clave] : undefined;

/** Devuelve el valor como arreglo, o un arreglo vacío si no lo es. */
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

export const GobernanzaHerenciasAdminTable: React.FC = () => {
  const ctx = useParametrosGobernanzaCtx();
  const { result, resultData } = ctx;

    const raw: unknown = resultData['perm-admin-tenant-global-listar'];
    const grupos = lista(prop(raw, 'grupos'));
    const rows: unknown[] = pickArray(raw, ['data', 'items', 'herencias']);
    const rowsFromGrupos = grupos.flatMap((g) => lista(prop(g, 'items')));
    const dataRows = rows.length ? rows : rowsFromGrupos;
    const formatDate = (value: unknown): string => {
      const txt = String(value || '').trim();
      if (!txt) return '-';
      const date = new Date(txt);
      if (Number.isNaN(date.getTime())) return txt;
      return date.toLocaleString();
    };
    if (!dataRows.length) {
      return <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/50 p-3 text-xs text-foreground">{result['perm-admin-tenant-global-listar'] || 'Aun sin respuesta'}</pre>;
    }

    return (
      <div className="overflow-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[1400px] text-left text-xs">
          <thead className="bg-muted text-foreground">
            <tr>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Rol</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2">Tenant Global</th>
              <th className="px-3 py-2">Tenant Corporativo</th>
              <th className="px-3 py-2">Usuario</th>
              <th className="px-3 py-2">Vistas</th>
              <th className="px-3 py-2">Acciones</th>
              <th className="px-3 py-2">Fecha asignación</th>
              <th className="px-3 py-2">Creado</th>
              <th className="px-3 py-2">Actualizado</th>
              <th className="px-3 py-2">Fuente</th>
            </tr>
          </thead>
          <tbody>
            {dataRows.map((row, idx) => {
              const vistasArr = lista(prop(row, 'vistas'));
              const accionesArr = lista(prop(row, 'acciones'));
              const vistasPreview = vistasArr
                .slice(0, 2)
                .map((v) => String(prop(v, 'name') || prop(v, 'path') || prop(v, '_id') || '').trim())
                .filter(Boolean)
                .join(', ');
              const accionesPreview = accionesArr
                .slice(0, 3)
                .map((a) => String(prop(a, 'etiquetas') || prop(a, 'method') || prop(a, '_id') || '').trim())
                .filter(Boolean)
                .join(', ');
              return (
              <tr key={String(prop(row, '_id') || prop(row, 'iud') || idx)} className="border-t border-border/80">
                <td className="px-3 py-2 font-mono">{String(prop(row, '_id') || prop(row, 'iud') || '-')}</td>
                <td className="px-3 py-2">{String(prop(prop(row, 'rolId'), 'rol') || prop(row, 'rol') || '-')}</td>
                <td className="px-3 py-2">{prop(row, 'estado') === false ? 'Inactivo' : 'Activo'}</td>
                <td className="px-3 py-2">{String(prop(prop(row, 'tenantGlobal'), '_id') || prop(row, 'tenantGlobal') || '-')}</td>
                <td className="px-3 py-2">{String(prop(prop(row, 'tenantCorporativo'), '_id') || prop(row, 'tenantCorporativo') || '-')}</td>
                <td className="px-3 py-2">{String(prop(prop(row, 'usuarioId'), 'nombre') || prop(prop(row, 'usuarioId'), 'name') || prop(prop(row, 'usuarioId'), '_id') || prop(row, 'usuarioId') || '-')}</td>
                <td className="px-3 py-2">{vistasArr.length}{vistasPreview ? ` | ${vistasPreview}` : ''}</td>
                <td className="px-3 py-2">{accionesArr.length}{accionesPreview ? ` | ${accionesPreview}` : ''}</td>
                <td className="px-3 py-2">{formatDate(prop(row, 'fechaAsignacion'))}</td>
                <td className="px-3 py-2">{formatDate(prop(row, 'createdAt'))}</td>
                <td className="px-3 py-2">{formatDate(prop(row, 'updatedAt'))}</td>
                <td className="px-3 py-2">{String(prop(row, 'fuenteHerencia') || 'tenantGlobal')}</td>
              </tr>
            );
            })}
          </tbody>
        </table>
      </div>
    );
};
