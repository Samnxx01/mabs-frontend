import React from 'react';
import { EyeOff, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useReglasMenuRol } from '../hooks/useReglasMenuRol';

interface Props {
  rolId: string | null;
  disabled?: boolean;
}

/** Botón «Reglas de menú»: qué pantallas del techo se muestran en el menú del usuario. */
export function ReglasMenuRolModal({ rolId, disabled = false }: Props): React.ReactElement {
  const vm = useReglasMenuRol(rolId);

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => vm.abrir(true)} disabled={disabled || !rolId}>
        <EyeOff className="mr-2 h-4 w-4" />
        Reglas de menú
      </Button>
      <Dialog open={vm.abierto} onOpenChange={vm.abrir}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Reglas de menú {vm.datos ? `· ${vm.datos.rol}` : ''}</DialogTitle>
            <DialogDescription>
              Apagar una pantalla la quita del menú del usuario, pero conserva su acceso. Los generadores de enlace se
              usan desde el Perfil y no aparecen en el menú.
            </DialogDescription>
          </DialogHeader>

          {vm.cargando ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Cargando…
            </div>
          ) : null}

          {vm.error ? (
            <div role="alert" className="space-y-3 py-4">
              <p className="text-sm">{vm.error}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void vm.cargar()}>Reintentar</Button>
            </div>
          ) : null}

          {vm.datos && vm.datos.opciones.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">Este rol no tiene pantallas en el menú. Guarda primero el techo.</p>
          ) : null}

          <ul className="divide-y">
            {vm.datos?.opciones.map((opcion) => (
              <li key={opcion.ruta} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{opcion.etiqueta}</p>
                  <p className="break-all text-xs text-muted-foreground">{opcion.ruta}</p>
                </div>
                <Switch
                  aria-label={`Mostrar ${opcion.etiqueta} en el menú`}
                  checked={!vm.ocultas.has(opcion.ruta)}
                  onCheckedChange={(visible) => vm.mostrar(opcion.ruta, visible)}
                />
              </li>
            ))}
          </ul>

          <DialogFooter>
            <Button type="button" onClick={() => void vm.guardar()} disabled={!vm.datos || vm.guardando}>
              {vm.guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Guardar reglas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
