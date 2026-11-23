import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronDown, ChevronRight, Search, Settings2 } from 'lucide-react';
import { SECTION_COLOR, SECTION_LABEL, SECTIONS, ENDPOINTS } from '../../parametrizacionCatologTenantDatos';
import { SECTION_ICON, NavItem } from '../../ParametrizacionCatologTenantPartes';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

/** Sección de catálogo base del tenant (CatalogoSidebar); solo pinta con el ctx que le entrega `useParametrizacionCatologTenant`. */
export function CatalogoSidebar({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const { endpointsBySection, toggleSection, selectedId, setSelectedId, search, setSearch, collapsed } = ctx;
  return (
      <aside className="w-72 shrink-0 border-r bg-card flex flex-col shadow-sm">
        <div className="px-4 py-4 border-b space-y-3">
          <div className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-destructive" />
            <span className="font-semibold text-foreground text-sm">Catalogo Tenant</span>
            <Badge variant="outline" className="ml-auto text-[10px]">{ENDPOINTS.length}</Badge>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar endpoint..." className="pl-8 h-9 text-sm" />
          </div>
        </div>

        <ScrollArea className="flex-1">
          <nav className="p-3 space-y-0.5">
            {SECTIONS.map((section) => {
              const items = endpointsBySection[section];
              const isOpen = !collapsed[section];
              return (
                <div key={section}>
                  <button onClick={() => toggleSection(section)}
                    className="w-full flex items-center justify-between px-2 py-2 rounded-md hover:bg-muted transition-colors">
                    <div className="flex items-center gap-2">
                      <span className={cn('shrink-0', SECTION_COLOR[section])}>{SECTION_ICON[section]}</span>
                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                        {SECTION_LABEL[section]}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground font-mono">{items.length}</span>
                      <span className="text-muted-foreground">
                        {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                  </button>
                  {isOpen && (
                    <div className="mt-0.5 mb-2 ml-2 pl-2 border-l border-slate-100 space-y-0.5">
                      {items.length === 0 && (
                        <p className="px-3 py-2 text-xs text-muted-foreground italic">Sin resultados</p>
                      )}
                      {items.map((ep) => (
                        <NavItem key={ep.id} endpoint={ep} isActive={selectedId === ep.id}
                          onClick={() => setSelectedId(ep.id)} />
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
