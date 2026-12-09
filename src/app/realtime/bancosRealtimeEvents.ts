/** Contrato de invalidacion: solo identifica la fuente; los datos se consultan por HTTP autenticado. */
export const BANCOS_SOCKET_EVENT = 'catalogo-bancos:invalidado';
export const BANCOS_BROWSER_EVENT = 'mabs:catalogo-bancos-invalidado';
export type FuenteCatalogoBancario = 'wompi' | 'colombia';
