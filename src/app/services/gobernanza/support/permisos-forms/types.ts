import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { ReactNode } from 'react';
export type GobernanzaPermisosFormProps = {
    endpoint?: EndpointSpec;
    /** Presente cuando el wrapper vive dentro de ParametrosGobernanza; ausente en ruta dinámica. */
    embeddedApiForm?: ReactNode;
};
