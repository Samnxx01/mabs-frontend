import React from 'react';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';

/** Lee una propiedad de un valor desconocido (devuelve undefined si no es un objeto). */
const prop = (valor: unknown, clave: string): unknown =>
  valor !== null && typeof valor === 'object' ? (valor as Record<string, unknown>)[clave] : undefined;

/** Devuelve el valor como arreglo, o un arreglo vacío si no lo es. */
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

export const GobernanzaActualizarReglaDiosResultado: React.FC = () => {
  const ctx = useParametrosGobernanzaCtx();
  const { result, resultData } = ctx;

    const raw: unknown = resultData['tenant-actualizar-dios-reglas'];
    const payload: unknown = prop(raw, 'data') ? prop(raw, 'data') : raw;
    const sync: unknown = prop(payload, 'sincronizacion');
    const regla: unknown = prop(payload, 'regla');
    const msgRaw = prop(raw, 'msg');
    const respuestaMsg = typeof msgRaw === 'string' ? msgRaw : '';

    if (!sync) {
      return <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/50 p-3 text-xs text-foreground">{result['tenant-actualizar-dios-reglas'] || 'Aun sin respuesta'}</pre>;
    }

    const vistasFaltantes = lista(prop(sync, 'vistasFaltantes'));
    const accionesFaltantes = lista(prop(sync, 'accionesFaltantes'));
    const vistasRegla = lista(prop(regla, 'recurso'));
    const accionesRegla = lista(prop(regla, 'accionesUsu'));

    return (
      <div className="space-y-3">
        {respuestaMsg ? (
          <div className="rounded border border-success/20 bg-success/10 px-3 py-2 text-xs font-medium text-success">{respuestaMsg}</div>
        ) : null}
        <div className="grid gap-2 text-xs md:grid-cols-2">
          <div className="rounded border border-success/20 bg-success/10 p-2">
            Vistas faltantes detectadas: <span className="font-semibold">{Number(prop(sync, 'vistasFaltantesTotal') || 0)}</span>
          </div>
          <div className="rounded border border-success/20 bg-success/10 p-2">
            Acciones faltantes detectadas: <span className="font-semibold">{Number(prop(sync, 'accionesFaltantesTotal') || 0)}</span>
          </div>
          <div className="rounded border border-border bg-muted/50 p-2">
            Vistas extra detectadas: <span className="font-semibold">{Number(prop(sync, 'vistasExtraTotal') || 0)}</span>
          </div>
          <div className="rounded border border-border bg-muted/50 p-2">
            Acciones extra detectadas: <span className="font-semibold">{Number(prop(sync, 'accionesExtraTotal') || 0)}</span>
          </div>
        </div>

        <div className="overflow-auto rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground">
            DataTable - Vistas faltantes detectadas
          </div>
          {!vistasFaltantes.length ? (
            <p className="p-3 text-xs text-muted-foreground">No hay vistas faltantes.</p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Nombre</th>
                  <th className="px-3 py-2">Path</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {vistasFaltantes.map((v: unknown, idx: number) => (
                  <tr key={String(prop(v, 'id') || idx)} className="border-t border-border/80">
                    <td className="px-3 py-2 font-mono">{String(prop(v, 'id') || '-')}</td>
                    <td className="px-3 py-2">{String(prop(v, 'name') || 'Vista')}</td>
                    <td className="px-3 py-2">{String(prop(v, 'path') || '-')}</td>
                    <td className="px-3 py-2">{prop(v, 'estadoRuta') ? 'Activa' : 'Inactiva'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="overflow-auto rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground">
            DataTable - Acciones faltantes detectadas
          </div>
          {!accionesFaltantes.length ? (
            <p className="p-3 text-xs text-muted-foreground">No hay acciones faltantes.</p>
          ) : (
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-muted text-foreground">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Etiqueta</th>
                  <th className="px-3 py-2">Metodo</th>
                  <th className="px-3 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {accionesFaltantes.map((a: unknown, idx: number) => (
                  <tr key={String(prop(a, 'id') || idx)} className="border-t border-border/80">
                    <td className="px-3 py-2 font-mono">{String(prop(a, 'id') || '-')}</td>
                    <td className="px-3 py-2">{String(prop(a, 'etiquetas') || '-')}</td>
                    <td className="px-3 py-2">{String(prop(a, 'method') || '-')}</td>
                    <td className="px-3 py-2">{prop(a, 'estadoAccion') ? 'Activa' : 'Inactiva'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="overflow-auto rounded-lg border border-border bg-card">
          <div className="border-b border-border bg-muted/50 px-3 py-2 text-xs font-semibold text-foreground">
            Regla plataforma tras sincronizar (vistas y acciones en regla)
          </div>
          <div className="grid gap-3 p-3 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-foreground">Vistas en regla ({vistasRegla.length})</p>
              <div className="max-h-36 overflow-auto rounded border border-border">
                <table className="w-full min-w-[320px] text-left text-xs">
                  <thead className="bg-muted text-foreground">
                    <tr>
                      <th className="px-2 py-1.5">Nombre</th>
                      <th className="px-2 py-1.5">Path</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vistasRegla.map((v: unknown, idx: number) => (
                      <tr key={String(prop(v, '_id') || idx)} className="border-t border-border/80">
                        <td className="px-2 py-1.5">{String(prop(v, 'name') || prop(v, '_id') || '-')}</td>
                        <td className="px-2 py-1.5">{String(prop(v, 'path') || '-')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold text-foreground">Acciones en regla ({accionesRegla.length})</p>
              <div className="max-h-36 overflow-auto rounded border border-border">
                <table className="w-full min-w-[320px] text-left text-xs">
                  <thead className="bg-muted text-foreground">
                    <tr>
                      <th className="px-2 py-1.5">Etiqueta</th>
                      <th className="px-2 py-1.5">Metodo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accionesRegla.map((a: unknown, idx: number) => (
                      <tr key={String(prop(a, '_id') || idx)} className="border-t border-border/80">
                        <td className="px-2 py-1.5">{String(prop(a, 'etiquetas') || prop(a, '_id') || '-')}</td>
                        <td className="px-2 py-1.5">{String(prop(a, 'method') || '-')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <pre className="max-h-48 overflow-auto rounded-lg border border-border bg-muted/50 p-3 text-xs text-foreground">
          {JSON.stringify(raw, null, 2)}
        </pre>
      </div>
    );
};
