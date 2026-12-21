// Runtime mínimo para comprobar hooks reales sin navegador, bundling ni red.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

export function cargarTsPuro(url, modulos = {}, globales = {}) {
  const codigo = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, reportDiagnostics: true,
  });
  const errores = codigo.diagnostics?.filter(d => d.category === ts.DiagnosticCategory.Error) || [];
  if (errores.length) throw new Error(ts.flattenDiagnosticMessageText(errores[0].messageText, '\n'));
  const exports = {};
  vm.runInNewContext(codigo.outputText, { ...globales, exports, require: nombre => {
    if (!(nombre in modulos)) throw new Error(`Import sin simular: ${nombre}`);
    return modulos[nombre];
  } });
  return exports;
}

export function montarHookPuro(url, nombre, propsIniciales = {}, modulos = {}, globales = {}, adaptarProps = props => props, ...argumentos) {
  let props = propsIniciales;
  const slots = [];
  let indice = 0;
  let efectos = [];
  const cambia = (a, b) => !a || !b || a.length !== b.length || b.some((v, i) => v !== a[i]);
  const react = {
    useState(valor) {
      const i = indice++;
      if (!(i in slots)) slots[i] = typeof valor === 'function' ? valor() : valor;
      return [slots[i], nuevo => { slots[i] = typeof nuevo === 'function' ? nuevo(slots[i]) : nuevo; }];
    },
    useRef(valor) { const i = indice++; return slots[i] ||= { current: valor }; },
    useMemo(crear, deps) {
      const i = indice++;
      if (!slots[i] || cambia(slots[i].deps, deps)) slots[i] = { deps, valor: crear() };
      return slots[i].valor;
    },
    useCallback(fn, deps) { return react.useMemo(() => fn, deps); },
    useEffect(fn, deps) {
      const i = indice++;
      if (!slots[i] || cambia(slots[i].deps, deps)) efectos.push(() => {
        slots[i]?.limpiar?.(); slots[i] = { deps, limpiar: fn() };
      });
    },
  };
  // Permite cargar hooks auxiliares reales con el mismo runtime de React que el hook principal.
  const dependencias = typeof modulos === 'function' ? modulos(react) : modulos;
  const modulo = cargarTsPuro(url, { ...dependencias, react }, globales);
  const render = (cambios = {}) => {
    props = { ...props, ...cambios }; indice = 0;
    const estado = modulo[nombre](adaptarProps(props), ...argumentos);
    const pendientes = efectos; efectos = [];
    for (const ejecutar of pendientes) ejecutar();
    return estado;
  };
  return { render, async asentar() {
    let estado;
    for (let i = 0; i < 5; i++) { await new Promise(resolve => setImmediate(resolve)); estado = render(); }
    return estado;
  }, desmontar() { for (const slot of slots) slot?.limpiar?.(); } };
}
