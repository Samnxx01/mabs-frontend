/**
 * Ejemplos de petición y respuesta que muestra la ayuda del techo de permisos.
 */
const json = (valor: unknown) => JSON.stringify(valor, null, 2);

/** @param seq Versión del techo; guardar actualiza el mismo, así que no se incrementa. */
export const construirEjemplosMarco = (seq: number) => ({
  marcoActivoRequest: `// Sin body
Authorization: Bearer <token>  // opcional en GET activo`,
  marcoActivoResponse: json({
    marco: {
      seq,
      codigo: 'CLIENTE_PLATAFORMA',
      vistas: [],
      acciones: [],
    },
    creado: false,
    msg: 'Marco activo',
  }),
  guardarRequest: `Authorization: Bearer <token>
Content-Type: application/json

${json({
    vistas: ['idRutaSeguridad1', 'idRutaSeguridad2'],
    acciones: ['idAccionGet1', 'idAccionPost1'],
  })}`,
  guardarResponse: json({
    msg: 'Marco de permisos afiliado guardado',
    marco: {
      seq,
      rolCorporativoId: '…',
      vistas: ['…'],
      acciones: ['…'],
    },
  }),
  syncRequest: `Authorization: Bearer <token>
// Body vacío`,
  syncResponse: json({
    msg: 'Barrido de permisos afiliado ejecutado',
    resultado: {
      procesados: 12,
      errores: 0,
      omitidos: 0,
      marcoSeq: seq,
      pendientes: 13,
    },
  }),
  fragmentoJwt: json({
    rolCorporativoScope: {
      modoAutorizacion: 'MARCO_AFILIADO',
      marcoSeq: seq,
      permisosSincronizados: true,
    },
  }),
});
