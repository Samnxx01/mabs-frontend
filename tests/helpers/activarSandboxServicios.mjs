// Activa el cargador de servicios simulado (servicioSandboxLoader.mjs) desde la propia prueba, para que
// `node --test tests/*.test.mjs` funcione sin `--import`. Resuelve el alias `@/` y los imports sin extension
// de los servicios TypeScript y sustituye `api.ts` por el transporte simulado (globalThis.__calls/__resp/__error).
//
// Uso: al inicio de la prueba, ANTES de importar cualquier servicio de `src/`, y siempre con import dinamico
// (los registerHooks solo afectan a los modulos que se resuelven despues de registrarlos):
//   await import('./helpers/activarSandboxServicios.mjs');
//   const servicio = await import('../src/app/services/...ts');
// Si el cargador ya se activo con `--import`, no se registra por segunda vez.
if (!globalThis.__servicioSandboxLoaderActivo) await import('./servicioSandboxLoader.mjs');
