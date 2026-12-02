import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { createFrontendServer } from './azure-static-server.mjs';

// Reproducible cold-profile CDP measurement. No interactions, credentials or package installs.
// Sin argumento, la medición queda en reports/stats (ignorado por Git).
const output = process.argv[2] || 'reports/stats/stats-browser.json';
const pathname = process.argv[3] || '/public/render/home';
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const server = createFrontendServer({ root: 'dist', backendOrigin: '' });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const profile = await mkdtemp(join(tmpdir(), 'mabs-perf-'));
const child = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=0', '--window-size=1365,900', `--user-data-dir=${profile}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
let socket;
try {
  let port;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { port = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break; }
    catch { await wait(100); }
  }
  if (!port) throw new Error('Chrome debugging port unavailable');
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, reject) => { socket.onopen = done; socket.onerror = reject; });
  let nextId = 0;
  const pending = new Map();
  const resources = new Map();
  const exceptions = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const callbacks = pending.get(message.id);
      if (!callbacks) return;
      pending.delete(message.id);
      if (message.error) callbacks.reject(new Error(message.error.message));
      else callbacks.done(message.result);
    }
    if (message.method === 'Network.responseReceived') {
      const { requestId, response, type } = message.params;
      resources.set(requestId, { url: response.url, status: response.status, type, transferred: 0 });
    }
    if (message.method === 'Network.loadingFinished') {
      const resource = resources.get(message.params.requestId);
      if (resource) resource.transferred = message.params.encodedDataLength;
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((done, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, 15_000);
    pending.set(id, { done: (value) => { clearTimeout(timer); done(value); }, reject: (error) => { clearTimeout(timer); reject(error); } });
    socket.send(JSON.stringify({ id, method, params }));
  });
  await send('Network.enable');
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Performance.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 });
  await send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__mabsPerf = { lcp: 0, longTasks: [] };
    new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__mabsPerf.lcp = e.startTime; }).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver((list) => { for (const e of list.getEntries()) window.__mabsPerf.longTasks.push({start:e.startTime,duration:e.duration}); }).observe({type:'longtask',buffered:true});
  ` });
  await send('Profiler.enable');
  await send('Profiler.startPreciseCoverage', { callCount: false, detailed: true });
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}${pathname}` });
  await wait(15_000);
  const page = await send('Runtime.evaluate', { returnByValue: true, expression: `JSON.stringify({
    pathname: location.pathname, title: document.title, body: document.body.innerText.slice(0,300),
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
    vitals: window.__mabsPerf, resources: performance.getEntriesByType('resource').filter(e=>e.name.includes('/assets/')&&e.name.split('?')[0].endsWith('.js')).map(e=>({name:e.name,bytes:e.decodedBodySize,transfer:e.transferSize}))
  })` });
  const coverage = await send('Profiler.takePreciseCoverage');
  const executedCharacters = coverage.result.filter((script) => script.url.includes('/assets/')).reduce((total, script) => {
    const allRanges = script.functions.flatMap((fn) => fn.ranges);
    const points = [...new Set(allRanges.flatMap((range) => [range.startOffset, range.endOffset]))].sort((a, b) => a - b);
    for (let index = 0; index < points.length - 1; index++) {
      const start = points[index];
      const end = points[index + 1];
      const innermost = allRanges.filter((range) => range.startOffset <= start && range.endOffset >= end)
        .sort((a, b) => (a.endOffset - a.startOffset) - (b.endOffset - b.startOffset))[0];
      if (innermost?.count > 0) total += end - start;
    }
    return total;
  }, 0);
  const performance = await send('Performance.getMetrics');
  const result = {
    conditions: { viewport: '1365x900', cpuSlowdown: 4, latencyMs: 150, downloadBytesPerSecond: 200_000, windowMs: 15_000, cache: 'disabled; fresh profile', coverage: 'CDP precise coverage enabled in both runs' },
    page: JSON.parse(page.result.value),
    scripts: [...resources.values()].filter((resource) => resource.type === 'Script'),
    metrics: Object.fromEntries(performance.metrics.filter((metric) => ['ScriptDuration', 'TaskDuration', 'JSHeapUsedSize'].includes(metric.name)).map((metric) => [metric.name, metric.value])),
    executedCharacters, exceptions,
  };
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ output, scripts: result.scripts.length, pathname: result.page.pathname, fcp: result.page.fcp, lcp: result.page.vitals?.lcp, exceptions }));
} finally {
  socket?.close();
  const exited = new Promise((done) => child.once('exit', done));
  child.kill();
  await Promise.race([exited, wait(3000)]);
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  if (!resolve(profile).startsWith(resolve(tmpdir()) + sep)) throw new Error('Unexpected profile directory');
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
