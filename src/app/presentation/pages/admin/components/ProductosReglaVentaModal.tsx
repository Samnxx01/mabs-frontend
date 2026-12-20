import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { type PipelineBProductoConfigurado } from '@/app/services/pipelineBComisionService';
import { TablaProductosConfigurados } from '../DashboardPipelineBComisionPartes';

/**
 * Botón de la barra superior de Comisiones Pipeline B que abre, en un modal,
 * los productos con regla de venta parametrizada. Solo presentación: las filas llegan del tablero.
 */
export default function ProductosReglaVentaModal({ filas, cargando }: {
  filas: PipelineBProductoConfigurado[];
  cargando: boolean;
}): React.ReactElement {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button type="button" className="gap-2 bg-info text-button-foreground hover:bg-info" onClick={() => setAbierto(true)}>
        <CheckCircle2 className="h-4 w-4" />
        Productos con regla
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent
          className="sm:max-w-5xl"
          ayuda={<p>Lista los productos habilitados para generar comisión y el porcentaje configurado. Puedes filtrar por SKU.</p>}
        >
          <DialogHeader>
            <DialogTitle>Productos con regla de venta parametrizada</DialogTitle>
            <DialogDescription>productoVentaRelaciones activas, regla de venta y porcentaje configurado.</DialogDescription>
          </DialogHeader>
          {cargando
            ? <Precarga variante="seccion" mensaje="Cargando productos" />
            : <TablaProductosConfigurados filas={filas} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
