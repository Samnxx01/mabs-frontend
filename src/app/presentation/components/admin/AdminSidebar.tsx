import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { LayoutDashboard, LogOut, ChevronRight, CircleHelp, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { normalizeRoutePath } from '@/app/services/routePathNormalizer';
import { type AdminSidebarProps } from '@/types/components';
import { useAdminSidebar } from './hooks/useAdminSidebar';
import { DRAWER_WIDTH, AYUDA_HUBS, MenuTreeItem, registeredComponentNames } from './hooks/adminSidebarTipos';

export default function AdminSidebar(props: AdminSidebarProps): React.ReactElement {
  const { mobileOpen, setMobileOpen } = props;
  const {
    navigate,
    location,
    toggleNode,
    expandNode,
    handleLogout,
    handleMobileToggle,
    dynamicTree,
    expandedNodes,
    ayudaHubId,
    setAyudaHubId,
    sidebarLogoUrl,
    filtroMenu,
    setFiltroMenu,
    filtrando,
    resultadosFiltro,
  } = useAdminSidebar(props);

  const renderTreeNode = (node: MenuTreeItem, level = 0): React.ReactElement => {
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;
    const isExpanded = !!expandedNodes[node.id];
    const isActive = normalizeRoutePath(location.pathname) === normalizeRoutePath(node.path);
    const componentName = String(node.component || '').trim();
    const hasRegisteredComponent = componentName ? registeredComponentNames.has(componentName) : false;
    const isNavigable = !!String(node.path || '').trim() && hasRegisteredComponent;

    // Ayuda: solo en hubs de nivel 0 con hijos
    const esHub = level === 0 && hasChildren;
    const ayudaKey = node.label.trim().toLowerCase();
    const ayudaTexto = AYUDA_HUBS[ayudaKey] ?? null;
    const ayudaAbierta = ayudaHubId === node.id;

    const handleClick = (): void => {
      if (hasChildren) expandNode(node.id);
      if (isNavigable) {
        navigate(node.path);
        if (setMobileOpen) setMobileOpen(false);
      }
    };

    const indent = level * 8;

    const rowBase = `
      group flex items-start justify-between gap-2 w-full
      rounded-lg px-2.5 py-2.5 text-sm cursor-pointer
      transition-colors duration-200 select-none mb-0.5
    `;

    const rowStyle = isActive
      ? `${rowBase} bg-primary/10 text-primary font-medium`
      : `${rowBase} text-foreground/85 hover:bg-muted/70 hover:text-foreground`;

    const row = (
      <div
        className={rowStyle}
        style={{ paddingLeft: `${10 + indent}px` }}
        onClick={() => {
          if (hasChildren && !isNavigable) {
            toggleNode(node.id);
          }
        }}
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {level > 0 && (
            <span className="mt-1 flex-shrink-0 w-px h-4 bg-border/60 rounded-full" />
          )}
          <span className={`mt-0.5 flex-shrink-0 transition-colors duration-150 ${isActive ? 'text-primary' : 'text-foreground/60 group-hover:text-foreground'}`}>
            {node.icon}
          </span>
          <span className="min-w-0 flex-1 break-words whitespace-normal text-left text-[13px] leading-5">
            {node.label}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Botón de ayuda — solo en hubs de nivel 0 */}
          {esHub && ayudaTexto && (
            <button
              type="button"
              className={`mt-0.5 rounded p-0.5 transition-colors ${ayudaAbierta ? 'text-primary' : 'text-foreground/30 hover:text-primary'}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setAyudaHubId(ayudaAbierta ? null : node.id);
              }}
              aria-label={`Ayuda sobre ${node.label}`}
            >
              <CircleHelp className="w-3.5 h-3.5" />
            </button>
          )}

          {hasChildren && (
            <span
              className={`mt-0.5 transition-transform duration-200 ${isExpanded ? 'rotate-90' : 'rotate-0'} ${isActive ? 'text-primary' : 'text-foreground/45'}`}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleNode(node.id);
              }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      </div>
    );

    return (
      <div key={node.id}>
        {isNavigable ? (
          <a
            href={node.path}
            onClick={(e) => {
              if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              handleClick();
            }}
            className="block no-underline"
          >
            {row}
          </a>
        ) : (
          row
        )}

        {/* Panel de ayuda colapsable — solo hubs nivel 0 */}
        {esHub && ayudaTexto && ayudaAbierta && (
          <div className="mx-2 mb-1 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-relaxed text-foreground">
            {ayudaTexto}
          </div>
        )}

        {/* Subopciones con transición suave */}
        {hasChildren && (
          <div
            className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-out ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
          >
            <div
              className={`min-h-0 overflow-hidden transition-transform duration-300 ease-out ${isExpanded ? 'translate-y-0' : '-translate-y-1'}`}
            >
              <div className="relative ml-2.5 pl-2.5 border-l border-border/40">
                {node.children.map((child) => (
                  renderTreeNode(child, level + 1)
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };


  // Contenido del sidebar
  const drawerContent = (
    <div className="flex min-h-0 flex-col h-full bg-card overflow-hidden">

      {/* Header */}
      <div className="flex md:hidden items-center gap-2.5 px-4 h-[57px] border-b border-border/50 flex-shrink-0">
        {sidebarLogoUrl ? (
          <ImagenDinamica
            src={sidebarLogoUrl}
            alt="Logo"
            className="h-8 w-8 object-contain rounded-md flex-shrink-0"
          />
        ) : (
          <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <LayoutDashboard className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
        )}
        <span className="font-semibold text-sm text-foreground tracking-tight">MABS Panel</span>
      </div>

      {/* Filtro por nombre y path: con texto lista solo nodos FORMULARIO y SUBFORMULARIO */}
      <div className="px-2 pt-3 flex-shrink-0">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={filtroMenu}
            onChange={(event) => setFiltroMenu(event.target.value)}
            placeholder="Filtrar formularios por nombre o path"
            aria-label="Filtrar formularios por nombre o path"
            className="h-9 pl-8 pr-8 text-[13px]"
          />
          {filtroMenu && (
            <button
              type="button"
              onClick={() => setFiltroMenu('')}
              aria-label="Limpiar filtro"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Navegación */}
      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3 space-y-0.5 scrollbar-thin">
        {filtrando ? (
          resultadosFiltro.length > 0 ? (
            resultadosFiltro.map((node) => (
              <div key={node.id}>
                {renderTreeNode(node)}
                <p className="mb-1 px-3 -mt-0.5 break-all text-[11px] leading-4 text-muted-foreground">{node.path}</p>
              </div>
            ))
          ) : (
            <p role="status" className="px-3 py-2 text-[13px] text-muted-foreground">
              Sin formularios que coincidan con «{filtroMenu.trim()}».
            </p>
          )
        ) : (
          dynamicTree.map((node) => (
            renderTreeNode(node)
          ))
        )}
      </nav>

      {/* Footer — cerrar sesión */}
      <div className="px-2 py-3 border-t border-border/50 flex-shrink-0">
        <button
          onClick={handleLogout}
          className="
            w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg
            text-[13px] text-muted-foreground
            hover:bg-destructive/8 hover:text-destructive
            transition-all duration-150 cursor-pointer
          "
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );


  return (
    <>
      {/* Desktop */}
      <div
        className="hidden md:flex flex-col border-r border-border/50 bg-card"
        style={{
          width: DRAWER_WIDTH,
          minWidth: DRAWER_WIDTH,
          height: 'max(0px, calc(100dvh - var(--admin-bar-h-d, 64px)))',
          marginTop: 'var(--admin-bar-h-d, 64px)',
          position: 'sticky',
          top: 'var(--admin-bar-h-d, 64px)',
          flexShrink: 0,
        }}
      >
        {drawerContent}
      </div>

      {/* Mobile */}
      <Sheet open={mobileOpen} onOpenChange={handleMobileToggle}>
        <SheetContent
          side="left"
          className="p-0 border-r-0"
          style={{ width: DRAWER_WIDTH, minWidth: DRAWER_WIDTH }}
        >
          {drawerContent}
        </SheetContent>
      </Sheet>
    </>
  );

}
