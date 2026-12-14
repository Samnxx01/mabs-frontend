import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizarModulo } from '../scripts/frontend-layer-analysis.mjs';

test('encuentra imports, reexports, imports dinámicos y tipos sin interpretar comentarios', () => {
  const result = analizarModulo(`
    // import { x } from '@/app/presentation/falso'; fetch('/falso');
    import type { X } from '../../presentation/tipos';
    export { x } from '@/app/presentation/fachada';
    const load = () => import('@/app/presentation/dinamico');
    type Y = import('@/app/presentation/tipo').Y;
  `);
  assert.deepEqual(result.dependencias.map((d) => d.destino), [
    '../../presentation/tipos', '@/app/presentation/fachada', '@/app/presentation/dinamico', '@/app/presentation/tipo',
  ]);
  assert.equal(result.http.length, 0);
});

test('reconoce alias HTTP y llamadas reales sin confundir texto ni comentarios', () => {
  const result = analizarModulo(`
    import { apiFetch as solicitar } from '@/app/services/api';
    import cliente from 'axios';
    const texto = "fetch('/texto')";
    solicitar('/a'); cliente.post('/b'); window.fetch('/c');
    const [x] = React.useState(0);
  `);
  assert.equal(result.http.length, 3);
  assert.equal(result.estados, 1);
});
