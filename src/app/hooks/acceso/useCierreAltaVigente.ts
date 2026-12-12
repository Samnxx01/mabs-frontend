import { useEffect, useRef, useState } from 'react';

/** Un resultado pertenece a la apertura que lo inicio, incluso si el modal se cierra y abre durante el POST. */
export function useCierreAltaVigente({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Cada apertura es un objeto nuevo; se renueva durante el render al comparar con el valor previo (sin escribir refs).
  const [ambito, setAmbito] = useState({ open });
  let apertura = ambito;
  if (ambito.open !== open) { apertura = { open }; setAmbito(apertura); }
  const contexto = useRef(apertura), activo = useRef(false), cerrar = useRef(onClose);
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  // La apertura vigente y el último onClose se guardan en un efecto, no durante el render.
  useEffect(() => { contexto.current = apertura; cerrar.current = onClose; });
  return () => {
    const aperturaInicio = contexto.current;
    return () => { if (activo.current && contexto.current === aperturaInicio && aperturaInicio.open) cerrar.current(); };
  };
}
