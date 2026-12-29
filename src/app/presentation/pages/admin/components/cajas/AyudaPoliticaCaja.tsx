/**
 * Botón «Ayuda» del formulario de política de caja. Muestra lo que hace el sistema con la pestaña abierta (o con todas)
 * y si la regla ya se exige en el POS o solo en el simulador. Reemplaza la ayuda genérica del diálogo: el `id` con
 * «ayuda» hace que `DialogContent` no agregue la suya. Solo presentación; el contenido vive en `contenidoAyudaPoliticaCaja.ts`.
 * EN: Context help of the cash policy form (presentation only).
 */
import React from 'react';
import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AYUDA_POLITICA_CAJA, ETIQUETA_APLICACION, type AplicacionRegla, type AyudaSeccionCaja } from './contenidoAyudaPoliticaCaja';

const COLOR_APLICACION: Record<AplicacionRegla, string> = {
  APLICA: 'border-success/40 bg-success/10 text-success',
  PARCIAL: 'border-warning/40 bg-warning/10 text-warning',
  SIMULADOR: 'border-muted-foreground/30 bg-muted text-muted-foreground',
};

function Seccion({ ayuda }: { ayuda: AyudaSeccionCaja }) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-medium">{ayuda.titulo}</p>
        <span className={`rounded-full border px-2 py-0.5 text-[11px] ${COLOR_APLICACION[ayuda.aplicacion]}`}>{ETIQUETA_APLICACION[ayuda.aplicacion]}</span>
      </div>
      <p className="text-muted-foreground">{ayuda.resumen}</p>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        {ayuda.puntos.map((p) => <li key={p}>{p}</li>)}
      </ul>
    </div>
  );
}

export default function AyudaPoliticaCaja({ id, pestana, pestanas, etiquetas }: {
  id: string;
  /** Pestaña abierta. */
  pestana: string;
  /** Todas las pestañas, en el orden del formulario. */
  pestanas: string[];
  /** Etiqueta de las pestañas que vienen del catálogo, para las que no tengan ayuda escrita. */
  etiquetas: Record<string, string>;
}) {
  const [abierta, setAbierta] = React.useState(false);
  const [todas, setTodas] = React.useState(false);
  const ayudaDe = (codigo: string): AyudaSeccionCaja => AYUDA_POLITICA_CAJA[codigo] ?? {
    titulo: etiquetas[codigo] ?? codigo, aplicacion: 'SIMULADOR', resumen: 'Esta sección aún no tiene ayuda detallada.', puntos: [],
  };
  const visibles = todas ? pestanas : [pestana];
  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Button id={id} type="button" size="sm" variant="outline" className="h-7 gap-1 px-2 text-xs" aria-expanded={abierta}
          aria-label="Ayuda: política de caja" title="Ayuda: política de caja" onClick={() => setAbierta((v) => !v)}>
          <CircleHelp className="h-3.5 w-3.5" />Ayuda
        </Button>
      </div>
      {abierta ? (
        <div className="max-h-80 space-y-3 overflow-y-auto rounded-md border border-info/30 bg-info/10 p-3 text-left text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">{todas ? 'Ayuda: todas las secciones' : 'Ayuda: esta pestaña'}</p>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setTodas((v) => !v)}>
              {todas ? 'Ver solo esta pestaña' : 'Ver todas las secciones'}
            </Button>
          </div>
          {visibles.map((codigo) => <Seccion key={codigo} ayuda={ayudaDe(codigo)} />)}
          <p className="text-xs text-muted-foreground">Use la pestaña «Simulador» de la parametrización para probar una política sin afectar el POS.</p>
        </div>
      ) : null}
    </div>
  );
}
