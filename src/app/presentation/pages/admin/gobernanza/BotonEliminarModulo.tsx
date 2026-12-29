import { Loader2, Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

type Props = {
  nombre: string;
  ocupado: boolean;
  disabled: boolean;
  title: string;
  className?: string;
  onEliminar: (definitivo: boolean) => void;
};

/** Botón «Eliminar» de la tarjeta: pide elegir entre desactivar o borrar definitivamente. */
export function BotonEliminarModulo({ nombre, ocupado, disabled, title, className, onEliminar }: Props) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="destructive" size="sm" className={className} disabled={disabled} title={title}>
          {ocupado ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
          Eliminar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar «{nombre}»</AlertDialogTitle>
          <AlertDialogDescription>
            Desactivar lo oculta y conserva el registro. Eliminar definitivamente lo borra de la base de datos
            y no se puede deshacer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => onEliminar(false)}>Desactivar</AlertDialogAction>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => onEliminar(true)}
          >
            Eliminar definitivamente
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
