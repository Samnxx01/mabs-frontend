import { Loader2, Trash2 } from 'lucide-react';
import Precarga from '@/app/presentation/components/common/Precarga';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { filtrarPorNombre } from '@/app/hooks/gobernanza/useFiltroModulosPorNombre';
import { useModulosDesactivados } from '@/app/hooks/gobernanza/useModulosDesactivados';

type Props = { nombreBuscado: string; cardClassName: string; pathClassName: string };

/** Tarjetas de los módulos desactivados, con borrado definitivo. */
export function ModulosDesactivados({ nombreBuscado, cardClassName, pathClassName }: Props) {
  const { modulos, cargando, error, eliminando, eliminar } = useModulosDesactivados();
  const visibles = filtrarPorNombre(modulos, nombreBuscado, (m) => m.label);

  if (cargando) return <Precarga variante="seccion" mensaje="Cargando desactivados" className="col-span-full" />;
  if (error) return <p role="alert" className="col-span-full text-sm text-destructive">{error}</p>;
  if (!visibles.length) return <p className="col-span-full text-sm text-muted-foreground">No hay módulos desactivados.</p>;

  return (
    <>
      {visibles.map((modulo) => (
        <div key={modulo.id} className={cardClassName}>
          <p className="text-sm font-semibold text-foreground">{modulo.label}</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{modulo.description}</p>
          <p className={pathClassName}>{modulo.menuPath}</p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive" size="sm" className="mt-3" disabled={Boolean(eliminando)}>
                {eliminando === modulo.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                Eliminar definitivamente
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar «{modulo.label}»</AlertDialogTitle>
                <AlertDialogDescription>Se borrará de la base de datos y no se puede deshacer.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => void eliminar(modulo)}
                >
                  Eliminar definitivamente
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ))}
    </>
  );
}
