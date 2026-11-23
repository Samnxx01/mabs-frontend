import React from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';
import type { RouteTreeNode } from '@/app/presentation/pages/admin/hooks/gestionRutasTipos';

type Props = Pick<GestionRutasEstado, 'getRouteType' | 'treeNodes' | 'isTreeModalOpen' | 'setIsTreeModalOpen'>;

/** Sección de la pantalla Gestión de Rutas (ArbolRutasDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function ArbolRutasDialog({ getRouteType, treeNodes, isTreeModalOpen, setIsTreeModalOpen }: Props) {
  const renderTree = (nodes: RouteTreeNode[], level = 0): React.ReactNode => {
    return nodes.map((node) => (
      <div key={node.id} style={{ paddingLeft: `${level * 18}px` }} className="py-1">
        <div className="text-sm">
          <span className="font-semibold">{node.name}</span>
          <span className="text-muted-foreground ml-2">[{getRouteType(node)}]</span>
        </div>
        {node.children.length > 0 ? renderTree(node.children, level + 1) : null}
      </div>
    ));
  };

  return (
    <Dialog open={isTreeModalOpen} onOpenChange={setIsTreeModalOpen}>
      <DialogContent className="sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle>Arbol jerarquico parametrizado</DialogTitle>
          <DialogDescription>
            Vista previa: Suite / Modulo / Formulario
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[420px] overflow-auto rounded-md border p-3">
          {treeNodes.length > 0 ? renderTree(treeNodes) : (
            <p className="text-sm text-muted-foreground">No hay nodos activos para mostrar.</p>
          )}
        </div>
        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto">
          <Button variant="outline" onClick={() => setIsTreeModalOpen(false)}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
