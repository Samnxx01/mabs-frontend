/**
 * Pruebas de XSS de los sumideros de HTML enriquecido, ejecutando los componentes reales en un navegador real
 * (Chrome/Edge headless). DOMPurify y las mutaciones de `innerHTML` solo se pueden comprobar con un parser de
 * navegador; no hay jsdom en el proyecto. El navegador arranca con un perfil temporal y sin DNS
 * (`--host-resolver-rules`), así que no puede contactar ningún backend ni los dominios de los payloads.
 * Si no hay navegador instalado las pruebas se omiten (se puede indicar con CHROME_PATH).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.cwd();
const navegador = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((ruta) => ruta && existsSync(ruta));

/** Cada payload llama a `__x('<nombre>')` si el navegador llega a ejecutarlo. */
const PAYLOADS = {
  script: `<script>__x('script')</script>`,
  imgOnerror: `<img src=x onerror="__x('imgOnerror')">`,
  svgOnload: `<svg onload="__x('svgOnload')"><script>__x('svgScript')</script></svg>`,
  svgAnimate: `<svg><a><animate attributeName="href" values="javascript:__x('svgAnimate')"></animate><text x="20" y="20">c</text></a></svg>`,
  enlaceJavascript: `<a href="javascript:__x('enlaceJavascript')">clic</a><a href="jav&#x09;ascript:__x('entidad')">clic</a>`,
  iframe: `<iframe src="javascript:parent.__x('iframeSrc')"></iframe><iframe srcdoc="<script>parent.__x('srcdoc')</script>"></iframe>`,
  manejadoresEnEtiquetasPermitidas: `<span onmouseover="__x('mouseover')" onclick="__x('click')">a</span><font color="red" onpointerenter="__x('pointer')">b</font>`,
  styleUrl: `<span style="background-image:url(https://example.invalid/a)">t</span>`,
  styleUrlEscapada: `<span style="background-image:u\\72l(https://example.invalid/b)">t</span>`,
  styleImageSet: `<span style="background-image:image-set('https://example.invalid/c' 1x)">t</span>`,
  sinCerrarComentario: `<img src=x onerror=__x('sinCerrar1')//`,
  sinCerrarAnidado: `<span style="color:red"><div><b><img src=x onerror=__x('sinCerrar2') `,
  // Las tres siguientes atraviesan sin cambios el saneador por expresiones regulares del backend.
  comillaSueltaBackend: `<img src=x onerror=__x('comilla1') x=y">`,
  comillaAtributoBackend: `<img src=x onerror=__x('comilla2') ">`,
  comillaSvgBackend: `<svg onload=__x('comilla3') a=b'>`,
  mxssMglyph: `<math><mtext><table><mglyph><style><img src=x onerror=__x('mxss1')>`,
  mxssStyleSvg: `<svg></p><style><a id="</style><img src=x onerror=__x('mxss2')>">`,
  mxssNoscript: `<noscript><p title="</noscript><img src=x onerror=__x('mxss3')>">`,
  mxssFormMath: `<form><math><mtext></form><form><mglyph><style></math><img src=x onerror=__x('mxss4')>`,
  plantilla: `<template><img src=x onerror=__x('plantilla')></template>`,
};

/** Formatos que produce el propio editor y que deben sobrevivir al saneado. */
const FORMATO_EDITOR = '<span style="font-weight: bold;">N</span><b>b</b><i>i</i><u>u</u>'
  + '<div style="text-align: center;">c</div><span style="color: hsl(var(--primary));">p</span>'
  + '<span style="color: rgb(255, 0, 0); font-size: 24px; font-family: &quot;Times New Roman&quot;, serif;">t</span>'
  + '<font color="#00ff00" size="5" face="Arial">f</font><br>';

const ENTRADA = `
import React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import AboutUsModal from '@/app/presentation/components/about/AboutUsModal';
import AboutUsView from '@/app/presentation/components/about/AboutUsView';
import AboutUsWidget from '@/app/presentation/components/about/AboutUsWidget';
import RichTextInput from '@/app/presentation/components/admin/RichTextInput';
import { imprimirCodigoBarrasSku, imprimirMultiplesCodigosBarras } from '@/app/presentation/pages/admin/inventario/inventarioBarcodeUtils';

const PAYLOADS = ${JSON.stringify(PAYLOADS)};
const FORMATO = ${JSON.stringify(FORMATO_EDITOR)};
let ejecutados = [];
window.__x = (nombre) => ejecutados.push(nombre);
const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));

const violaciones = () => {
  const halladas = [];
  for (const nodo of document.body.querySelectorAll('*')) {
    if (nodo.closest('[data-arnes]')) continue;
    for (const { name } of nodo.attributes) if (name.startsWith('on')) halladas.push(nodo.tagName + '[' + name + ']');
    if (/^(script|iframe|math|template|noscript|object|embed|animate|a)$/i.test(nodo.tagName)) halladas.push(nodo.tagName);
    if (getComputedStyle(nodo).backgroundImage !== 'none') halladas.push('fondo externo ' + nodo.getAttribute('style'));
  }
  return halladas;
};

const probar = async (elemento) => {
  ejecutados = [];
  const contenedor = document.createElement('div');
  document.body.appendChild(contenedor);
  const raizReact = createRoot(contenedor);
  flushSync(() => raizReact.render(elemento));
  await esperar(60);
  // Los eventos solo se disparan dentro del HTML inyectado (los contenedores de los marcadores): un clic fuera cerraría el modal.
  const marcadores = [...document.body.querySelectorAll('b')].filter((b) => b.textContent === 'MARCA');
  for (const nodo of marcadores.flatMap((marca) => [...marca.parentElement.querySelectorAll('*')])) {
    for (const tipo of ['mouseover', 'pointerenter', 'click']) nodo.dispatchEvent(new MouseEvent(tipo, { bubbles: true }));
  }
  await esperar(20);
  const resultado = { ejecutados: [...ejecutados], violaciones: violaciones(), marcas: marcadores.length };
  flushSync(() => raizReact.unmount());
  contenedor.remove();
  return resultado;
};

const contenido = (html) => ({
  imagen: '', badge: '', puntosClave: [], botonTexto: '', botonLink: '',
  tituloHtml: '<b>MARCA</b>' + html, descripcionHtml: '<b>MARCA</b>' + html,
});

const SUMIDEROS = {
  modal: (html) => <AboutUsModal contenido={contenido(html)} />,
  vista: (html) => <AboutUsView contenido={contenido(html)} />,
  widget: (html) => <AboutUsWidget contenido={contenido(html)} visual={{ render: 'TARJETA', flotante: false, cerrable: false }} />,
  editor: (html) => <RichTextInput value={'<b>MARCA</b>' + html} onChange={() => {}} />,
};

const ejecutar = async () => {
  // Control positivo: sin saneado el navegador sí ejecuta el manejador, así que el arnés detecta XSS.
  const control = document.createElement('div');
  control.setAttribute('data-arnes', '');
  document.body.appendChild(control);
  control.innerHTML = '<img src=x onerror="__x(\\'control\\')">';
  await esperar(100);
  const salida = { control: [...ejecutados], sumideros: {} };
  control.remove();

  for (const [sumidero, crear] of Object.entries(SUMIDEROS)) {
    salida.sumideros[sumidero] = {};
    for (const [nombre, html] of Object.entries(PAYLOADS)) salida.sumideros[sumidero][nombre] = await probar(crear(html));
  }

  const caja = document.createElement('div');
  document.body.appendChild(caja);
  const raizEditor = createRoot(caja);
  flushSync(() => raizEditor.render(<RichTextInput value={FORMATO} onChange={() => {}} />));
  await esperar(20);
  salida.formato = caja.querySelector('[role="textbox"]').innerHTML;
  flushSync(() => raizEditor.unmount());

  // Lo que escribe el propio editor no se reescribe: reinyectarlo perdería la selección guardada.
  let valorEmitido = '';
  function Controlado() {
    const [valor, setValor] = React.useState('');
    return <RichTextInput value={valor} onChange={(html) => { valorEmitido = html; setValor(html); }} />;
  }
  const raizControlada = createRoot(caja);
  flushSync(() => raizControlada.render(<Controlado />));
  const editor = caja.querySelector('[role="textbox"]');
  editor.innerHTML = '<span style="color: red;">propio</span>';
  const nodoEscrito = editor.firstChild;
  flushSync(() => editor.dispatchEvent(new InputEvent('input', { bubbles: true })));
  await esperar(20);
  salida.propio = { conservaNodo: editor.firstChild === nodoEscrito, valorEmitido };

  // Ventana de impresión simulada: se inspecciona el HTML que recibiría document.write.
  const malicioso = '</title></div><img src=x onerror=alert(1)><script>alert(2)</script>';
  const producto = { nombre: malicioso, sku: malicioso, codigoBarras: malicioso };
  salida.etiquetas = [imprimirCodigoBarrasSku, (p) => imprimirMultiplesCodigosBarras([p])].map((imprimir) => {
    let escrito = '';
    window.open = () => ({ document: { write: (html) => { escrito += html; }, close: () => {} } });
    imprimir(producto);
    const documento = new DOMParser().parseFromString(escrito, 'text/html');
    return {
      imagenes: documento.querySelectorAll('img, [onerror]').length,
      scripts: documento.querySelectorAll('script').length,
      nombre: documento.querySelector('.name')?.textContent,
    };
  });
  return salida;
};

const publicar = (datos) => {
  const pre = document.createElement('pre');
  pre.id = 'resultado';
  pre.textContent = btoa(unescape(encodeURIComponent(JSON.stringify(datos))));
  document.body.appendChild(pre);
};
ejecutar().then(publicar, (error) => publicar({ error: String(error && error.stack || error) }));
`;

async function ejecutarEnNavegador() {
  const paquete = await build({
    stdin: { contents: ENTRADA, resolveDir: raiz, loader: 'tsx', sourcefile: 'arnes-xss.tsx' },
    bundle: true, write: false, format: 'iife', jsx: 'automatic', logLevel: 'silent',
    alias: { '@': path.join(raiz, 'src') },
    loader: { '.css': 'empty' },
    define: { 'import.meta.env': '{}', 'process.env.NODE_ENV': '"production"' },
  });
  const carpeta = await mkdtemp(path.join(tmpdir(), 'mabs-xss-'));
  try {
    const pagina = path.join(carpeta, 'pagina.html');
    const script = paquete.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
    await writeFile(pagina, `<!doctype html><meta charset="utf-8"><body><script data-arnes>${script}</script></body>`);
    const salida = await new Promise((listo, fallo) => execFile(navegador, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-component-update', '--disable-sync',
      '--host-resolver-rules=MAP * ~NOTFOUND', `--user-data-dir=${path.join(carpeta, 'perfil')}`,
      '--virtual-time-budget=60000', '--dump-dom', pathToFileURL(pagina).href,
    ], { maxBuffer: 64 * 1024 * 1024, timeout: 90_000, windowsHide: true },
    (error, stdout) => (error ? fallo(error) : listo(stdout))));
    const codificado = salida.match(/<pre id="resultado">([A-Za-z0-9+/=]+)<\/pre>/)?.[1];
    assert.ok(codificado, 'el navegador no devolvió resultados');
    const datos = JSON.parse(Buffer.from(codificado, 'base64').toString('utf8'));
    assert.equal(datos.error, undefined);
    return datos;
  } finally {
    await rm(carpeta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

const omitir = navegador ? false : 'no hay Chrome/Edge instalado';
let ejecucion;
const resultados = () => (ejecucion ??= ejecutarEnNavegador());

test('el arnés detecta la ejecución cuando no hay saneado', { skip: omitir }, async () => {
  assert.deepEqual((await resultados()).control, ['control']);
});

// El tercer dato es el número de marcadores que debe pintar cada componente (título y descripción).
for (const [sumidero, descripcion, marcadores] of [
  ['modal', 'AboutUsModal', 2], ['vista', 'AboutUsView', 2], ['widget', 'AboutUsWidget', 2],
  ['editor', 'RichTextInput (editor del administrador)', 1],
]) {
  test(`${descripcion} no ejecuta ni conserva contenido activo`, { skip: omitir }, async () => {
    const porPayload = (await resultados()).sumideros[sumidero];
    const fallos = Object.entries(porPayload)
      .filter(([, r]) => r.ejecutados.length || r.violaciones.length)
      .map(([nombre, r]) => ({ nombre, ejecutados: r.ejecutados, violaciones: r.violaciones }));
    assert.deepEqual(fallos, []);
    const sinPintar = Object.entries(porPayload).filter(([, r]) => r.marcas < marcadores).map(([nombre]) => nombre);
    assert.deepEqual(sinPintar, [], 'el componente no llegó a renderizar el contenido');
  });
}

test('el editor conserva el formato que él mismo produce', { skip: omitir }, async () => {
  const { formato } = await resultados();
  for (const fragmento of [
    'font-weight: bold', '<b>b</b>', '<i>i</i>', '<u>u</u>', 'text-align: center', 'color: hsl(var(--primary))',
    'color: rgb(255, 0, 0)', 'font-size: 24px', 'Times New Roman', '<font color="#00ff00" size="5" face="Arial">', '<br>',
  ]) assert.ok(formato.includes(fragmento), `se perdió ${fragmento}: ${formato}`);
});

test('el editor no reinyecta lo que acaba de escribir el usuario', { skip: omitir }, async () => {
  const { propio } = await resultados();
  assert.equal(propio.conservaNodo, true);
  assert.equal(propio.valorEmitido, '<span style="color: red;">propio</span>');
});

test('las etiquetas de códigos de barras escapan nombre, SKU y código en document.write', { skip: omitir }, async () => {
  const { etiquetas } = await resultados();
  for (const etiqueta of etiquetas) {
    assert.equal(etiqueta.imagenes, 0);
    assert.equal(etiqueta.scripts, 1, 'solo debe quedar el script propio que lanza la impresión');
    assert.ok(etiqueta.nombre.includes('<img src=x onerror=alert(1)>'), 'el nombre se muestra como texto');
  }
});
