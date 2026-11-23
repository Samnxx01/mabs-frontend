// Prueba de equivalencia de la extracción de llamadas HTTP: para cada función de servicio generada se evalúa la
// expresión ORIGINAL del componente y la función nueva con la red SIMULADA, y se exige la misma petición
// (URL, método, cabeceras, cuerpo, opciones). Nada sale a la red ni toca datos productivos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarServicio, prepararRed, llamadasSerializadas } from './helpers/bundleServicio.mjs';

const manifiesto = JSON.parse(readFileSync('tests/fixtures/http-servicios-manifest.json', 'utf8'));
const porServicio = new Map();
for (const e of manifiesto) porServicio.set(e.service, [...(porServicio.get(e.service) || []), e]);

// Valor "universal" para parámetros any: cualquier acceso/llamada devuelve otro proxy; en texto vale 'S'.
const universal = () => new Proxy(function () {}, {
  get: (_, k) => (typeof k === 'symbol' ? (k === Symbol.toPrimitive ? () => 'S' : undefined) : (k === 'toString' || k === 'valueOf' ? () => 'S' : universal())),
  apply: () => universal(),
  has: () => true,
});

function muestra(tipo, variante) {
  const miembros = tipo.split(' | ');
  const base = miembros.find((m) => m !== 'null' && m !== 'undefined') || 'any';
  if (variante === 1 && miembros.includes('null')) return null;
  if (variante === 1 && miembros.includes('undefined')) return undefined;
  switch (base) {
    case 'string': return variante === 1 ? 'a b/c?x=1&y=é' : 'abc-123';
    case 'number': return variante === 1 ? 0 : 7;
    case 'boolean': return variante !== 1;
    case 'string[]': return variante === 1 ? [] : ['a', 'b'];
    default:
      if (variante === 0) return universal();
      if (variante === 1) return { id: 'i1', iud: 'u1', nombre: 'N', estado: true, correo: 'a@b.co', password: 'x' };
      return 'texto';
  }
}

const RESP = { ok: true, data: [{ iud: 'sim-1' }], marcador: 'respuesta-simulada' };

async function ejecutar(fn, args) {
  prepararRed(RESP);
  // Reloj congelado: varias URLs llevan un parámetro _t=${Date.now()} que no debe distinguir las dos ejecuciones.
  const ahoraReal = Date.now;
  Date.now = () => 1_700_000_000_000;
  let resultado;
  try {
    const v = await fn(...args);
    resultado = { lanzo: false, devuelveRespuesta: v === RESP };
  } catch (e) {
    resultado = { lanzo: true, mensaje: String(e?.message ?? e) };
  } finally {
    Date.now = ahoraReal;
  }
  return { ...resultado, llamadas: llamadasSerializadas() };
}

for (const [servicio, entradas] of porServicio) {
  test(`${servicio}: cada función emite la misma petición que el código original`, async () => {
    const originales = entradas
      .map((e) => `  ${JSON.stringify(e.fn)}: (${e.params.map((p) => p.name).join(', ')}) => ${e.callee}(${e.originalArgs}),`)
      .join('\n');
    const mod = await cargarServicio(servicio, `\nexport const __orig = {\n${originales}\n};\n`);
    const fallos = [];
    for (const e of entradas) {
      assert.equal(typeof mod[e.fn], 'function', `${servicio} no exporta ${e.fn}`);
      let conExito = 0;
      for (let variante = 0; variante < 3; variante += 1) {
        const args = e.params.map((p) => muestra(p.type, variante));
        const original = await ejecutar(mod.__orig[e.fn], args);
        const nuevo = await ejecutar(mod[e.fn], args);
        try {
          assert.deepEqual(nuevo, original);
        } catch (err) {
          fallos.push(`${e.fn} (variante ${variante}): ${String(err.message).split('\n')[0]}`);
        }
        if (!original.lanzo && original.llamadas.length === 1 && nuevo.devuelveRespuesta) conExito += 1;
      }
      if (conExito === 0) fallos.push(`${e.fn}: ninguna variante produjo una petición válida (cobertura nula)`);
    }
    assert.deepEqual(fallos, [], fallos.join('\n'));
  });
}
