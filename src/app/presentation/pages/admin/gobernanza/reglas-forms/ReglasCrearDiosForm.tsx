import React from 'react';
import { ReglasFormShell } from './ReglasFormShell';
import type { GobernanzaReglasFormProps } from './types';
import { ENDPOINT_ID_BY_REGLAS_COMPONENT } from './gobernanzaReglasFormRegistry';
import { ParametrosGobernanzaWithRouting } from "../ParametrosGobernanzaWithRouting";
import { useAuth } from '@/app/providers/AuthProvider';
import { rolesDeSesion } from '@/app/utils/diagnosticoPermisos';

const ENDPOINT_ID = ENDPOINT_ID_BY_REGLAS_COMPONENT.ReglasCrearDiosForm;

export function ReglasCrearDiosForm(props: GobernanzaReglasFormProps): React.ReactElement {
  const { user } = useAuth();
  // Cualquier campo de rol de la sesión que diga DIOS cuenta; para el resto es una regla de tenant SA.
  const esDios = Object.values(rolesDeSesion(user as Record<string, unknown> | null)).some(
    (rol) => String(rol || '').toUpperCase() === 'DIOS',
  );
  if (!props.embeddedApiForm) return (
    <ParametrosGobernanzaWithRouting mode="full" initialSection="reglas" lockedSection="reglas" allowedEndpointIds={[ENDPOINT_ID]} initialEndpointId={ENDPOINT_ID} singleFormInline />
  );
  return (
    <ReglasFormShell
      {...props}
      eyebrow={esDios ? 'Crear regla DIOS' : 'Crear regla SA'}
      hint={esDios
        ? 'Regla de plataforma para rol DIOS (POST dios/reglas/jerarquia/roles).'
        : 'Regla para los usuarios de tu tenant SA: se parametriza dentro de lo que tu propia regla te permite.'}
    />
  );
}
