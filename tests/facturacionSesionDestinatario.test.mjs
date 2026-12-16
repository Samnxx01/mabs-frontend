import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const src = ts.transpileModule(readFileSync('src/app/hooks/carrito/useDatosFacturacionInvitadoModal.ts', 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import .*;\r?\n/gm, '').replace(/export function /g, 'function ');
const datos = { tipoPersona: 'NATURAL', tipoDocumento: 'CC', numeroDocumento: '123456', nombreCompleto: 'Cuenta actual', email: 'cuenta@example.test', telefono: '1234567', direccion: 'Direccion', departamentoId: 'dep', departamento: 'Departamento', ciudadId: 'ciu', ciudad: 'Ciudad', pais: 'CO' };
const inicial = { ...datos, terceroId: '', numeroDocumento: '', nombreCompleto: '', email: '', telefono: '', direccion: '', departamentoId: '', ciudadId: '', ciudad: '', departamento: '', razonSocial: '', dv: '' };
function montar() {
  let cursor = 0; const estados = [], refs = [], effects = [], enviados = [];
  const ctx = vm.createContext({
    useState: initial => { const i = cursor++; if (!(i in estados)) estados[i] = initial; return [estados[i], value => { estados[i] = typeof value === 'function' ? value(estados[i]) : value; }]; },
    useRef: value => { const i = cursor++; if (!refs[i]) refs[i] = { current: value }; return refs[i]; },
    useMemo: fn => fn(), useEffect: fn => effects.push(fn),
    INITIAL_DRAFT: inicial, leerProgresoFacturacion: () => ({ draft: { numeroDocumento: '999', nombreCompleto: 'Borrador anterior' } }),
    limpiarProgresoFacturacion: () => {}, readDatosFacturacionInvitado: () => null,
    getCarritoCatalogosFacturacion: async () => ({ data: { tiposDocumento: [], departamentos: [] } }),
    esDocumentoEmpresa: () => false, terceroService: {}, toast: { error() {} },
    window: { setTimeout, clearTimeout }, sessionStorage: { setItem() {} }, PROGRESO_FACTURACION_KEY: 'draft', DATOS_FACTURACION_INVITADO_KEY: 'facturacion',
  });
  vm.runInContext(src + '\nglobalThis.hook = useDatosFacturacionInvitadoModal;', ctx);
  const props = { open: true, permitirOtro: true, initialData: datos, onContinue: async value => enviados.push(value), onOpenChange() {} };
  return { enviados, render: () => { cursor = 0; return ctx.hook(props); }, iniciar: () => { const initial = effects.splice(0); initial.forEach(fn => fn()); } };
}
test('la sesion precarga la cuenta en vez del borrador anterior y permite otro destinatario', async () => {
  const m = montar(); m.render(); m.iniciar(); await Promise.resolve(); await Promise.resolve();
  let hook = m.render();
  assert.equal(hook.draft.nombreCompleto, 'Cuenta actual');
  assert.equal(hook.draft.numeroDocumento, '123456');
  assert.equal(hook.facturarOtro, false);
  hook.cambiarDestinatario(true); hook = m.render();
  assert.equal(hook.draft.numeroDocumento, '');
  assert.equal(hook.facturarOtro, true);
  hook.setDraft({ ...inicial, ...datos, nombreCompleto: 'Otra persona', numeroDocumento: '654321' });
  hook = m.render(); await hook.handleSubmit({ preventDefault() {} });
  assert.equal(m.enviados[0].esTerceroAlterno, true);
  assert.equal(m.enviados[0].nombreCompleto, 'Otra persona');
  hook.cambiarDestinatario(false); hook = m.render();
  assert.equal(hook.draft.nombreCompleto, 'Cuenta actual');
  assert.equal(hook.facturarOtro, false);
});
