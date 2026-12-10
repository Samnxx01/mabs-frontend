import React, { useState } from 'react';
import { mensajeVisible } from '@/app/modules/parametrizacion-sistema/utils/mensajeError';
import { Loader2, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { TarjetaSincronizacion } from '@/app/modules/claves-sistema/components/TarjetaSincronizacion';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useDominiosParametros } from '../hooks/useDominiosParametros';
import { PREFIJO_PARAMETRO, esParametro, type Dominio } from '../types/parametrizacion.types';
import { useConfirmacion } from './DialogoConfirmacion';
import { FormularioDominio } from './FormularioDominio';
import { ValorEnmascarado } from './ValorEnmascarado';

export type VistaDominios = 'parametros' | 'dominios';

const avisar = async (accion: () => Promise<unknown>, exito: string) => {
  try {
    await accion();
    toast.success(exito);
  } catch (e) {
    toast.error(mensajeVisible(e, 'No se pudo completar la operación.'));
  }
};

/** Dominios del tenant y URLs parametrizadas (apisdominios): alta, edición, activación y borrado. */
export function PanelDominios({ vista }: { vista: VistaDominios }): React.ReactElement {
  const vm = useDominiosParametros();
  const confirmacion = useConfirmacion();
  const [busqueda, setBusqueda] = useState('');

  const texto = busqueda.trim().toLowerCase();
  const coincide = (...valores: unknown[]) => !texto || valores.some((v) => String(v ?? '').toLowerCase().includes(texto));

  const parametros = vm.dominios.filter(esParametro);
  const etiquetaDe = (fila: Dominio) => String(fila.etiquetas ?? '').trim().toUpperCase();
  // El catálogo lo entrega el backend a quien tiene alcance; sin él solo se ven las filas existentes.
  const catalogo = (vm.sincronizacion.estado?.parametros ?? []).map((nombre) => `${PREFIJO_PARAMETRO}${nombre}`);
  const sinFila = catalogo.filter((etiqueta) => !parametros.some((fila) => etiquetaDe(fila) === etiqueta));
  const filas = vm.dominios.filter((fila) =>
    esParametro(fila) === (vista === 'parametros') && coincide(fila.etiquetas, fila.dominio, fila.proovedor));

  const sincronizar = () => confirmacion.pedir({
    titulo: 'Sincronizar URLs desde el .env',
    descripcion: `Se copiarán ${vm.sincronizacion.estado?.pendientes.length ?? 0} URL(s) a apisdominios. Las ya parametrizadas no se tocan.`,
    elementos: vm.sincronizacion.estado?.pendientes,
    aviso: 'Quedan inactivas hasta que las actives. Repetirla es exclusivo del DIOS raíz.',
    textoConfirmar: 'Sincronizar',
    accion: () => avisar(async () => {
      await vm.sincronizacion.sincronizar();
      await vm.recargar();
    }, 'URLs sincronizadas. Quedan inactivas hasta que las actives.'),
  });

  const eliminar = (fila: Dominio) => confirmacion.pedir({
    titulo: 'Eliminar registro',
    descripcion: 'Según tu alcance, el registro se borra o se desactiva.',
    elementos: [String(fila.etiquetas ?? '-')],
    textoConfirmar: 'Eliminar',
    peligro: true,
    accion: () => avisar(() => vm.eliminar(fila), 'Registro eliminado o desactivado.'),
  });

  const usarProduccion = (fila: Dominio) => confirmacion.pedir({
    titulo: 'Usar URL de producción',
    descripcion: 'El valor actual del registro se reemplaza por la URL de producción del servidor.',
    elementos: [String(fila.etiquetas ?? '-')],
    textoConfirmar: 'Reemplazar',
    accion: () => avisar(() => vm.sincronizarProduccion(fila), 'Sincronizado con producción.'),
  });

  return (
    <div className="space-y-4">
      {confirmacion.dialogo}
      {vm.sincronizacion.estado ? (
        <TarjetaSincronizacion
          titulo="URLs: sincronizar desde el .env"
          estado={vm.sincronizacion.estado}
          sincronizando={vm.sincronizacion.sincronizando}
          onSincronizar={sincronizar}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          className="min-w-0 flex-1"
          aria-label="Buscar"
          placeholder="Buscar por etiqueta, valor o proveedor"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        <Button size="sm" variant="outline" onClick={() => vm.nuevo(vista === 'parametros' ? PREFIJO_PARAMETRO : '')}>
          <Plus className="mr-1 h-4 w-4" /> Crear
        </Button>
        <Button size="sm" variant="ghost" aria-label="Recargar" onClick={() => void vm.recargar()} disabled={vm.cargando}>
          {vm.cargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </Button>
      </div>

      {vm.error ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar los dominios</AlertTitle>
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}

      {vm.edicion ? (
        <FormularioDominio
          edicion={vm.edicion}
          ocupado={vm.ocupado}
          onCambiar={vm.cambiar}
          onGuardar={() => void avisar(vm.guardar, 'Registro guardado.')}
          onCancelar={vm.cancelar}
        />
      ) : null}

      <ul className="divide-y rounded-md border">
        {filas.map((fila, indice) => {
          const activo = fila.estadoDominio === true;
          return (
            <li key={resolveEntityPublicId(fila) || indice} className="flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="break-all text-sm font-medium">{String(fila.etiquetas ?? '-')}</p>
                <ValorEnmascarado valor={String(fila.dominio ?? '-')} bloqueado={fila.valorOculto === true} />
                <p className="text-xs text-muted-foreground">Proveedor: {String(fila.proovedor ?? '-')}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={activo ? 'default' : 'outline'}>{activo ? 'Activo' : 'Inactivo'}</Badge>
                <Button
                  size="sm"
                  variant={activo ? 'ghost' : 'default'}
                  disabled={vm.ocupado}
                  onClick={() => void avisar(() => vm.cambiarEstado(fila, !activo), activo ? 'Desactivado.' : 'Activado.')}
                >
                  {activo ? 'Desactivar' : 'Activar'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => vm.editar(fila)}>Editar</Button>
                {vista === 'dominios' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={vm.ocupado}
                    onClick={() => usarProduccion(fila)}
                  >
                    Usar URL de producción
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" className="text-destructive" disabled={vm.ocupado} onClick={() => eliminar(fila)}>
                  Eliminar
                </Button>
              </div>
            </li>
          );
        })}
        {vista === 'parametros'
          ? sinFila.filter((etiqueta) => coincide(etiqueta)).map((etiqueta) => (
              <li key={etiqueta} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <p className="break-all text-sm font-medium">{etiqueta}</p>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Sin parametrizar</Badge>
                  {vm.sincronizacion.estado?.pendientes.includes(etiqueta.slice(PREFIJO_PARAMETRO.length)) ? (
                    <Button
                      size="sm"
                      disabled={vm.ocupado}
                      onClick={() => void avisar(() => vm.activarDesdeEntorno(etiqueta.slice(PREFIJO_PARAMETRO.length)), 'Creado y activado desde el .env.')}
                    >
                      Activar desde .env
                    </Button>
                  ) : null}
                  <Button size="sm" variant="outline" onClick={() => vm.nuevo(etiqueta)}>Parametrizar</Button>
                </div>
              </li>
            ))
          : null}
        {!vm.cargando && !filas.length && (vista === 'dominios' || !sinFila.length) ? (
          <li className="p-3 text-center text-sm text-muted-foreground">Sin registros.</li>
        ) : null}
      </ul>
    </div>
  );
}
