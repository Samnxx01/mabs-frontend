import type { Dispatch, SetStateAction } from 'react';
import type { EndpointSpec, FieldSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { crearManejadoresFormulario } from '@/app/hooks/gobernanza/formulario/crearManejadoresFormulario';
import type { ParametrosGobernanzaCtxType } from '../ParametrosGobernanzaCtx';

/** Contrato compartido por renderizadores de campos. El contexto y manejadores pertenecen a la pantalla. */
export type GobernanzaCampoProps = {
  endpoint: EndpointSpec; field: FieldSpec; contexto: ParametrosGobernanzaCtxType;
  opts?: { omitGenericFields?: boolean };
  manejadores: ReturnType<typeof crearManejadoresFormulario>;
  filtroRutasDios: string; setFiltroRutasDios: Dispatch<SetStateAction<string>>;
};
