/**
 * Vista de la configuración general de devoluciones (§3.6) con semilla y validación del flujo (§12.3 punto 3).
 * Sin lógica: edita un borrador local de presentación y emite `onGuardar`.
 * EN: General returns configuration view.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { ConfigGeneralDevolucion, ValidacionFlujo } from '@/app/services/compras/catalogosDevolucionService';
import { BannerError, BannerInfo, CampoCheck, CampoInput, CampoSelect, ListaMensajes, SkeletonFilas } from './CompraUi';

interface Props {
  config?: ConfigGeneralDevolucion;
  cargando: boolean;
  guardando: boolean;
  error?: string | null;
  mensaje?: string;
  validacion: ValidacionFlujo | null;
  onGuardar: (v: Partial<ConfigGeneralDevolucion>) => void;
  onSembrar: () => void;
  onValidar: () => void;
}

function Editor({ config, ...p }: Props & { config: ConfigGeneralDevolucion }): React.ReactElement {
  const [v, setV] = useState<ConfigGeneralDevolucion>(config);
  const poner = <K extends keyof ConfigGeneralDevolucion>(k: K, val: ConfigGeneralDevolucion[K]): void => setV((x) => ({ ...x, [k]: val }));
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <CampoCheck etiqueta="Módulo habilitado" valor={v.habilitado} onCambio={(b) => poner('habilitado', b)} />
        <CampoCheck etiqueta="Exigir nota crédito para cerrar" valor={v.exigeNotaCreditoParaCerrar} onCambio={(b) => poner('exigeNotaCreditoParaCerrar', b)} />
        <CampoSelect etiqueta="Método de costo" valor={v.metodoCosto} vacio="Seleccione" opciones={[{ valor: 'COSTO_ORIGEN', etiqueta: 'Costo de origen' }, { valor: 'COSTO_VIGENTE', etiqueta: 'Costo vigente' }]} onCambio={(s) => poner('metodoCosto', (s || 'COSTO_ORIGEN') as ConfigGeneralDevolucion['metodoCosto'])} />
        <CampoInput etiqueta="Días máximos de espera de la nota crédito" tipo="number" valor={v.diasMaxEsperaNotaCredito} onCambio={(s) => poner('diasMaxEsperaNotaCredito', Number(s))} />
        <CampoInput etiqueta="Plazo máximo por defecto (días)" tipo="number" valor={v.plazoMaximoDiasPorDefecto} onCambio={(s) => poner('plazoMaximoDiasPorDefecto', Number(s))} />
        <CampoInput etiqueta="Tolerancia de conciliación NC" tipo="number" valor={v.toleranciaConciliacionNc} onCambio={(s) => poner('toleranciaConciliacionNc', Number(s))} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={p.guardando} onClick={() => p.onGuardar(v)}>{p.guardando ? 'Guardando…' : 'Guardar configuración'}</Button>
        <Button variant="outline" disabled={p.guardando} onClick={p.onSembrar}>Ejecutar semilla</Button>
        <Button variant="outline" onClick={p.onValidar}>Validar flujo</Button>
      </div>
      <BannerError mensaje={p.error} />
      <BannerInfo mensaje={p.mensaje} />
      {p.validacion ? (
        <>
          <BannerInfo tipo={p.validacion.valido ? 'success' : 'warning'} mensaje={p.validacion.valido ? 'El flujo es válido.' : 'El flujo tiene problemas:'} />
          <ListaMensajes mensajes={p.validacion.errores} />
          <ListaMensajes tipo="warning" mensajes={p.validacion.advertencias} />
        </>
      ) : null}
    </div>
  );
}

export function ConfigGeneralDevolucionView(p: Props): React.ReactElement {
  if (p.cargando || !p.config) return p.error ? <BannerError mensaje={p.error} /> : <SkeletonFilas filas={4} />;
  // `key` por contenido: si otra sesión cambia la config, el editor se reinicia con lo nuevo.
  return <Editor key={JSON.stringify(p.config)} {...p} config={p.config} />;
}
