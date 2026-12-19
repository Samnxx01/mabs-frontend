import { useEffect, useMemo } from 'react';
import { crearControlLecturas } from '@/app/application/gobernanza/lecturas';

export function useLecturaVigente() {
  const control = useMemo(crearControlLecturas, []);
  useEffect(() => () => control.invalidar(), [control]);
  return control;
}
