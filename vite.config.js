import { defineConfig, loadEnv } from "vite";
import { crearLoggerVitePrivado } from './scripts/vite-logger-privado.mjs';
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import seoHtmlPlugin from "./scripts/vite-plugin-seo-html.mjs";
import manifiestoEndpointsPlugin from "./scripts/vite-plugin-manifiesto-endpoints.mjs";
import { visualizer } from "rollup-plugin-visualizer";
import bundleAuditPlugin from "./scripts/vite-plugin-bundle-audit.mjs";
import { resolveSeoBuildApi } from "./scripts/seo-build-config.mjs";

const buildId = process.env.WEBSITE_DEPLOYMENT_ID
    || process.env.BUILD_BUILDID
    || new Date().toISOString();

const versionManifestPlugin = {
    name: "mabs-version-manifest",
    generateBundle() {
        this.emitFile({
            type: "asset",
            fileName: "version.json",
            source: JSON.stringify({ buildId }),
        });
    },
};

export default defineConfig(({ mode, command }) => {
    return ({
    // En desarrollo la terminal se muestra completa (logger propio de Vite); el build usa diagnósticos saneados.
    customLogger: command === 'serve' ? undefined : crearLoggerVitePrivado(),
    // Etiquetas SEO estáticas en index.html (título, descripción, verificación): leen la API del entorno de build.
    plugins: [
        react(),
        versionManifestPlugin,
        // Manifiesto de endpoints por página (auto-vínculo DIOS): se regenera solo al arrancar, compilar y editar.
        manifiestoEndpointsPlugin(),
        seoHtmlPlugin(resolveSeoBuildApi(mode, process.cwd())),
        ...(process.env.ANALYZE === "true" ? [
            visualizer({ filename: "reports/stats/stats.html",gzipSize: true, brotliSize: true, open: false }),
            bundleAuditPlugin(),
        ] : []),
    ],
    define: {
        'import.meta.env.SiteKey': JSON.stringify(process.env.SiteKey || loadEnv(mode, process.cwd(), 'SiteKey').SiteKey || ''),
        __APP_BUILD_ID__: JSON.stringify(buildId),
    },
    resolve: {
        alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    // Vite 7 compila por defecto para navegadores muy recientes (Chrome 107+/Safari 16+): en celulares con Android
    // WebView o iOS antiguos el bundle no se interpreta y queda la pantalla en blanco. Se baja el objetivo; esbuild
    // transpila la sintaxis nueva (?., ??, clases con static, etc.) a la que entienden esos navegadores.
    build: {
        target: ["es2019", "chrome80", "safari13", "firefox78", "edge88"],
        cssTarget: "chrome80",
        // Sin mapas de código: no se publica el código fuente original.
        sourcemap: false,
        // Librerías que ya forman parte del arranque, en archivos propios: se descargan en paralelo y siguen en
        // caché tras un despliegue que solo cambia código de la aplicación. No agrupar aquí librerías diferidas.
        rollupOptions: {
            output: {
                manualChunks: (id) => {
                    const paquete = id.split(String.fromCharCode(92)).join('/').split('node_modules/').pop().split('/')[0];
                    if (['react', 'react-dom', 'scheduler', 'react-router', 'react-router-dom'].includes(paquete)) return 'base-react';
                    if (['axios', 'socket.io-client', 'socket.io-parser', 'engine.io-client', 'engine.io-parser'].includes(paquete)) return 'base-red';
                    return undefined;
                },
            },
        },
    },
    // En producción se eliminan log/info/debug (imprimen ids, sesión y diagnósticos). warn y error se conservan.
    esbuild: mode === "production"
        ? { pure: ["console.log", "console.info", "console.debug"] }
        : {},
    // Las paginas se cargan por glob perezoso y las rutas se resuelven contra el
    // backend, asi que Vite no ve estas dependencias al arrancar: las descubre al
    // entrar a la vista y re-optimiza en caliente, invalidando los chunks ya
    // servidos (504 Outdated Optimize Dep). Declararlas las pre-empaqueta de una.
    optimizeDeps: {
        include: ["jsbarcode"],
    },
    server: {
        proxy: {
            "/api": {
                // Entorno local: backend en localhost:8080 (PORT del .env del servidor).
                target: "http://localhost:8080",
                changeOrigin: true,
                secure: false,
                // Añadimos esto para asegurarnos de que reconozca la ruta
                configure: (proxy, _options) => {
                    proxy.on('error', (err, _req, _res) => {
                        console.error('[HTTP]', { datos: err });
                    });
                },
            },
            "/socket.io": {
                target: "http://localhost:8080",
                ws: true,
                changeOrigin: true,
                secure: false,
            },
        },
    },
});
});
