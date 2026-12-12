import React from 'react';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import { pickArray, pickTenantCorporate } from './parametrosGobernanzaPureHelpers';

/** Lee una propiedad de un valor desconocido (devuelve undefined si no es un objeto). */
const prop = (valor: unknown, clave: string): unknown =>
  valor !== null && typeof valor === 'object' ? (valor as Record<string, unknown>)[clave] : undefined;

/** Devuelve el valor como arreglo, o un arreglo vacío si no lo es. */
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

export const GobernanzaTenantLibresTable: React.FC<{ endpointId: string }> = ({ endpointId }) => {
  const ctx = useParametrosGobernanzaCtx();
  const { tenantGlobales, result, resultData } = ctx;

    const rows: unknown[] = pickArray(resultData[endpointId], ['data', 'items', 'tenants']);
    if (!rows.length) {
      return <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/50 p-3 text-xs text-foreground">{result[endpointId] || 'Aun sin respuesta'}</pre>;
    }

    return (
      <div className="overflow-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="bg-muted text-foreground">
            <tr>
              <th className="px-3 py-2">ID tenantSuperAdmin</th>
              <th className="px-3 py-2">Código / rol</th>
              <th className="px-3 py-2">Corporativo</th>
              <th className="px-3 py-2">Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={String(prop(row, '_id') || prop(row, 'iud') || idx)} className="border-t border-border/80">
                <td className="px-3 py-2 font-mono">{String(prop(row, '_id') || prop(row, 'iud') || '-')}</td>
                <td className="px-3 py-2">
                  {(() => {
                    const codigo = String(prop(row, 'codigoJerarquia') || '').trim();
                    const id = String(prop(row, '_id') || prop(row, 'iud') || '').trim();
                    const rolDirecto = String(
                      prop(row, 'rolNombre') ||
                      prop(row, 'nombre') ||
                      prop(prop(row, 'rolesMabs'), 'rol') ||
                      (Array.isArray(prop(row, 'rolesMabs')) ? prop(lista(prop(row, 'rolesMabs'))[0], 'rol') : '') ||
                      (prop(row, 'rolesMabs') && typeof prop(row, 'rolesMabs') === 'object' && !Array.isArray(prop(row, 'rolesMabs'))
                        ? prop(prop(row, 'rolesMabs'), 'rol')
                        : '') ||
                      prop(row, 'name') ||
                      prop(row, 'titulo') ||
                      ''
                    ).trim();
                    if (codigo && rolDirecto) return `${codigo} · ${rolDirecto}`;
                    if (codigo) return codigo;
                    if (rolDirecto) return rolDirecto;

                    const tenantCtx = tenantGlobales.find((t) => t.id === id);
                    const labelCtx = String(tenantCtx?.label || '').trim();
                    if (labelCtx.includes('|')) {
                      return labelCtx.split('|')[0].trim() || '-';
                    }
                    return labelCtx || '-';
                  })()}
                </td>
                <td className="px-3 py-2">{pickTenantCorporate(row)}</td>
                <td className="px-3 py-2">{prop(row, 'estado') === false ? 'Inactivo' : 'Activo'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
};