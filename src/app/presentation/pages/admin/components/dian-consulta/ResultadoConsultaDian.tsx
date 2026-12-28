/**
 * Resultado de una consulta a la DIAN (XML pegado, CUFE o ZipKey) en formato de tarjeta: estado en color, explicación en
 * lenguaje claro, datos clave, CUFE copiable, reglas incumplidas con ayuda y la respuesta técnica plegada.
 * Sin lógica: la interpretación viene de `utils/dian/flujosConsultaDian#interpretarResultadoDian`.
 * EN: Card-style DIAN query result (presentational).
 */
import { AlertTriangle, Check, CheckCircle2, Copy, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { DianConsultaXmlResponse } from '@/app/services/dianService';
import { BotonAyudaDian, ReglasDianConAyuda } from '@/app/presentation/components/dian/AyudaDian';
import { ayudaCodigoRespuestaDian } from '@/app/utils/ayudaDian';
import { ETIQUETA_VIA, interpretarResultadoDian, type ViaConsulta } from '@/app/utils/dian/flujosConsultaDian';
import { RespuestaJson } from './RespuestaJson';
import { useCopiarTemporal } from './hooks/useCopiarTemporal';

interface Props {
  resultado: DianConsultaXmlResponse;
  via: ViaConsulta;
  /** Número de la factura cuando se consultó desde «Mi facturación». */
  numero?: string;
}

const ESTILO = {
  exito: { caja: 'border-success/40 bg-success/5', texto: 'text-success', Icono: CheckCircle2 },
  aviso: { caja: 'border-warning/40 bg-warning/5', texto: 'text-warning', Icono: AlertTriangle },
  error: { caja: 'border-destructive/40 bg-destructive/5', texto: 'text-destructive', Icono: XCircle },
} as const;

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{etiqueta}</p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

export function ResultadoConsultaDian({ resultado, via, numero }: Props) {
  const d = resultado.data;
  const interpretacion = interpretarResultadoDian(d ?? {}, via);
  const estilo = ESTILO[interpretacion.tono];
  const cufe = resultado.cufe || d?.cufe || '';
  const { copied, copiar } = useCopiarTemporal(cufe);
  const mostrarError = Boolean(d?.mensajeError) && d?.mensajeError !== d?.descripcion;

  return (
    <section className={`space-y-4 rounded-lg border p-4 ${estilo.caja}`} aria-live="polite">
      <header className="flex items-start gap-3">
        <estilo.Icono className={`mt-0.5 h-6 w-6 shrink-0 ${estilo.texto}`} />
        <div className="space-y-1">
          <h4 className={`text-base font-semibold ${estilo.texto}`}>{interpretacion.titulo}</h4>
          <p className="text-sm text-muted-foreground">{interpretacion.explicacion}</p>
        </div>
      </header>

      <div className="grid gap-4 rounded-md bg-background/70 p-3 sm:grid-cols-2">
        {numero ? <Dato etiqueta="Factura">{numero}</Dato> : null}
        <Dato etiqueta="Consultado por">{ETIQUETA_VIA[via]}</Dato>
        <Dato etiqueta="Código DIAN">
          <span className="flex items-center gap-1 font-mono">{d?.codigoEstado || '—'}<BotonAyudaDian ayuda={ayudaCodigoRespuestaDian(d?.codigoEstado)} etiqueta="Ayuda del código de respuesta" /></span>
        </Dato>
        <Dato etiqueta="Respuesta DIAN">{d?.descripcion || '—'}</Dato>
        <div className="sm:col-span-2">
          <Dato etiqueta="CUFE">
            <span className="flex items-start gap-2">
              <span className="break-all font-mono text-xs">{cufe || '—'}</span>
              {cufe ? (
                <Button type="button" size="sm" variant="ghost" className="h-6 shrink-0 px-2 text-xs" onClick={copiar}>
                  {copied ? <Check className="mr-1 h-3 w-3" /> : <Copy className="mr-1 h-3 w-3" />}{copied ? 'Copiado' : 'Copiar'}
                </Button>
              ) : null}
            </span>
          </Dato>
        </div>
      </div>

      {mostrarError ? <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive"><strong>Detalle DIAN:</strong> {d?.mensajeError}</p> : null}
      {d?.mensajeError ? <ReglasDianConAyuda fuente={d.mensajeError} /> : null}

      <details className="rounded-md border bg-background/60 px-3 py-2">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground">Ver respuesta técnica (JSON)</summary>
        <RespuestaJson data={resultado} label="Respuesta completa" />
      </details>
    </section>
  );
}
