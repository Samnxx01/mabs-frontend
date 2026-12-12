import React from 'react';
import { mensajeVisible } from '@/app/modules/parametrizacion-sistema/utils/mensajeError';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { BarraSeleccion } from './BarraSeleccion';
import { useConfirmacion } from '@/app/modules/parametrizacion-sistema/components/DialogoConfirmacion';
import { ModalClave } from './ModalClave';
import { TarjetaSincronizacion } from './TarjetaSincronizacion';
import { useClavesSistema } from '../hooks/useClavesSistema';
import type { OrigenClave } from '../types/clavesSistema.types';

const ORIGEN: Record<OrigenClave, { texto: string; variante: 'default' | 'secondary' | 'destructive' }> = {
  COLECCION: { texto: 'Parametrizada', variante: 'default' },
  ENTORNO: { texto: 'Desde .env', variante: 'secondary' },
  SIN_CONFIGURAR: { texto: 'Sin configurar', variante: 'destructive' },
};

const formatearFecha = (valor?: string | null): string => (valor ? new Date(valor).toLocaleString() : '—');

/**
 * Claves y secretos del sistema. Muestra de dónde lee el backend cada clave y permite guardarla o quitarla.
 * Los valores nunca se muestran: solo se escriben.
 */
export function PanelClaves(): React.ReactElement {
  const vm = useClavesSistema();
  const confirmacion = useConfirmacion();

  const ejecutar = async (accion: () => Promise<void>, exito: string) => {
    try {
      await accion();
      toast.success(exito);
    } catch (e) {
      toast.error(mensajeVisible(e, 'No se pudo completar la operación.'));
    }
  };

  const quitar = (nombre: string) => confirmacion.pedir({
    titulo: 'Quitar clave de la colección',
    descripcion: 'El backend volverá a leerla del .env. El valor guardado no se puede recuperar.',
    elementos: [nombre],
    textoConfirmar: 'Quitar',
    peligro: true,
    accion: () => ejecutar(() => vm.quitar(nombre), `${nombre} quitada.`),
  });

  const sincronizar = () => confirmacion.pedir({
    titulo: 'Sincronizar claves desde el .env',
    descripcion: `Se copiarán ${vm.deClaves.estado?.pendientes.length ?? 0} valor(es) a las claves del sistema, cifrados. Los ya parametrizados no se tocan.`,
    elementos: vm.deClaves.estado?.pendientes,
    aviso: 'Quedan inactivas hasta que las actives. Repetirla es exclusivo del DIOS raíz.',
    textoConfirmar: 'Sincronizar',
    accion: async () => {
      try {
        toast.success(`${await vm.deClaves.sincronizar()} valor(es) sincronizados.`);
        void vm.recargar();
      } catch (e) {
        toast.error(mensajeVisible(e, 'No se pudo sincronizar.'));
      }
    },
  });

  /** Activa o desactiva lo marcado y avisa cuántas cambiaron y cuáles fallaron. */
  const cambiarEnBloque = async (estado: boolean) => {
    try {
      const resultado = await vm.seleccion.aplicar(estado);
      const hechas = resultado.cambiadas?.length ?? 0;
      const fallidas = resultado.fallidas?.length ?? 0;
      if (hechas) toast.success(`${hechas} clave(s) ${estado ? 'activadas' : 'desactivadas'}.`);
      if (fallidas) toast.error(`${fallidas} clave(s) no se pudieron cambiar.`);
    } catch (e) {
      toast.error(mensajeVisible(e, 'No se pudo cambiar el estado.'));
    }
  };

  const enEdicion = vm.claves.find((clave) => clave.nombre === vm.editando);

  return (
    <div className="space-y-4">
      {confirmacion.dialogo}
      <ModalClave
        nombre={vm.editando}
        reemplaza={Boolean(enEdicion?.parametrizada)}
        valor={vm.valor}
        ocupado={vm.ocupada !== null}
        onValor={vm.setValor}
        onGuardar={() => void ejecutar(vm.guardar, `${vm.editando} guardada.`)}
        onCerrar={() => vm.editar(null)}
      />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          Una clave activa se usa en lugar de la del archivo .env. Los valores se guardan cifrados y no se pueden volver a
          consultar.
        </p>
        <Button size="sm" variant="outline" onClick={() => void vm.recargar()} disabled={vm.cargando}>
          {vm.cargando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Recargar
        </Button>
      </div>

      {vm.error ? (
        <Alert variant="destructive">
          <AlertTitle>No se pudieron cargar las claves</AlertTitle>
          <AlertDescription>{vm.error}</AlertDescription>
        </Alert>
      ) : null}

      {vm.deClaves.estado ? (
        <TarjetaSincronizacion
          titulo="Claves: sincronizar desde el .env"
          estado={vm.deClaves.estado}
          sincronizando={vm.deClaves.sincronizando}
          onSincronizar={sincronizar}
        />
      ) : null}

      <BarraSeleccion seleccion={vm.seleccion} ocupado={vm.ocupada !== null} onCambiar={(estado) => void cambiarEnBloque(estado)} />

      <ul className="divide-y rounded-md border">
        {vm.claves.map((clave) => (
          <li key={clave.nombre} className="space-y-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {vm.seleccion.esSeleccionable(clave) ? (
                <Checkbox
                  aria-label={`Seleccionar ${clave.nombre}`}
                  checked={vm.seleccion.estaMarcada(clave.nombre)}
                  disabled={vm.ocupada !== null}
                  onCheckedChange={() => vm.seleccion.alternar(clave.nombre)}
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="break-all font-mono text-sm font-medium">{clave.nombre}</p>
                <p className="text-xs text-muted-foreground">Actualizada: {formatearFecha(clave.actualizadoEl)}</p>
                {clave.nombre === 'MONGODB_URI' || clave.nombre === 'DBNAME' ? (
                  <p className="text-xs text-destructive">Solo DIOS raíz. Cambia la base de datos al reiniciar el backend.</p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={ORIGEN[clave.origen].variante}>{ORIGEN[clave.origen].texto}</Badge>
                {clave.parametrizada && !clave.estado ? <Badge variant="outline">Parametrizada sin activar</Badge> : null}
                <Button size="sm" variant="outline" onClick={() => vm.editar(clave.nombre)} disabled={vm.ocupada !== null}>
                  {clave.parametrizada ? 'Reemplazar' : 'Parametrizar'}
                </Button>
                {!clave.parametrizada && clave.origen === 'ENTORNO' ? (
                  <Button
                    size="sm"
                    disabled={vm.ocupada !== null}
                    onClick={() => void ejecutar(() => vm.cambiarEstado(clave.nombre, true), `${clave.nombre} creada y activada.`)}
                  >
                    Activar desde .env
                  </Button>
                ) : null}
                {clave.parametrizada ? (
                  <Button
                    size="sm"
                    variant={clave.estado ? 'ghost' : 'default'}
                    disabled={vm.ocupada !== null}
                    onClick={() => void ejecutar(
                      () => vm.cambiarEstado(clave.nombre, !clave.estado),
                      `${clave.nombre} ${clave.estado ? 'desactivada' : 'activada'}.`,
                    )}
                  >
                    {clave.estado ? 'Desactivar' : 'Activar'}
                  </Button>
                ) : null}
                {clave.parametrizada ? (
                  <Button size="sm" variant="ghost" onClick={() => quitar(clave.nombre)} disabled={vm.ocupada !== null}>
                    Quitar
                  </Button>
                ) : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
