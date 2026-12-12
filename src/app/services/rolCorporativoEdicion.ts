/**
 * Reglas puras de la edición de rol corporativo: opciones del selector y cuerpo con solo lo cambiado.
 */

/** Opción del selector de roles. */
export interface RolCorporativoOpcion {
  rol: string;
}

/** Nombres de rol del catálogo sin repetidos, en su orden original. */
export const rolesCorporativosUnicos = (data: ReadonlyArray<unknown>): RolCorporativoOpcion[] => {
  const lista = data.map((r) => ({ rol: String((r as { rol?: unknown } | null | undefined)?.rol ?? '') }));
  return lista.filter((r, i, arr) => arr.findIndex(x => x.rol === r.rol) === i);
};

/**
 * Cuerpo de la actualización: solo el rol si cambió y la contraseña si se escribió.
 * @param form Borrador del formulario.
 * @param rolActual Rol que tiene hoy el usuario.
 */
export const cambiosRolCorporativo = (
  form: { rol: string; password: string },
  rolActual?: string,
): Record<string, string> => {
  const body: Record<string, string> = {};
  if (form.rol && form.rol !== (rolActual ?? '')) body.rol = form.rol;
  if (form.password.trim()) body.password = form.password.trim();
  return body;
};
