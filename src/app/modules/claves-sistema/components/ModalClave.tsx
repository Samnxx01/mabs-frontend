import React, { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Qué se rompe al activar un valor distinto en ciertas claves. */
const advertenciaDe = (nombre: string): string | null => {
  if (nombre === 'MONGODB_URI' || nombre === 'DBNAME') return 'Solo DIOS raíz. Cambia la base de datos al reiniciar el backend.';
  if (nombre.startsWith('JWT_')) return 'Cambiar este valor cierra las sesiones abiertas.';
  if (nombre.startsWith('SYSTEM_USER_ID')) return 'Cambiar este valor invalida los identificadores ya cifrados.';
  return null;
};

interface Props {
  /** Clave en edición; '' agrega una variable nueva; null cierra el modal. */
  nombre: string | null;
  reemplaza: boolean;
  valor: string;
  nombreNuevo: string;
  ocupado: boolean;
  onValor: (valor: string) => void;
  onNombreNuevo: (nombre: string) => void;
  onGuardar: () => void;
  onCerrar: () => void;
}

/** Modal para agregar, parametrizar o editar una variable. El valor solo se escribe: nunca se consulta. */
export function ModalClave({ nombre, reemplaza, valor, nombreNuevo, ocupado, onValor, onNombreNuevo, onGuardar, onCerrar }: Props): React.ReactElement {
  const esNueva = nombre === '';
  const [visible, setVisible] = useState(false);
  const advertencia = nombre ? advertenciaDe(nombre) : null;
  const cerrar = () => { setVisible(false); onCerrar(); };

  return (
    <Dialog open={nombre !== null} onOpenChange={(abierto) => { if (!abierto && !ocupado) cerrar(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{esNueva ? 'Agregar variable' : reemplaza ? 'Editar variable' : 'Parametrizar variable'}</DialogTitle>
          <DialogDescription>
            {reemplaza
              ? 'El valor nuevo sustituye al guardado y conserva su estado.'
              : 'Se guarda cifrada e inactiva: actívala después para que se use.'}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setVisible(false); onGuardar(); }}>
          {esNueva ? (
            <div className="space-y-1">
              <Label htmlFor="clave-nombre">Nombre</Label>
              <Input
                id="clave-nombre"
                className="font-mono"
                autoComplete="off"
                autoFocus
                maxLength={64}
                placeholder="Ej.: WOMPI_REDIRECT_URL"
                value={nombreNuevo}
                onChange={(e) => onNombreNuevo(e.target.value.replace(/[^A-Za-z0-9_]/g, '_'))}
              />
            </div>
          ) : (
            <p className="break-all rounded-md border bg-muted/30 p-2 font-mono text-sm">{nombre}</p>
          )}
          <div className="space-y-1">
            <Label htmlFor="clave-valor">Nuevo valor</Label>
            <div className="flex gap-2">
              <Input
                id="clave-valor"
                type={visible ? 'text' : 'password'}
                autoComplete="new-password"
                autoFocus={!esNueva}
                placeholder="Pega el nuevo valor"
                value={valor}
                onChange={(e) => onValor(e.target.value)}
              />
              <Button type="button" variant="outline" aria-pressed={visible} aria-label={visible ? 'Ocultar valor' : 'Mostrar valor'} onClick={() => setVisible((v) => !v)}>
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          {advertencia ? <p className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm">{advertencia}</p> : null}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={cerrar} disabled={ocupado}>Cancelar</Button>
            <Button type="submit" disabled={!valor.trim() || (esNueva && !nombreNuevo.trim()) || ocupado}>
              {ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
