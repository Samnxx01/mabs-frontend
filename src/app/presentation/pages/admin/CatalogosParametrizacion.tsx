import { useState } from 'react';
import { Library } from 'lucide-react';
import { Button } from '@/components/ui/button';
import CatalogosParametrizacionModal from './components/CatalogosParametrizacionModal';

/**
 * Página de la ruta dinámica "Parámetros de carrito": administra los catálogos dinámicos
 * (estados del carrito, estados de la venta, tipos de descuento, etc.).
 * El nombre del archivo es el que se registra como componente de la ruta.
 */
export default function CatalogosParametrizacion(): React.ReactElement {
  const [abierto, setAbierto] = useState(true);

  return (
    <div className="space-y-4 p-4">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold">
          <Library className="h-5 w-5 text-primary" />
          Parámetros de carrito
        </h1>
        <p className="text-sm text-muted-foreground">
          Catálogos que alimentan los estados del carrito y los estados de la venta.
        </p>
      </div>
      <Button type="button" onClick={() => setAbierto(true)}>Administrar catálogos</Button>
      <CatalogosParametrizacionModal open={abierto} onOpenChange={setAbierto} />
    </div>
  );
}
