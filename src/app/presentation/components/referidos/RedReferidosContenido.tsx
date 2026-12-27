import { Clock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TODOS, type useVistaRed } from '@/app/hooks/referidos/useVistaRed';
import type { ResumenRed } from '@/app/services/referidos/redReferidosTipos';
import { dinero } from '@/app/utils/formatoRedReferidos';
import MapaRedReferidos from './MapaRedReferidos';
import NodoReferidoLista from './NodoReferidoLista';

interface Props {
  resumen: ResumenRed;
  red: ReturnType<typeof useVistaRed>;
}

export default function RedReferidosContenido({ resumen, red }: Props) {
  const cifras = [
    ['Referidos en la red', resumen.totalReferidos || 0],
    ['Vouchers', resumen.totalVouchers || 0],
    ['Total generado en esta red', dinero(resumen.totalGenerado || 0)],
    ['Tu ganancia en esta red', dinero(resumen.totalPropio || 0)],
  ] as const;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map(([titulo, valor]) => (
          <div key={titulo} className="rounded-lg bg-muted/40 p-3">
            <p className="text-[10px] text-muted-foreground">{titulo}</p>
            <p className="text-lg font-semibold">{valor}</p>
          </div>
        ))}
      </div>

      {!red.visibles.length ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
          <Clock className="h-4 w-4" /> Aún no tienes referidos registrados.
        </div>
      ) : (
        <>
          <div className="max-w-sm space-y-1">
            <p className="text-sm font-medium">Usuario</p>
            <Select value={red.persona} onValueChange={red.elegirPersona}>
              <SelectTrigger aria-label="Usuario"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todos</SelectItem>
                {red.opciones.map((opcion) => <SelectItem key={opcion.id} value={opcion.id}>{opcion.nombre}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {red.vista === 'mapa' ? (
            <MapaRedReferidos
              mapa={red.mapa}
              lienzo={red.lienzo}
              escala={red.escala}
              onAcercar={red.acercar}
              onAjustar={red.ajustar}
              onElegir={red.elegirPersona}
            />
          ) : (
            <div className="space-y-3">{red.visibles.map((nodo) => <NodoReferidoLista key={nodo.usuario.id} nodo={nodo} />)}</div>
          )}
        </>
      )}
    </>
  );
}
