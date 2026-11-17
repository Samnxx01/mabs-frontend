import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(readFileSync('src/app/utils/publicToastHistory.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
}).outputText;
const { appendPublicToast, emptyToastHistory, readPublicToastHistory } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const entry = (id, message = `Acción ${id}`) => ({ id: String(id), message, type: 'success', createdAt: Number(id) || 1 });

test('llega a 10, reinicia en 1 y conserva los últimos diez mensajes', () => {
    let history = emptyToastHistory();
    for (let i = 1; i <= 10; i++) history = appendPublicToast(history, entry(i));
    assert.equal(history.count, 10);
    history = appendPublicToast(history, entry(11));
    assert.equal(history.count, 1);
    assert.deepEqual(history.entries.map(item => item.id), ['11', '10', '9', '8', '7', '6', '5', '4', '3', '2']);
});

test('actualizar un toast no aumenta el contador ni duplica el aviso', () => {
    let history = appendPublicToast(emptyToastHistory(), entry(1));
    history = appendPublicToast(history, { ...entry(1, 'Resultado actualizado'), createdAt: 99 });
    assert.equal(history.count, 1);
    assert.equal(history.entries.length, 1);
    assert.equal(history.entries[0].message, 'Resultado actualizado');
    assert.equal(history.entries[0].createdAt, 1);
});

test('recupera el historial de la pestaña y aísla cada cuenta', () => {
    const saved = appendPublicToast(emptyToastHistory(), entry(1));
    globalThis.sessionStorage = { getItem: key => key === 'cuenta-1' ? JSON.stringify(saved) : null };
    assert.deepEqual(readPublicToastHistory('cuenta-1'), saved);
    assert.deepEqual(readPublicToastHistory('cuenta-2'), emptyToastHistory());
    globalThis.sessionStorage = { getItem: () => '{invalido' };
    assert.deepEqual(readPublicToastHistory('cuenta-1'), emptyToastHistory());
    globalThis.sessionStorage = { getItem: () => { throw new Error('Bloqueado'); } };
    assert.deepEqual(readPublicToastHistory('cuenta-1'), emptyToastHistory());
});
