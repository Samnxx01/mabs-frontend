import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronDown, ChevronRight, Search, Settings2 } from 'lucide-react';
import { NavItem, SeccionIcono } from '../../ParametrizacionCatologTenantPartes';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Menú lateral del catálogo; secciones, endpoints y colores vienen del backend por el ctx. */
export function CatalogoSidebar({ ctx, onAdministrar }: {
  ctx: ParametrizacionCatologTenantEstado; onAdministrar: () => void;
}): React.ReactElement {
  const {
    secciones, endpoints, tonosMetodo, catalogo, endpointsBySection, toggleSection, selectedEndpoint, setSelectedId,
    search, setSearch, collapsed,
  } = ctx;
  return (
      <aside className="w-72 shrink-0 border-r border-border bg-card text-card-foreground flex flex-col shadow-sm">
        <div className="px-4 py-4 border-b border-border space-y-3">
          <div className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            <span className="font-semibold text-sm">Catalogo Tenant</span>
            <Badge variant="outline" className="ml-auto text-[10px]">{endpoints.length}</Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar endpoint..." className="pl-8 h-9 text-sm" />
          </div>
          {catalogo.puedeGestionar && (
            <Button type="button" size="sm" variant="outline" className="w-full gap-2" onClick={onAdministrar}>
              <Settings2 className="h-4 w-4" />
              Administrar catálogo
            </Button>
          )}
        </div>

        <ScrollArea className="flex-1">
          <nav className="p-3 space-y-0.5">
            {secciones.map((seccion) => {
              const items = endpointsBySection[seccion.id] ?? [];
              const isOpen = !collapsed[seccion.id];
              return (
                <div key={seccion.id}>
                  <button onClick={() => toggleSection(seccion.id)}
                    className="w-full flex items-center justify-between px-2 py-2 rounded-md transition-colors hover:bg-accent hover:text-accent-foreground">
                    <div className="flex items-center gap-2">
                      <SeccionIcono seccion={seccion} />
                      <span className="text-xs font-semibold uppercase tracking-wide text-left">{seccion.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono">{items.length}</span>
                      {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                  {isOpen && (
                    <div className={cn('mt-0.5 mb-2 ml-2 pl-2 border-l border-border space-y-0.5')}>
                      {items.length === 0 && <p className="px-3 py-2 text-xs italic">Sin resultados</p>}
                      {items.map((ep) => (
                        <NavItem key={ep.id} endpoint={ep} tono={tonosMetodo[ep.method]}
                          isActive={selectedEndpoint.id === ep.id} onClick={() => setSelectedId(ep.id)} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </ScrollArea>
      </aside>
  );
}
