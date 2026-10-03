// @ts-nocheck
import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import { pickArray } from './parametrosGobernanzaPureHelpers';

const TAMANOS_PAGINA = [10, 25, 50];
const TODOS = '__todos__';

const idDe = (ref: any): string => String(ref?._id || ref?.iud || ref?.id || ref || '').trim();
const finDe = (id: string): string => (id.length > 8 ? id.slice(-8) : id);

/**
 * La herencia pertenece al TENANT: se lista una fila por cada usuario del tenant (usuariosTenant).
 * Si el servidor no los trae, se usa el usuario con el que quedó registrada la herencia.
 */
function normalizarFila(row: any, etiquetaTenant: (row: any) => { clave: string; etiqueta: string }) {
  const tenant = etiquetaTenant(row);
  const vistas = (Array.isArray(row?.vistas) ? row.vistas : []).map((v: any) => ({
    id: idDe(v),
    nombre: String(v?.name || v?.path || idDe(v) || '-'),
    ruta: String(v?.path || ''),
  }));
  const acciones = (Array.isArray(row?.acciones) ? row.acciones : [])
    .map((a: any) => String(a?.etiquetas || a?.method || idDe(a) || '').trim())
    .filter(Boolean);

  const destinatarios = Array.isArray(row?.usuariosTenant) && row.usuariosTenant.length
    ? row.usuariosTenant.map((u: any) => ({
        usuarioId: idDe(u),
        correo: String(u?.correo || '').trim(),
        nombre: String(u?.nombre || '').trim(),
        rol: String(u?.rol || '').trim(),
      }))
    : [{
        usuarioId: idDe(row?.usuarioId),
        correo: String(row?.usuarioId?.correo || row?.usuarioId?.email || '').trim(),
        nombre: String(row?.usuarioId?.nombre || row?.usuarioId?.name || '').trim(),
        rol: String(row?.rolId?.rol || row?.rolId?.nombre || '').trim(),
      }];

  return destinatarios.map((d) => ({
    id: `${idDe(row)}:${d.usuarioId || d.correo}`,
    tenantClave: tenant.clave,
    tenantEtiqueta: tenant.etiqueta,
    usuarioId: d.usuarioId,
    usuarioTxt: d.correo || d.nombre || d.usuarioId || 'Sin usuario',
    usuarioNombre: d.correo && d.nombre ? d.nombre : '',
    rol: d.rol || '-',
    vistas,
    acciones,
  }));
}

export const GobernanzaHerenciasUsuarioTable: React.FC = () => {
  const ctx: any = useParametrosGobernanzaCtx();
  const { resultData, getFieldValue, tenantGlobales, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters } = ctx;

  const raw = resultData?.['perm-listar-herencias'] as any;
  const herenciaListarId = String(getFieldValue('perm-listar-herencias', 'herenciaAsociada') || '').trim();

  const etiquetaTenant = useMemo(() => {
    const tgPorId = new Map<string, string>();
    (tenantGlobales || []).forEach((t: any) => {
      const id = idDe(t?.id);
      if (id) tgPorId.set(id, String(t?.label || '').split('|')[0].trim());
    });
    const saPorId = new Map<string, string>();
    [...(tenantSuperAdminsJerarquiaCounters || []), ...(jerarquiaSaCounters || [])].forEach((s: any) => {
      const id = idDe(s?.id || s?.tenantSuperAdminId);
      if (!id) return;
      const label = String(s?.label || s?.codigoJerarquia || '').trim();
      if (label && !saPorId.has(id)) saPorId.set(id, label);
    });
    return (row: any) => {
      const tg = idDe(row?.tenantGlobal);
      if (tg) {
        const nombre = tgPorId.get(tg) || String(row?.tenantGlobal?.codigoJerarquia || '') || `TG …${finDe(tg)}`;
        return { clave: `tg:${tg}`, etiqueta: `TG · ${nombre}` };
      }
      const sa = idDe(row?.tenantSuperTenant);
      if (sa) {
        const larga = saPorId.get(sa) || `SA …${finDe(sa)}`;
        // Quita el ruido técnico de la etiqueta del catálogo (seq, rama padre, sufijo de id).
        const corta = larga.split('·').map((x) => x.trim())
          .filter((x) => x && !/^seq/i.test(x) && !/^rama/i.test(x) && !/^…?[0-9a-f]{6,}$/i.test(x)).join(' · ');
        return { clave: `sa:${sa}`, etiqueta: corta || larga };
      }
      return { clave: 'sin-tenant', etiqueta: 'Sin tenant' };
    };
  }, [tenantGlobales, tenantSuperAdminsJerarquiaCounters, jerarquiaSaCounters]);

  const filas = useMemo(() => {
    let rows = pickArray(raw, ['herencias', 'data', 'items']);
    if (herenciaListarId) {
      rows = rows.filter((row: any) => idDe(row) === herenciaListarId);
    }
    return rows.flatMap((row: any) => normalizarFila(row, etiquetaTenant));
  }, [raw, herenciaListarId, etiquetaTenant]);

  const [tenantSel, setTenantSel] = useState(TODOS);
  const [usuarioSel, setUsuarioSel] = useState(TODOS);
  const [busqueda, setBusqueda] = useState('');
  const [tamano, setTamano] = useState(TAMANOS_PAGINA[0]);
  const [pagina, setPagina] = useState(1);
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set());

  const tenants = useMemo(() => {
    const m = new Map<string, string>();
    filas.forEach((f) => m.set(f.tenantClave, f.tenantEtiqueta));
    return [...m].map(([clave, etiqueta]) => ({ clave, etiqueta })).sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));
  }, [filas]);

  // Los usuarios ofrecidos dependen del tenant elegido.
  const usuarios = useMemo(() => {
    const m = new Map<string, string>();
    filas
      .filter((f) => tenantSel === TODOS || f.tenantClave === tenantSel)
      .forEach((f) => m.set(f.usuarioId || f.usuarioTxt, f.usuarioTxt));
    return [...m].map(([clave, etiqueta]) => ({ clave, etiqueta })).sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));
  }, [filas, tenantSel]);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return filas.filter((f) => {
      if (tenantSel !== TODOS && f.tenantClave !== tenantSel) return false;
      if (usuarioSel !== TODOS && (f.usuarioId || f.usuarioTxt) !== usuarioSel) return false;
      if (!q) return true;
      const texto = `${f.usuarioTxt} ${f.usuarioNombre} ${f.rol} ${f.tenantEtiqueta} ${f.acciones.join(' ')} ${f.vistas.map((v) => `${v.nombre} ${v.ruta}`).join(' ')}`;
      return texto.toLowerCase().includes(q);
    });
  }, [filas, tenantSel, usuarioSel, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / tamano));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = (paginaActual - 1) * tamano;
  const visibles = filtradas.slice(desde, desde + tamano);

  // Cualquier cambio de filtro, tamaño o resultado vuelve a la primera página.
  useEffect(() => { setPagina(1); }, [tenantSel, usuarioSel, busqueda, tamano, filas.length]);
  useEffect(() => { setUsuarioSel(TODOS); }, [tenantSel]);
  useEffect(() => {
    if (tenantSel !== TODOS && !tenants.some((t) => t.clave === tenantSel)) setTenantSel(TODOS);
  }, [tenants, tenantSel]);

  const alternar = (id: string) =>
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  const claseSelect = 'h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground';

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-end gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Tenant</label>
            <select className={`${claseSelect} w-full`} value={tenantSel} onChange={(e) => setTenantSel(e.target.value)}>
              <option value={TODOS}>Todos los tenants ({tenants.length})</option>
              {tenants.map((t) => <option key={t.clave} value={t.clave}>{t.etiqueta}</option>)}
            </select>
          </div>
          <div className="min-w-[200px] flex-1">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Usuario asociado</label>
            <select className={`${claseSelect} w-full`} value={usuarioSel} onChange={(e) => setUsuarioSel(e.target.value)}>
              <option value={TODOS}>Todos los usuarios ({usuarios.length})</option>
              {usuarios.map((u) => <option key={u.clave} value={u.clave}>{u.etiqueta}</option>)}
            </select>
          </div>
          <div className="min-w-[200px] flex-[2]">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Buscar</label>
            <input
              className={`${claseSelect} w-full`}
              placeholder="Usuario, vista, ruta, acción o rol"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => { setTenantSel(TODOS); setUsuarioSel(TODOS); setBusqueda(''); }}
          >
            Limpiar filtros
          </Button>
        </div>

        <div className="overflow-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="w-10 px-3 py-2" />
                <th className="px-3 py-2">Tenant</th>
                <th className="px-3 py-2">Usuario asociado</th>
                <th className="px-3 py-2">Rol</th>
                <th className="px-3 py-2 text-right">Vistas</th>
                <th className="px-3 py-2">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.length ? visibles.flatMap((f) => {
                const abierta = abiertas.has(f.id);
                return [
                  <tr key={f.id} className="border-t border-border/80 align-top">
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        aria-label={abierta ? 'Ocultar vistas' : 'Ver vistas'}
                        className="rounded p-1 text-muted-foreground hover:bg-muted"
                        onClick={() => alternar(f.id)}
                      >
                        {abierta ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </td>
                    <td className="px-3 py-2">{f.tenantEtiqueta}</td>
                    <td className="px-3 py-2">
                      {f.usuarioTxt}
                      {f.usuarioNombre ? <span className="block text-xs text-muted-foreground">{f.usuarioNombre}</span> : null}
                    </td>
                    <td className="px-3 py-2">{f.rol}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{f.vistas.length}</td>
                    <td className="px-3 py-2">{f.acciones.length ? f.acciones.join(', ') : '-'}</td>
                  </tr>,
                  abierta ? (
                    <tr key={`${f.id}-vistas`} className="border-t border-border/60 bg-muted/20">
                      <td />
                      <td className="px-3 py-2" colSpan={5}>
                        <ul className="max-h-64 space-y-1 overflow-y-auto pr-1 text-xs">
                          {f.vistas.length ? f.vistas.map((v) => (
                            <li key={v.id || v.ruta} className="flex flex-wrap gap-x-2">
                              <span className="font-medium text-foreground">{v.nombre}</span>
                              <span className="text-muted-foreground">{v.ruta}</span>
                            </li>
                          )) : <li className="text-muted-foreground">Sin vistas parametrizadas.</li>}
                        </ul>
                      </td>
                    </tr>
                  ) : null,
                ];
              }) : (
                <tr className="border-t border-border/80">
                  <td className="px-3 py-4 text-muted-foreground" colSpan={6}>
                    {filas.length ? 'Ninguna herencia coincide con los filtros.' : 'Sin herencias para el contexto actual.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
          <span>
            {filtradas.length
              ? `Mostrando ${desde + 1}–${Math.min(desde + tamano, filtradas.length)} de ${filtradas.length}`
              : 'Sin resultados'}
          </span>
          <div className="flex items-center gap-2">
            <label htmlFor="herencias-tamano">Filas</label>
            <select id="herencias-tamano" className={claseSelect} value={tamano} onChange={(e) => setTamano(Number(e.target.value))}>
              {TAMANOS_PAGINA.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <Button type="button" size="sm" variant="outline" disabled={paginaActual <= 1} onClick={() => setPagina(paginaActual - 1)}>
              Anterior
            </Button>
            <span className="tabular-nums">Página {paginaActual} de {totalPaginas}</span>
            <Button type="button" size="sm" variant="outline" disabled={paginaActual >= totalPaginas} onClick={() => setPagina(paginaActual + 1)}>
              Siguiente
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
