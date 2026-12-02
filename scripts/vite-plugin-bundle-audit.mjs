import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';

// Local diagnostics only: never publish source module paths with the site.
export default function bundleAuditPlugin() {
  let started;
  return {
    name: 'mabs-bundle-audit',
    apply: 'build',
    buildStart() { started = performance.now(); },
    async writeBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((item) => item.type === 'chunk').map((item) => ({
        file: item.fileName,
        entry: item.isEntry,
        imports: item.imports,
        dynamicImports: item.dynamicImports,
        bytes: Buffer.byteLength(item.code),
        gzip: gzipSync(item.code).length,
        modules: Object.entries(item.modules).map(([id, info]) => ({ id, bytes: info.renderedLength })),
      }));
      const initial = new Set();
      const visit = (file) => {
        if (initial.has(file)) return;
        const chunk = chunks.find((item) => item.file === file);
        if (!chunk) return;
        initial.add(file);
        chunk.imports.forEach(visit);
      };
      chunks.filter((item) => item.entry).forEach((item) => visit(item.file));
      // Los reportes locales se agrupan en reports/stats (ignorado por Git).
      await mkdir('reports/stats', { recursive: true });
      await writeFile('reports/stats/stats.json', JSON.stringify({
        buildMs: Math.round(performance.now() - started),
        initial: [...initial],
        initialBytes: chunks.filter((item) => initial.has(item.file)).reduce((sum, item) => sum + item.bytes, 0),
        initialGzip: chunks.filter((item) => initial.has(item.file)).reduce((sum, item) => sum + item.gzip, 0),
        chunks,
      }, null, 2));
    },
  };
}
