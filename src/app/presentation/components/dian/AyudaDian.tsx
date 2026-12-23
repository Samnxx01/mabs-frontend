/**
 * Botones de ayuda DIAN: explican cada estado, código de respuesta, evento y regla (por qué ocurre y cómo corregirla).
 * Solo presentación: el contenido sale del catálogo puro `utils/ayudaDian`.
 * EN: DIAN help buttons (presentation only; content from the pure help catalog).
 */
import { useState } from 'react';
import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AYUDA_CODIGOS_RESPUESTA, AYUDA_ESTADOS_DIAN, AYUDA_EVENTOS_DIAN,
  ayudaReglaDian, extraerReglasDian, type AyudaDian,
} from '@/app/utils/ayudaDian';

/** Cuerpo de una explicación. EN: Help body. */
function CuerpoAyuda({ ayuda }: { ayuda: AyudaDian }) {
  return (
    <div className="space-y-1.5 text-xs">
      <p className="font-semibold text-sm">{ayuda.titulo}</p>
      <p>{ayuda.significado}</p>
      {ayuda.porQue ? <p><span className="font-medium">Por qué: </span>{ayuda.porQue}</p> : null}
      {ayuda.comoCorregir ? <p><span className="font-medium">Cómo corregirlo: </span>{ayuda.comoCorregir}</p> : null}
    </div>
  );
}

/** Botón «?» que abre la explicación; sin ayuda no se muestra. EN: Help popover button. */
export function BotonAyudaDian({ ayuda, etiqueta = 'Ayuda' }: { ayuda: AyudaDian | null; etiqueta?: string }) {
  if (!ayuda) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="h-6 w-6 shrink-0 p-0" aria-label={`${etiqueta}: ${ayuda.titulo}`}>
          <CircleHelp className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="start"><CuerpoAyuda ayuda={ayuda} /></PopoverContent>
    </Popover>
  );
}

/**
 * Lista las reglas de la DIAN de un mensaje (o lista de mensajes), cada una con su efecto y su botón de ayuda.
 * Si el texto no trae reglas, muestra el mensaje tal cual.
 * EN: Lists DIAN rules with their effect and help button.
 */
export function ReglasDianConAyuda({ fuente, className = '' }: { fuente: string | string[] | null | undefined; className?: string }) {
  const reglas = extraerReglasDian(fuente);
  if (!reglas.length) {
    const textos = (Array.isArray(fuente) ? fuente : [fuente]).filter((t): t is string => Boolean(t));
    return textos.length ? <div className={`space-y-1 text-xs text-muted-foreground ${className}`}>{textos.map((t, i) => <p key={i}>{t}</p>)}</div> : null;
  }
  const rechazos = reglas.filter((r) => r.efecto === 'Rechazo').length;
  return (
    <div className={`space-y-1.5 ${className}`}>
      <p className="text-xs text-muted-foreground">
        {rechazos ? `${rechazos} regla(s) de rechazo: impiden la validez de la factura.` : 'Solo notificaciones: no impiden la aceptación, pero conviene corregirlas.'}
      </p>
      <ul className="space-y-1">
        {reglas.map((r, i) => (
          <li key={`${r.codigo}-${i}`} className="flex items-start gap-2 rounded-md border px-2 py-1.5 text-xs">
            <Badge variant={r.efecto === 'Rechazo' ? 'destructive' : 'outline'} className="shrink-0 font-mono">{r.codigo}</Badge>
            <span className="flex-1"><span className="font-medium">{r.efecto}: </span>{r.mensaje}</span>
            <BotonAyudaDian ayuda={ayudaReglaDian(r.codigo, r.mensaje)} etiqueta={`Ayuda de la regla ${r.codigo}`} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Sección del diálogo general. EN: General dialog section. */
function SeccionAyuda({ titulo, entradas }: { titulo: string; entradas: Readonly<Record<string, AyudaDian>> }) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{titulo}</h3>
      <ul className="space-y-2">
        {Object.entries(entradas).map(([clave, ayuda]) => (
          <li key={clave} className="rounded-md border p-2"><CuerpoAyuda ayuda={ayuda} /></li>
        ))}
      </ul>
    </section>
  );
}

/** Botón «Ayuda» con todos los estados, códigos de respuesta y eventos explicados. EN: General DIAN help dialog. */
export function AyudaDianGeneral() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setAbierto(true)}>
        <CircleHelp className="mr-1 h-4 w-4" />Ayuda de estados DIAN
      </Button>
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Estados y respuestas de la DIAN</DialogTitle></DialogHeader>
          <div className="space-y-5">
            <p className="text-xs text-muted-foreground">
              Las reglas de validación aparecen como «Rechazo» (la factura no es válida) o «Notificación» (es válida, pero hay datos
              por corregir). Cada regla listada en una respuesta tiene su propio botón de ayuda.
            </p>
            <SeccionAyuda titulo="Estados de la factura en MABS" entradas={AYUDA_ESTADOS_DIAN} />
            <SeccionAyuda titulo="Códigos de respuesta de la DIAN" entradas={AYUDA_CODIGOS_RESPUESTA} />
            <SeccionAyuda titulo="Eventos del historial" entradas={AYUDA_EVENTOS_DIAN} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
