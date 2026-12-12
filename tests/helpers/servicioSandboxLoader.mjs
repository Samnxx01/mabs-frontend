// Alternativa de pruebas sin binarios de bundling ni permisos fuera del sandbox.
// Uso: node --import ./tests/helpers/servicioSandboxLoader.mjs --test tests/inventarioProductosDominio.test.mjs
// Transpila TypeScript en memoria; conserva las aserciones y sustituye únicamente el transporte HTTP.
import { registerHooks } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

// Marca de carga: permite que las pruebas lo activen por import dinamico (activarSandboxServicios.mjs) sin duplicar los hooks.
globalThis.__servicioSandboxLoaderActivo = true;
const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const helperPath = path.join(root, 'tests', 'helpers', 'bundleServicio.mjs');
const apiPath = path.join(root, 'src', 'app', 'services', 'api.ts');
const helper = readFileSync(helperPath, 'utf8');
const funcionesRed = helper.slice(helper.indexOf('export function prepararRed'));
const registrar = `const registrar = (fn,a) => {
    (globalThis.__calls ||= []).push({fn,a});
    return globalThis.__error ? Promise.reject(globalThis.__error) : Promise.resolve(globalThis.__resp);
};`;

function localFile(base) {
    for (const candidate of [base, ...['.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.js'].map(ext => base + ext)]) {
        if (existsSync(candidate) && path.extname(candidate)) return candidate;
    }
    return null;
}

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === 'axios') return { url: 'mabs-test:axios', shortCircuit: true };
        let base;
        if (specifier.startsWith('@/')) base = path.join(root, 'src', specifier.slice(2));
        else if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) base = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
        if (base) {
            const file = localFile(base);
            if (file === helperPath) return { url: 'mabs-test:helper', shortCircuit: true };
            if (file === apiPath) return { url: 'mabs-test:api', shortCircuit: true };
            if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
        }
        return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
        if (url === 'mabs-test:api') return {
            format: 'module', shortCircuit: true,
            source: `${registrar}
                export const apiFetch=(...a)=>registrar('apiFetch',a);
                export const apiFetchPublic=(...a)=>registrar('apiFetchPublic',a);
                export const axiosClient=new Proxy({}, {get:(_,method)=>(...a)=>registrar('axiosClient.'+String(method),a)});
                export const persistHybridSpaPath=()=>{};
                export const clearHybridSpaPath=()=>{};
                export const resolveSeguridadRutasFetchOptions=()=>{
                    let hasToken=false;
                    try {hasToken=Boolean(String(globalThis.localStorage?.getItem('token')||'').trim());} catch {}
                    return {useAuth:hasToken,logoutOn401:hasToken};
                };`,
        };
        if (url === 'mabs-test:axios') return {
            format: 'module', shortCircuit: true,
            source: `${registrar} export default new Proxy(function(){}, {
                get:(_,method)=>(...a)=>registrar('axios.'+String(method),a),
                apply:(_,__,a)=>registrar('axios',a)
            });`,
        };
        if (url === 'mabs-test:helper') return {
            format: 'module', shortCircuit: true,
            source: `import path from 'node:path'; import {pathToFileURL} from 'node:url';
                let contador=0;
                export async function cargarServicio(ruta,extra='') {
                    const url=pathToFileURL(path.resolve(ruta));
                    url.searchParams.set('codigoExtra',extra);
                    url.searchParams.set('instancia',String(contador++));
                    return import(url.href);
                }
                ${funcionesRed}`,
        };
        if (url.startsWith('file:') && /.tsx?$/.test(fileURLToPath(url))) {
            const extra = new URL(url).searchParams.get('codigoExtra') || '';
            const source = (readFileSync(fileURLToPath(url), 'utf8') + '\n' + extra)
                .replace(/import.meta.env.([A-Za-z0-9_]+)/g, (_, key) => JSON.stringify(`simulado-${key}`))
                .replaceAll('import.meta.env', '{}');
            return {
                format: 'module', shortCircuit: true,
                source: ts.transpileModule(source, { fileName: fileURLToPath(url), compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText,
            };
        }
        return nextLoad(url, context);
    },
});
