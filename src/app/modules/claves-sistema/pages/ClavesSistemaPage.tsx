import React from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TarjetaSincronizacion } from '../components/TarjetaSincronizacion';
import { useClavesSistema } from '../hooks/useClavesSistema';
import type { OrigenClave } from '../types/clavesSistema.types';

const ORIGEN: Record<OrigenClave, { texto: string; variante: 'default' | 'secondary' | 'destructive' }> = {
  COLECCION: { texto: 'Parametrizada', variante: 'default' },
  ENTORNO: { texto: 'Desde .env', variante: 'secondary' },
  SIN_CONFIGURAR: { texto: 'Sin configurar', variante: 'destructive' },
};

const formatearFecha = (valor?: string | null): string => (valor ? new Date(valor).toLocaleString() : '—');

/**
 * Pantalla de claves y secretos del sistema. Muestra de dónde lee el backend cada clave y permite guardarla o quitarla.
 * Los valores nunca se muestran: solo se escriben.
 */
export default function ClavesSistemaPage(): React.ReactElement {
  const vm = useClavesSistema();

  const ejecutar = async (accion: () => Promise<void>, exito: string) => {
    try {
      await accion();
      toast.success(exito);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo completar la operación.');
    }
  };

  const quitar = (nombre: string) => {
    if (!window.confirm(`¿Quitar ${nombre} de la colección? El backend volverá a leerla del .env.`)) return;
    void ejecutar(() => vm.quitar(nombre), `${nombre} quitada.`);
  };

  const sincronizar = async (origen: typeof vm.deClaves, destino: string) => {
    const pendientes = origen.estado?.pendientes.length ?? 0;
    if (!window.confirm(`¿Copiar ${pendientes} valor(es) del .env a ${destino}? Los ya parametrizados no se tocan.`)) return;
    try {
      toast.success(`${await origen.sincronizar()} valor(es) sincronizados en ${destino}.`);
      void vm.recargar();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo sincronizar.');
    }
  };

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Claves del sistema</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Si una clave está parametrizada se usa esa; si no, la del archivo .env. Los valores se guardan cifrados y no se
            pueden volver a consultar.
          </p>
        </div>
        <Button variant="outline" onClick={() => void vm.recargar()} disabled={vm.cargando}>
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
          onSincronizar={() => void sincronizar(vm.deClaves, 'las claves del sistema')}
        />
      ) : null}
      {vm.deUrls.estado ? (
        <TarjetaSincronizacion
          titulo="URLs (apisdominios): sincronizar desde el .env"
          estado={vm.deUrls.estado}
          sincronizando={vm.deUrls.sincronizando}
          onSincronizar={() => void sincronizar(vm.deUrls, 'apisdominios')}
        />
      ) : null}

      <ul className="divide-y rounded-md border">
        {vm.claves.map((clave) => (
          <li key={clave.nombre} className="space-y-3 p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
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

            {vm.editando === clave.nombre ? (
              <form
                className="flex flex-col gap-2 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  void ejecutar(vm.guardar, `${clave.nombre} guardada.`);
                }}
              >
                <Input
                  type="password"
                  autoComplete="new-password"
                  autoFocus
                  aria-label={`Nuevo valor de ${clave.nombre}`}
                  placeholder="Pega el nuevo valor"
                  value={vm.valor}
                  onChange={(e) => vm.setValor(e.target.value)}
                />
                <Button type="submit" size="sm" disabled={!vm.valor.trim() || vm.ocupada !== null}>
                  {vm.ocupada === clave.nombre ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Guardar
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={() => vm.editar(null)}>
                  Cancelar
                </Button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
