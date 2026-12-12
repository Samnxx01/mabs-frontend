import React from 'react';
import { Input } from '@/components/ui/input';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import { pickArray } from './parametrosGobernanzaPureHelpers';
import { gobernanzaEntityId } from './gobernanzaEntityId';
import { resolveReglaPublicId } from '@/app/services/gobernanza/support/gobernanzaReglaEntityId';

/** Lee una propiedad de un valor desconocido (devuelve undefined si no es un objeto). */
const prop = (valor: unknown, clave: string): unknown =>
  valor !== null && typeof valor === 'object' ? (valor as Record<string, unknown>)[clave] : undefined;

/** Devuelve el valor como arreglo, o un arreglo vacío si no lo es. */
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

/** Primer tenant (generacionGlovallNvlRoles[0]) de una regla, o null si no tiene. */
const primerTenant = (row: unknown): unknown => {
  const tenants = prop(row, 'generacionGlovallNvlRoles');
  return Array.isArray(tenants) ? tenants[0] : null;
};

export const GobernanzaReglasTable: React.FC = () => {
  const ctx = useParametrosGobernanzaCtx();
  const { result, resultData, reglasSearch, reglasTenantFilter, setReglasSearch, setReglasTenantFilter } = ctx;

    const rows: unknown[] = pickArray(resultData['tenant-listar-reglas'], ['data', 'items', 'reglas']);
    if (!rows.length) {
      return <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/50 p-3 text-xs text-foreground">{result['tenant-listar-reglas'] || 'Aun sin respuesta'}</pre>;
    }

    const resolveRuleUserLabel = (row: unknown): string => {
      const tenant = primerTenant(row);
      const usuarioRol = prop(prop(tenant, 'rolesMabs'), 'usuarioId');
      return String(
        prop(usuarioRol, 'nombre') ||
        prop(usuarioRol, 'name') ||
        prop(usuarioRol, 'correo') ||
        prop(usuarioRol, 'email') ||
        '-'
      ).trim() || '-';
    };

    const q = reglasSearch.trim().toLowerCase();
    const tenantFilter = reglasTenantFilter.trim();
    const tenantOptions = Array.from(
      new Map(
        rows
          .map((row) => {
            const tenant = primerTenant(row);
            const tenantId = gobernanzaEntityId(prop(tenant, '_id') ?? tenant);
            if (!tenantId) return null;
            const corp = prop(tenant, 'coporativo');
            const tenantLabel = String(
              resolveRuleUserLabel(row) !== '-' ? resolveRuleUserLabel(row) : (
                prop(corp, 'razon_social') ||
                prop(corp, 'titulo') ||
                tenantId ||
                '-'
              )
            ).trim();
            return [tenantId, { id: tenantId, label: tenantLabel }] as const;
          })
          .filter((entry): entry is readonly [string, { id: string; label: string }] => Boolean(entry))
      ).values()
    );

    const filteredRows = rows.filter((row) => {
      const tenant = primerTenant(row);
      const tenantId = String(prop(tenant, '_id') || tenant || '').trim();
      if (tenantFilter && tenantId !== tenantFilter) return false;
      if (!q) return true;
      const corp = prop(tenant, 'coporativo');
      const userLabel = resolveRuleUserLabel(row).toLowerCase();
      const contexto = Array.isArray(prop(row, 'contextoDefi')) ? lista(prop(row, 'contextoDefi')).map((c) => prop(c, 'contexto') || prop(c, '_id') || c).join(', ').toLowerCase() : '';
      const vistas = Array.isArray(prop(row, 'recurso')) ? lista(prop(row, 'recurso')).map((v) => prop(v, 'name') || prop(v, 'path') || prop(v, '_id') || v).join(', ').toLowerCase() : '';
      const acciones = Array.isArray(prop(row, 'accionesUsu')) ? lista(prop(row, 'accionesUsu')).map((a) => prop(a, 'etiquetas') || prop(a, 'method') || prop(a, '_id') || a).join(', ').toLowerCase() : '';
      const corpLabel = String(prop(corp, 'razon_social') || prop(corp, 'titulo') || '').toLowerCase();
      const dominio = String(prop(row, 'dominioTenatGlobales') || '').toLowerCase();
      const tipo = String(prop(row, 'securityPlatform') === true ? 'DIOS' : 'TENANT').toLowerCase();

      return [userLabel, contexto, vistas, acciones, corpLabel, dominio, tipo].some((value) => value.includes(q));
    });

    return (
      <div className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <Input
              value={reglasSearch}
              onChange={(e) => setReglasSearch(e.target.value)}
              placeholder="Buscar regla por usuario, contexto, corporativo, vista o accion"
              className="md:w-[420px]"
            />
            <select
              className="h-10 rounded-md border border-border bg-card px-3 text-sm text-foreground md:w-[320px]"
              value={reglasTenantFilter}
              onChange={(e) => setReglasTenantFilter(e.target.value)}
            >
              <option value="">Todos los tenants</option>
              {tenantOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-muted-foreground">Resultados: {filteredRows.length}</p>
        </div>
        <div className="overflow-auto rounded-lg border border-border bg-card">
        <table className="w-full min-w-[980px] text-left text-xs">
          <thead className="bg-muted text-foreground">
            <tr>
              <th className="px-3 py-2">Tipo</th>
              <th className="px-3 py-2">Dominio</th>
              <th className="px-3 py-2">Usuario</th>
              <th className="px-3 py-2">Corporativo</th>
              <th className="px-3 py-2">Contexto</th>
              <th className="px-3 py-2">Vistas</th>
              <th className="px-3 py-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row, idx) => {
              const reglaId = resolveReglaPublicId(row);
              const tenant = primerTenant(row);
              const corp = prop(tenant, 'coporativo');
              const userLabel = resolveRuleUserLabel(row);
              const contexto = Array.isArray(prop(row, 'contextoDefi')) ? lista(prop(row, 'contextoDefi')).map((c) => prop(c, 'contexto') || prop(c, '_id') || c).join(', ') : '-';
              const vistas = Array.isArray(prop(row, 'recurso')) ? lista(prop(row, 'recurso')).map((v) => prop(v, 'name') || prop(v, 'path') || prop(v, '_id') || v).join(', ') : '-';
              const acciones = Array.isArray(prop(row, 'accionesUsu')) ? lista(prop(row, 'accionesUsu')).map((a) => prop(a, 'etiquetas') || prop(a, 'method') || prop(a, '_id') || a).join(', ') : '-';
              return (
                <tr key={reglaId || idx} className="border-t border-border/80">
                  <td className="px-3 py-2">{prop(row, 'securityPlatform') === true ? 'DIOS' : 'TENANT'}</td>
                  <td className="px-3 py-2">{String(prop(row, 'dominioTenatGlobales') || '-')}</td>
                  <td className="px-3 py-2">{userLabel}</td>
                  <td className="px-3 py-2">{String(prop(corp, 'razon_social') || prop(corp, 'titulo') || '-')}</td>
                  <td className="px-3 py-2">{contexto || '-'}</td>
                  <td className="px-3 py-2">{vistas || '-'}</td>
                  <td className="px-3 py-2">{acciones || '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>
    );
};
