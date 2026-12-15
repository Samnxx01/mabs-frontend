import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarFormulario, clavesDeContexto, ejecutarEscenario } from './helpers/escenariosFormGobernanza.mjs';

const anterior = 'tests/fixtures/GobernanzaFormFieldsAnterior.txt';
const claves = clavesDeContexto(readFileSync(anterior, 'utf8').replace(/\r\n/g, '\n'));
const Antes = await cargarFormulario(anterior);
const Despues = await cargarFormulario();
// Los componentes externos simulados son proxies de cada bundle. Se compara su
// representación, conservando props y trazas, en lugar de su identidad en memoria.
const plano = (value) => JSON.parse(JSON.stringify(value, (_, item) => typeof item === 'function' ? String(item) : item));

test('dividir los campos conserva árbol visual, handlers y efectos en 400 combinaciones de alcance', async () => {
  for (let semilla = 1; semilla <= 400; semilla++) {
    const antes = await ejecutarEscenario(Antes, claves, semilla * 7919);
    const despues = await ejecutarEscenario(Despues, claves, semilla * 7919);
    assert.deepEqual(plano(despues), plano(antes), `cambió el escenario ${semilla} (${antes.endpoint})`);
  }
});
