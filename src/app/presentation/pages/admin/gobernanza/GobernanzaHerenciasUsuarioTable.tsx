import React from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { TODOS } from '@/app/services/gobernanza/herenciasUsuarioTablaService';
import { TAMANOS_PAGINA, useHerenciasUsuarioTabla } from './hooks/useHerenciasUsuarioTabla';

export const GobernanzaHerenciasUsuarioTable: React.FC = () => {
  const {
    filas, filtradas, visibles, tenants, usuarios,
    tenantSel, setTenantSel, usuarioSel, setUsuarioSel, busqueda, setBusqueda,
    tamano, setTamano, setPagina, totalPaginas, paginaActual, desde,
    abiertas, alternar, limpiarFiltros,
  } = useHerenciasUsuarioTabla();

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
            onClick={limpiarFiltros}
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
