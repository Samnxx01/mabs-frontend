import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function CheckoutCarritoVacio({ onVerProductos }: { onVerProductos: () => void }) {
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      <Card>
        <CardContent className="space-y-4 py-10 text-center" role="status">
          <h1 className="text-2xl font-bold">Transacción cancelada</h1>
          <p>El carrito no tiene ítems. Agrega productos para iniciar una nueva compra.</p>
          <Button type="button" onClick={onVerProductos}>Ver productos</Button>
        </CardContent>
      </Card>
    </div>
  );
}
