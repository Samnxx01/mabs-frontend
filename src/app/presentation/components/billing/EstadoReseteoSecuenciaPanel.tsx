/**
 * Panel de presentación del estado de reseteo de una secuencia de venta:
 * - Factura electrónica: lo registrado en DIAN en Sandbox (habilitación) y en Producción (resolución enlazada,
 *   facturas registradas/aceptadas y el ciclo del ambiente activo).
 * - Selector del ambiente DIAN de la secuencia (Sandbox, Producción o seguir la Configuración DIAN activa) y aviso
 *   cuando no coincide con la configuración activa.
 * - Motivo por el que el reseteo está bloqueado, si lo está.
 * - Historial de reseteos (ciclo, fecha, quién —solo nombre—, contador anterior y emisiones archivadas).
 * Sin lógica: recibe el estado ya mapeado por `utils/billing/estadoReseteoSecuencia`.
 * EN: Presentational panel for a sales sequence reset status.
 */
import {
  avisoAmbienteSecuencia, opcionesAmbienteSecuencia, textoCiclo, ETIQUETA_AMBIENTE, type EstadoReseteoSecuencia, type OpcionAmbienteSecuencia,
} from '@/app/utils/billing/estadoReseteoSecuencia';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

interface Props {
  estado: EstadoReseteoSecuencia | null;
  cargando: boolean;
  error: string | null;
  /** Si llega, se muestra el selector del ambiente DIAN de la secuencia. */
  onCambiarAmbiente?: (valor: OpcionAmbienteSecuencia) => void;
  guardandoAmbiente?: boolean;
  errorAmbiente?: string | null;
}

export function EstadoReseteoSecuenciaPanel({ estado, cargando, error, onCambiarAmbiente, guardandoAmbiente = false, errorAmbiente = null }: Props): React.ReactElement | null {
  if (error) return <p className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-xs text-destructive">{error}</p>;
  if (!estado) return cargando ? <p className="text-xs text-muted-foreground">Cargando estado del reseteo…</p> : null;
  const aviso = avisoAmbienteSecuencia(estado);
  return (
    <div className="space-y-3">
      {estado.esFacturaElectronica && onCambiarAmbiente ? (
        <div className="space-y-1 rounded-md border border-border px-3 py-2 text-xs">
          <label htmlFor="ambiente-dian-secuencia" className="font-semibold text-foreground">Ambiente DIAN de esta secuencia</label>
          <select
            id="ambiente-dian-secuencia"
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs md:w-auto"
            value={estado.ambienteSecuencia ?? ''}
            disabled={guardandoAmbiente || cargando}
            onChange={(e) => onCambiarAmbiente(e.target.value as OpcionAmbienteSecuencia)}
          >
            {opcionesAmbienteSecuencia(estado.ambienteConfiguracion).map((o) => <option key={o.valor || 'sigue'} value={o.valor}>{o.etiqueta}</option>)}
          </select>
          <p className="text-muted-foreground">
            {guardandoAmbiente ? 'Guardando…' : 'El ciclo y el reseteo se evalúan con este ambiente. La firma y el envío usan siempre la Configuración DIAN activa.'}
          </p>
          {errorAmbiente ? <p className="text-destructive">{errorAmbiente}</p> : null}
          {aviso ? <p className="rounded-md border border-warning/40 bg-warning/10 px-2 py-1 text-warning-foreground" role="status">{aviso}</p> : null}
        </div>
      ) : null}
      {estado.esFacturaElectronica ? (
        <div className="grid gap-2 md:grid-cols-2">
          {estado.ambientes.map((a) => (
            <div key={a.ambiente} className={`rounded-md border px-3 py-2 text-xs ${a.activo ? 'border-primary/60 bg-primary/5' : 'border-border bg-muted/20'}`}>
              <p className="flex items-center justify-between font-semibold text-foreground">
                {a.etiqueta}
                <span className="font-normal text-muted-foreground">{a.activo ? (estado.ambienteSecuencia ? 'Ambiente de la secuencia' : 'Ambiente activo') : (a.configurado ? 'Configurado' : 'Sin configurar')}</span>
              </p>
              {a.resolucion ? (
                <p className="mt-1">
                  Resolución <span className="font-mono text-foreground">{a.resolucion.numeroResolucion}</span>
                  {' · '}Prefijo <span className="font-mono text-foreground">{a.resolucion.prefijo || '—'}</span>
                  {' · '}Rango <span className="font-mono text-foreground">{a.resolucion.rangoDesde}–{a.resolucion.rangoHasta}</span>
                  {a.resolucion.vigenciaHasta ? <>{' · '}Vence {formatearFechaHoraColombia(a.resolucion.vigenciaHasta)}</> : null}
                </p>
              ) : null}
              <p className="mt-1">
                Facturas registradas: <span className="font-mono text-foreground">{a.facturas.registradas}</span>
                {' · '}Aceptadas: <span className="font-mono text-foreground">{a.facturas.aceptadas}</span>
                {a.facturas.ultimoNumero ? <>{' · '}Última: <span className="font-mono text-foreground">{a.facturas.ultimoNumero}</span></> : null}
              </p>
              <p className="mt-1 text-muted-foreground">{textoCiclo(a)}</p>
            </div>
          ))}
        </div>
      ) : null}
      {!estado.reseteoPermitido && estado.motivoBloqueo ? (
        <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning-foreground" role="status">
          Reseteo bloqueado: {estado.motivoBloqueo}
        </p>
      ) : null}
      <div className="rounded-md border border-border px-3 py-2 text-xs">
        <p className="font-semibold text-foreground">Historial de reseteos</p>
        {estado.historial.length === 0 ? <p className="mt-1 text-muted-foreground">Esta secuencia no se ha reseteado.</p> : (
          <ul className="mt-1 space-y-1">
            {estado.historial.map((h) => (
              <li key={h.ciclo}>
                Ciclo {h.ciclo} · {h.fecha ? formatearFechaHoraColombia(h.fecha) : '—'} · por {h.usuario}
                {' · '}iba en {h.contadorAnterior} · {h.archivadas} emisiones archivadas
                {h.origen === 'LOTE' ? ' · reseteo de todas' : ''}
                {h.ambiente ? ` · ${ETIQUETA_AMBIENTE[h.ambiente]}` : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
