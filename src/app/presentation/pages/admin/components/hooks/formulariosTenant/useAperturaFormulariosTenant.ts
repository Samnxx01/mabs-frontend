/** @module Apertura de los dos modales (parametrizacion de menu y autorizacion), controlada o interna. */
import { useCallback, useState } from 'react';
import type { InventarioFormulariosTenantModalProps } from '../inventarioFormulariosTenantModalTipos';

/** Si el padre pasa el estado (`open*`), manda el padre; si no, se guarda aqui. `open`/`onOpenChange` son el contrato antiguo. */
export function useAperturaFormulariosTenant(props: InventarioFormulariosTenantModalProps) {
  const { openParametrizacion: openParamControlled, onOpenParametrizacionChange, openAutorizacion: openAuthControlled, onOpenAutorizacionChange, open: openLegacy, onOpenChange: onOpenChangeLegacy } = props;

  const [openParamInternal, setOpenParamInternal] = useState(false);

  const [openAuthInternal, setOpenAuthInternal] = useState(false);

  const openParametrizacion = openParamControlled ?? openParamInternal;

  const openAutorizacion = openAuthControlled ?? openLegacy ?? openAuthInternal;

  const modalAbierto = openParametrizacion || openAutorizacion;

  const setOpenParametrizacion = useCallback(
    (next: boolean) => {
      onOpenParametrizacionChange?.(next);
      if (openParamControlled === undefined) setOpenParamInternal(next);
    },
    [onOpenParametrizacionChange, openParamControlled],
  );

  const setOpenAutorizacion = useCallback(
    (next: boolean) => {
      onOpenAutorizacionChange?.(next);
      onOpenChangeLegacy?.(next);
      if (openAuthControlled === undefined && openLegacy === undefined) setOpenAuthInternal(next);
    },
    [onOpenAutorizacionChange, onOpenChangeLegacy, openAuthControlled, openLegacy],
  );

  return { openParametrizacion, openAutorizacion, modalAbierto, setOpenParametrizacion, setOpenAutorizacion };
}
