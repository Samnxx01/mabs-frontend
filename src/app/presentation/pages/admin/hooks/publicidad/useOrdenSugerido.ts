import React, { useEffect, useMemo } from 'react';
import { type Publicidad, type PublicidadForm } from '@/app/presentation/components/admin/publicidadFormTypes';

type Opciones = {
  data: Publicidad[];
  form: PublicidadForm;
  setForm: React.Dispatch<React.SetStateAction<PublicidadForm>>;
  editandoId: string;
  /** Evita sobrescribir el orden cuando el usuario lo escribe a mano. */
  prioridadTocada: boolean;
};

/** Sugiere el orden de un contenido nuevo sin pisar el que escriba el usuario. */
export function useOrdenSugerido({ data, form, setForm, editandoId, prioridadTocada }: Opciones): void {
  /**
   * Siguiente orden libre: el mayor de los registros que comparten ruta más uno,
   * para que un contenido nuevo se ubique al frente sin escribir el número.
   */
  const siguientePrioridad = useMemo(() => {
    const mismaRuta = data.filter((pub) => String(pub.seccionPath || '') === String(form.seccionPath || ''));
    const base = mismaRuta.length ? mismaRuta : data;
    const mayor = base.reduce((max, pub) => Math.max(max, Number(pub.prioridad ?? 0)), 0);
    return mayor + 1;
  }, [data, form.seccionPath]);

  // Al crear, el orden se sugiere solo; si el usuario lo escribe, se respeta.
  useEffect(() => {
    if (editandoId || prioridadTocada) return;
    setForm((prev) => (
      prev.prioridad === String(siguientePrioridad)
        ? prev
        : { ...prev, prioridad: String(siguientePrioridad) }
    ));
    // `form.prioridad`: «Nuevo» vacía el formulario y la sugerencia debe volver a aplicarse.
  }, [editandoId, prioridadTocada, siguientePrioridad, form.prioridad, setForm]);
}
