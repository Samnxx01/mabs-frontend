import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useConfiguracionDiagnostico } from './hooks/useConfiguracionDiagnostico';

interface Props {
  /** Dentro de otra pantalla (Estado del sistema) no se muestra nada a quien no puede editar. */
  ocultarSinPermiso?: boolean;
}

/** Configuración de los dominios del diagnóstico. Sirve como bloque de otra pantalla o como componente de una ruta. */
export default function ({ ocultarSinPermiso = false }: Props): React.ReactElement | null {
  const { user, configuracion, valores, guardando, error, aviso, cambiar, guardar } = useConfiguracionDiagnostico();
  if (!user || (configuracion && !configuracion.puedeEditar)) {
    // Como página propia no puede quedar en blanco: se explica por qué no hay nada que editar.
    return ocultarSinPermiso ? null : <p role="status" className="p-4 text-sm text-muted-foreground">No tienes permiso para configurar el diagnóstico.</p>;
  }
  if (!configuracion) return error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null;
  return <Card>
    <CardHeader><CardTitle className="text-base">Configuración del diagnóstico</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">Selecciona los dominios que se comparan en el diagnóstico. Las opciones corresponden a registros activos de apisdominios.</p>
      <div className="space-y-2">
        <label htmlFor="diagnostico-entorno" className="block text-sm font-medium">Entorno del diagnóstico</label>
        <select id="diagnostico-entorno" value={valores.entorno || 'AUTO'} disabled={guardando}
          onChange={e => cambiar({ entorno: e.target.value })}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
          <option value="AUTO">Detectar automáticamente</option><option value="LOCAL">Local</option>
          <option value="QA">QA / Pruebas</option><option value="PRODUCCION">Producción</option>
        </select>
        <p className="text-xs text-muted-foreground">Entorno actual: {configuracion.efectivo?.entorno}. Esta selección solo afecta al diagnóstico.</p>
      </div>
      {(['backend', 'frontend'] as const).map(tipo => {
        const opciones = configuracion.opciones?.[tipo] || [];
        return <div key={tipo} className="space-y-2">
          <label htmlFor={`diagnostico-${tipo}`} className="block text-sm font-medium">{tipo === 'backend' ? 'Backend' : 'Frontend'}</label>
          <select id={`diagnostico-${tipo}`} value={valores[tipo]} disabled={guardando}
            onChange={e => cambiar({ [tipo]: e.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="">Usar variables de entorno</option>
            {valores[tipo] && !opciones.includes(valores[tipo]) && <option value={valores[tipo]} disabled>{valores[tipo]} (ya no está activo)</option>}
            {opciones.map(url => <option key={url} value={url}>{url}</option>)}
          </select>
          <p className="text-xs text-muted-foreground break-all">Diagnóstico actual: {configuracion.efectivo?.[tipo]?.join(', ') || 'Sin configurar'}</p>
          {!opciones.length && <p className="text-xs text-muted-foreground">Registra un dominio activo con etiqueta MABS-{tipo} para seleccionarlo aquí.</p>}
        </div>;
      })}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={valores.ofuscarErrores} disabled={guardando}
          onChange={e => cambiar({ ofuscarErrores: e.target.checked })} />
        <span>Ocultar detalles técnicos de los errores internos del backend
          <span className="block text-xs text-muted-foreground">Activado por defecto. Al desactivarlo, las respuestas de error pueden mostrar la información técnica que entrega el servidor.</span>
        </span>
      </label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {aviso && <p role="status" className="text-sm">{aviso}</p>}
      <Button onClick={() => void guardar()} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar configuración'}</Button>
    </CardContent>
  </Card>;
}
