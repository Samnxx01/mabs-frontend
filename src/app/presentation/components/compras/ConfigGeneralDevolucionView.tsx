/**
 * Vista de la configuración general de devoluciones (§3.6) con semilla y validación del flujo (§12.3 punto 3).
 * Sin lógica: edita un borrador local de presentación y emite `onGuardar`.
 * EN: General returns configuration view.
 */
import { useEditorConfigGeneralDevolucion } from '@/app/hooks/compras/useEditorConfigGeneralDevolucion';
import { Button } from '@/components/ui/button';
import type { ConfigGeneralDevolucion, ValidacionFlujo } from '@/app/services/compras/catalogosDevolucionService';
import { BannerError, BannerInfo, Campo, CampoCheck, CampoInput, CampoSelect, ListaMensajes, SkeletonFilas } from './CompraUi';
import { SelectorRoles } from './NivelesAprobacionEditor';

interface Props {
  config?: ConfigGeneralDevolucion;
  cargando: boolean;
  guardando: boolean;
  error?: string | null;
  mensaje?: string;
  validacion: ValidacionFlujo | null;
  onGuardar: (v: Partial<ConfigGeneralDevolucion>) => Promise<boolean>;
  onSembrar: () => void;
  onNormalizarOrden: () => void;
  onValidar: () => void;
  /** Roles elegibles como aprobador por defecto. */
  roles: Array<{ valor: string; etiqueta: string }>;
  cargandoRoles?: boolean;
  errorRoles?: string | null;
}

function Editor({ config, ...p }: Props & { config: ConfigGeneralDevolucion }): React.ReactElement {
  const { valores: v, guardar, cambiarHabilitado, cambiarExigeNota, cambiarMetodo, cambiarDiasEspera,
    cambiarPlazo, cambiarTolerancia, alternarRolAprobador } = useEditorConfigGeneralDevolucion({ config, onGuardar: p.onGuardar });
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2">
        <CampoCheck etiqueta="Módulo habilitado" valor={v.habilitado} onCambio={cambiarHabilitado} />
        <CampoCheck etiqueta="Exigir nota crédito para cerrar" valor={v.exigeNotaCreditoParaCerrar} onCambio={cambiarExigeNota} />
        <CampoSelect etiqueta="Método de costo" valor={v.metodoCosto} vacio="Seleccione" opciones={[{ valor: 'COSTO_ORIGEN', etiqueta: 'Costo de origen' }, { valor: 'COSTO_VIGENTE', etiqueta: 'Costo vigente' }]} onCambio={cambiarMetodo} />
        <CampoInput etiqueta="Días máximos de espera de la nota crédito" tipo="number" valor={v.diasMaxEsperaNotaCredito} onCambio={cambiarDiasEspera} />
        <CampoInput etiqueta="Plazo máximo por defecto (días)" tipo="number" valor={v.plazoMaximoDiasPorDefecto} onCambio={cambiarPlazo} />
        <CampoInput etiqueta="Tolerancia de conciliación NC" tipo="number" valor={v.toleranciaConciliacionNc} onCambio={cambiarTolerancia} />
      </div>
      <Campo etiqueta="Rol aprobador por defecto" ayuda="Aprueba las devoluciones cuando ninguna regla de aprobación aplica al monto. Queda fijado en cada devolución al enviarla.">
        <SelectorRoles roles={p.roles} seleccionados={v.rolAprobadorPorDefectoIds ?? []} cargando={p.cargandoRoles} error={p.errorRoles} onAlternar={alternarRolAprobador} />
      </Campo>
      <div className="flex flex-wrap gap-2">
        <Button disabled={p.guardando} onClick={() => void guardar()}>{p.guardando ? 'Guardando…' : 'Guardar configuración'}</Button>
        <Button variant="outline" disabled={p.guardando} onClick={p.onSembrar}>Ejecutar semilla</Button>
        <Button variant="outline" disabled={p.guardando} onClick={p.onNormalizarOrden}>Actualizar órdenes existentes</Button>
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
  // El hook conserva el borrador ante invalidaciones remotas.
  return <Editor {...p} config={p.config} />;
}
