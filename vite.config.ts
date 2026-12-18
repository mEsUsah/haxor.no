import { defineConfig, type Plugin } from "vite";
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite';
import dotenv from 'dotenv';
import fs from 'fs';

function liveReload(paths: string[]): Plugin {
    return {
        name: 'live-reload',
        configureServer({ watcher, ws }) {
            watcher.add(paths);
            watcher.on('change', (file) => {
                if (paths.some(p => file.endsWith(p.replace(/.*\*\*\/\*/, '')))) {
                    ws.send({ type: 'full-reload', path: file });
                }
            });
        }
    };
}

// https://vitejs.dev/config/
export default () => {
    Object.assign(process.env, dotenv.parse(fs.readFileSync(`${__dirname}/.env`)));
    const serverPort = Number(process.env['VITE_PORT_HTTP'] || 3000);
    const publicPort = Number(process.env['VITE_PORT_HTTPS'] || 3001);
    const primarySiteUrl = (process.env['PRIMARY_SITE_URL'] || 'https://localhost').replace(/\/$/, '');
    const origin = `${primarySiteUrl}:${publicPort}`;
    const allowedHost = new URL(primarySiteUrl).hostname;

    return defineConfig({
        plugins: [
            tailwindcss(),
            vue(),
            liveReload([
                __dirname + '/templates/**/*.twig',
            ]),
        ],

        resolve: {
            extensions: ['.ts', '.js', '.vue', '.json'],
            alias: {
                'vue': 'vue/dist/vue.esm-bundler.js',
            },
        },

        // web/ is served as-is by the web server; letting Vite see it resolves
        // absolute URLs like /resources/svg/*.svg without copying anything.
        publicDir: 'web',

        build: {
            copyPublicDir: false,
            manifest: "manifest.json",
            outDir: 'web/dist/',
            rollupOptions: {
                input: {
                    site: './resources/js/site.ts',
                    phoneticAlphabet: './resources/js/portfolio/phonenticAlphabet/index.ts',
                    qCodes: './resources/js/portfolio/qCodes/index.ts',
                    prefix2netmask: './resources/js/portfolio/prefix2netmask/index.ts',
                    service2port: './resources/js/portfolio/service2port/index.ts',
                    styles: './resources/css/site.css',
                },
                output: {
                    // entryFileNames: `js/site.js`,
                    // assetFileNames: `[ext]/site.[ext]`
                },
            },
        },

        server: {
            cors: {
                origin: primarySiteUrl,
            },
            allowedHosts: [allowedHost],
            host: '0.0.0.0',
            port: serverPort,
            strictPort: true, 
            hmr: {
                host: allowedHost,
                clientPort: publicPort,
                protocol: 'wss',
            },
            
            // Defines the origin of the CSS asset URLs during development
            origin: origin,
            proxy: {
                 '/resources/svg': {
                     target: 'http://localhost/resources/svg/',
                     changeOrigin: true,
                     rewrite: (path) => path.replace(/^\/resources\/svg/, ''),
                 },
             },
        },
    })
}