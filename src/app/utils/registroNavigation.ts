type RegistroNavigationState = {
  registro?: { rolCorporativo?: string };
};

/** El rol del formulario viaja en el estado de navegación, no en la URL. */
export const REGISTRO_INVITADO_STATE: RegistroNavigationState = {
  registro: { rolCorporativo: 'INVITADO' },
};

export function resolverRolRegistro(search: string, state: unknown): 'INVITADO' | 'CLIENTE' {
  const legacy = new URLSearchParams(search).get('rolCorporativo');
  const saved = (state as RegistroNavigationState | null)?.registro?.rolCorporativo;
  return String(legacy ?? saved ?? '').trim().toUpperCase() === 'INVITADO' ? 'INVITADO' : 'CLIENTE';
}

/** Conserva el contexto del registro y elimina todos sus parámetros visibles. */
export function prepararRegistroSinParametros(pathname: string, search: string, state: unknown) {
  const previous = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
  return {
    pathname,
    search: '',
    state: { ...previous, registro: { rolCorporativo: resolverRolRegistro(search, state) } },
  };
}
