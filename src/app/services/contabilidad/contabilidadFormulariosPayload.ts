import type { FormularioContable, TipoParametro, ValoresFormulario, ParametroContable } from './contabilidadTipos';

/** Transformación/validación de formularios: ninguna vista convierte importes o fabrica reglas contables. */
const texto = (v: ValoresFormulario, k: string) => String(v[k] ?? '').trim();
const lista = (v: ValoresFormulario, k: string) => texto(v, k).split(',').map((s) => s.trim()).filter(Boolean);
const fecha = (valor: string) => { const d = new Date(valor.endsWith('Z') ? valor : `${valor}:00Z`); if (!Number.isFinite(d.getTime())) throw new Error('Completa las fechas y horas en UTC.'); return d.toISOString(); };
/** Convierte una cantidad decimal a centavos mediante enteros, sin errores de multiplicación binaria. */
export function aCentavosContables(valor: string): number {
  if (!/^-?\d+(\.\d{1,2})?$/.test(valor.trim())) throw new Error('El importe debe contener hasta dos decimales, separados por punto.');
  const [entero, fraccion = ''] = valor.trim().replace('-', '').split('.');
  const centavos = (BigInt(entero) * 100n + BigInt(fraccion.padEnd(2, '0'))) * (valor.trim().startsWith('-') ? -1n : 1n);
  const numero = Number(centavos); if (!Number.isSafeInteger(numero)) throw new Error('El importe excede el rango permitido.'); return numero;
}
const fechas = (v: ValoresFormulario) => ({ vigenteDesde: fecha(texto(v, 'vigenteDesde')), vigenteHasta: texto(v, 'vigenteHasta') ? fecha(texto(v, 'vigenteHasta')) : null });
const entero = (v: ValoresFormulario, k: string) => { const n = Number(texto(v, k)); if (!Number.isSafeInteger(n)) throw new Error(`${k}: ingresa un entero.`); return n; };
/** Crea el cuerpo económico independiente del tenant/usuario, que siempre decide el backend. */
export function payloadHechoContable(v: ValoresFormulario, valores: ValoresFormulario[], atributos: ValoresFormulario[] = []) {
  const montos: Record<string, number> = {}; const dimensiones: Record<string, string> = {}; const atributosDatos: Record<string, string | number | boolean> = {};
  for (const row of valores) {
    const nombre = texto(row, 'nombre'); if (Object.prototype.hasOwnProperty.call(montos, nombre)) throw new Error('No repitas nombres de valores.'); montos[nombre] = aCentavosContables(texto(row, 'importe'));
  }
  for (const row of atributos) { const nombre = texto(row, 'nombre'); if (Object.prototype.hasOwnProperty.call(atributosDatos, nombre)) throw new Error('No repitas atributos.'); atributosDatos[nombre] = valorCondicion(texto(row, 'valor'), texto(row, 'tipoValor')); }
  if (texto(v, 'tipoOperacion')) atributosDatos.tipoOperacion = texto(v, 'tipoOperacion');
  for (const campo of ['terceroId', 'centroCostos', 'sucursal']) if (texto(v, campo)) dimensiones[campo] = texto(v, campo);
  return { hechoId: texto(v, 'hechoId'), modulo: texto(v, 'modulo'), evento: texto(v, 'evento'), fechaOperacion: fecha(texto(v, 'fechaOperacion')),
    moneda: texto(v, 'moneda'), tasaCambio: texto(v, 'tasaCambio'), documento: { tipo: texto(v, 'documentoTipo'), numero: texto(v, 'documentoNumero') },
    esHechoEconomico: v.esHechoEconomico === true, valores: montos, dimensiones, atributos: atributosDatos };
}
function valorCondicion(s: string, tipo: string): string | number | boolean {
  if (tipo === 'BOOLEANO') { if (!['true', 'false'].includes(s)) throw new Error('El valor booleano debe ser true o false.'); return s === 'true'; }
  if (tipo === 'NUMERO') { const n = Number(s); if (!s || !Number.isFinite(n)) throw new Error('Valor numérico inválido.'); return n; }
  return s;
}
/** Construye una revisión parametrizable, con múltiples partidas y condiciones declarativas. */
export function payloadParametroContable(tipo: TipoParametro, v: ValoresFormulario, partidas: ValoresFormulario[], condiciones: ValoresFormulario[]) {
  let datos: Record<string, unknown>;
  const base = { tipo, codigo: tipo === 'FISCAL' ? 'FISCAL' : texto(v, 'codigo'), nombre: texto(v, 'nombre'), ...fechas(v), fuenteNormativa: texto(v, 'fuenteNormativa') };
  switch (tipo) {
    case 'FISCAL': datos = { ...v, responsabilidades: lista(v, 'responsabilidades'), controlesCierre: lista(v, 'controlesCierre'), periodicidadObligaciones: lista(v, 'periodicidadObligaciones'), inicioEjercicio: fecha(texto(v, 'inicioEjercicio')), finEjercicio: fecha(texto(v, 'finEjercicio')) }; break;
    case 'COMPROBANTE': datos = { ...v, inicial: entero(v, 'inicial'), longitud: entero(v, 'longitud') }; break;
    case 'LIBRO': datos = { ...v, cuentas: lista(v, 'cuentas'), columnas: lista(v, 'columnas'), camposObligatorios: lista(v, 'camposObligatorios') }; break;
    case 'IMPUESTO': datos = { ...v, responsabilidades: lista(v, 'responsabilidades'), baseMinimaCentavos: texto(v, 'baseMinima') ? aCentavosContables(texto(v, 'baseMinima')) : 0, uvtCentavos: texto(v, 'uvt') ? aCentavosContables(texto(v, 'uvt')) : null }; break;
    case 'REGLA': datos = { ...v, prioridad: entero(v, 'prioridad'), partidas: partidas.map((p) => ({ cuentaCodigo: texto(p, 'cuentaCodigo'), naturaleza: texto(p, 'naturaleza'), impuestoCodigo: texto(p, 'impuestoCodigo'),
      formula: { operador: '/', izquierda: { operador: '*', izquierda: { campo: `valores.${texto(p, 'origen')}` }, derecha: { valor: texto(p, 'porcentaje') } }, derecha: { valor: 100 } } })),
      condiciones: condiciones.map((c) => ({ campo: texto(c, 'campo'), operador: texto(c, 'operador'), valor: texto(c, 'operador') === 'IN' ? lista(c, 'valor').map((s) => valorCondicion(s, texto(c, 'tipoValor'))) : valorCondicion(texto(c, 'valor'), texto(c, 'tipoValor')) })) }; break;
  }
  return { ...base, datos };
}
/** Contratos específicos de los otros formularios; no se envían flags/IDs de propiedad del cliente. */
export function payloadFormularioContable(formulario: FormularioContable, v: ValoresFormulario) {
  switch (formulario) {
    case 'entidad': return { razonSocial: texto(v, 'razonSocial'), pais: texto(v, 'pais'), identificacionTributaria: texto(v, 'identificacionTributaria') };
    case 'cuenta': return { ...v, codigo: texto(v, 'codigo'), nombre: texto(v, 'nombre'), padreId: texto(v, 'padreId') || null, homologaciones: lista(v, 'homologaciones').map((r) => { const [catalogo, codigo] = r.split('='); if (!catalogo || !codigo) throw new Error('Usa catálogo=código en cada homologación.'); return { catalogo, codigo }; }), ...fechas(v) };
    case 'periodo': return { codigo: texto(v, 'codigo'), desde: fecha(texto(v, 'desde')), hasta: fecha(texto(v, 'hasta')) };
    case 'conciliacion': return { ...v, clave: texto(v, 'clave'), valorContableCentavos: aCentavosContables(texto(v, 'valorContable')), valorFiscalCentavos: aCentavosContables(texto(v, 'valorFiscal')) };
    default: return { ...v };
  }
}
/** Proyecta un registro en campos de edición; no cambia la revisión almacenada. */
export function valoresDesdeRegistro(registro: Record<string, unknown>): ValoresFormulario {
  const values: ValoresFormulario = {};
  for (const [k, valor] of Object.entries(registro)) {
    if (typeof valor === 'boolean') values[k] = valor;
    else if (typeof valor === 'string' || typeof valor === 'number') values[k] = String(valor);
    else if (Array.isArray(valor) && valor.every((r) => typeof r === 'string')) values[k] = valor.join(', ');
  }
  for (const k of ['vigenteDesde', 'vigenteHasta', 'inicioEjercicio', 'finEjercicio', 'desde', 'hasta']) if (values[k]) values[k] = new Date(String(values[k])).toISOString().slice(0, 16);
  if (Array.isArray(registro.homologaciones)) values.homologaciones = (registro.homologaciones as { catalogo: string; codigo: string }[]).map((h) => `${h.catalogo}=${h.codigo}`).join(', ');
  const moneda = (v: unknown) => { const n = BigInt(String(v)); const absoluto = n < 0n ? -n : n; return `${n < 0n ? '-' : ''}${absoluto / 100n}.${String(absoluto % 100n).padStart(2, '0')}`; };
  if (registro.baseMinimaCentavos != null) values.baseMinima = moneda(registro.baseMinimaCentavos);
  if (registro.uvtCentavos != null) values.uvt = moneda(registro.uvtCentavos);
  return values;
}
/** Clonar reglas avanzadas debe ser explícito: no sustituye AST desconocidos por una fórmula simplificada. */
export function partidasDesdeRevision(registro: ParametroContable): ValoresFormulario[] {
  if (!Array.isArray(registro.datos.partidas)) return [];
  return registro.datos.partidas.map((raw: Record<string, unknown>) => {
    const f = raw.formula as { operador?: string; izquierda?: { operador?: string; izquierda?: { campo?: string }; derecha?: { valor?: string } }; derecha?: { valor?: number } } | null;
    if (!raw.impuestoCodigo && (f?.operador !== '/' || f.derecha?.valor !== 100 || f.izquierda?.operador !== '*' || !f.izquierda.izquierda?.campo?.startsWith('valores.'))) throw new Error('Esta revisión usa una fórmula avanzada. Crea una revisión explícita mediante el contrato del motor para conservar su significado.');
    return { cuentaCodigo: String(raw.cuentaCodigo), naturaleza: String(raw.naturaleza), impuestoCodigo: String(raw.impuestoCodigo || ''), origen: f?.izquierda?.izquierda?.campo?.slice(8) || '', porcentaje: String(f?.izquierda?.derecha?.valor ?? '100') };
  });
}
