/**
 * Botonera de acciones de un documento (§12.1): cada botón sale de una transición permitida que devolvió la API para
 * el estado y rol actuales. El componente NO conoce estados ni acciones concretas; solo pinta lo que recibe.
 * Las acciones `contable` piden confirmación y bloquean todos los botones hasta la respuesta (sin optimismo).
 * EN: Action buttons rendered from allowed transitions; accounting actions require confirmation.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { TransicionVista } from '@/app/services/compras/devolucionCompraService';

interface Props {
  transiciones: TransicionVista[];
  /** Slug de la acción en curso (o `null`). */
  procesando: string | null;
  onEjecutar: (transicion: TransicionVista, comentario: string) => void;
  /** Muestra el cuadro de comentario opcional. */
  permiteComentario?: boolean;
}

export function AccionesTransicion({ transiciones, procesando, onEjecutar, permiteComentario = true }: Props): React.ReactElement | null {
  const [comentario, setComentario] = useState('');
  const [pendiente, setPendiente] = useState<TransicionVista | null>(null);
  if (!transiciones.length) return <p className="text-sm text-muted-foreground">No hay acciones disponibles para este estado.</p>;

  const disparar = (t: TransicionVista): void => {
    if (t.contable) { setPendiente(t); return; }
    onEjecutar(t, comentario);
  };

  return (
    <div className="space-y-3">
      {permiteComentario ? <Textarea placeholder="Comentario (opcional)" value={comentario} onChange={(e) => setComentario(e.target.value)} rows={2} /> : null}
      <div className="flex flex-wrap gap-2">
        {transiciones.map((t) => (
          <Button
            key={t.slug}
            variant={t.destructiva ? 'destructive' : 'default'}
            disabled={procesando !== null}
            onClick={() => disparar(t)}
            title={`Lleva a ${t.estadoDestinoCodigo}`}
          >
            {procesando === t.slug ? 'Procesando…' : t.etiqueta}
          </Button>
        ))}
      </div>
      {pendiente ? (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-primary/40 bg-primary/5 p-3 text-sm" role="alertdialog">
          <span>
            «{pendiente.etiqueta}» afecta inventario o contabilidad y pasa a {pendiente.estadoDestinoCodigo}. ¿Confirmar?
          </span>
          <Button size="sm" disabled={procesando !== null} onClick={() => { const t = pendiente; setPendiente(null); onEjecutar(t, comentario); }}>Confirmar</Button>
          <Button size="sm" variant="outline" onClick={() => setPendiente(null)}>Cancelar</Button>
        </div>
      ) : null}
    </div>
  );
}
