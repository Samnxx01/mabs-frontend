import { useEffect, useRef } from 'react';

/** Un resultado pertenece a la apertura que lo inicio, incluso si el modal se cierra y abre durante el POST. */
export function useCierreAltaVigente({ open, onClose }: { open: boolean; onClose: () => void }) {
  const contexto = useRef({ open }), activo = useRef(false), cerrar = useRef(onClose);
  if (contexto.current.open !== open) contexto.current = { open };
  cerrar.current = onClose;
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  return () => {
    const apertura = contexto.current;
    return () => { if (activo.current && contexto.current === apertura && apertura.open) cerrar.current(); };
  };
}
