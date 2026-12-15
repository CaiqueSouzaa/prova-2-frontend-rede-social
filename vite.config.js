import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import fs from 'node:fs'

// 404.html fica solto na raiz de resources/ (junto com os .html de entrada), não numa pasta public/,
// então o mecanismo padrão de "publicDir" do Vite não o copia sozinho. Esse plugin copia esses caminhos
// específicos pra dentro do outDir a cada build (inclusive em --watch).
function copyStaticAssets(root, outDir, items) {
    return {
        name: 'copy-static-assets',
        closeBundle() {
            const resolvedRoot = path.resolve(__dirname, root)
            const resolvedOutDir = path.resolve(resolvedRoot, outDir)
            for (const item of items) {
                fs.cpSync(
                    path.join(resolvedRoot, item),
                    path.join(resolvedOutDir, item),
                    { recursive: true }
                )
            }
        }
    }
}

// O HMR repassa /api e /socket.io ao nginx, que aplica as mesmas regras do site (tira o /api, bloqueia o /metrics):
// assim o cliente Axios usa baseURL "/api" e o cookie auth_token nos dois modos
const nginx = (process.env.IS_DOCKER === "true") ? "http://nginx_host:80" : "http://localhost:8080"

export default defineConfig({
    root: 'resources',
    plugins: [
        react(),
        copyStaticAssets('resources', '../public', ['404.html'])
    ],
    server: {
        open: (process.env.IS_DOCKER !== "true"),
        hmr: true,
        host: true,
        port: (process.env.IS_DOCKER === "true") ? 5172 : 5173,
        proxy: {
            '/api': nginx,
            '/socket.io': { target: nginx, ws: true }
        }
    },
    build: {
        outDir: '../public',
        emptyOutDir: true,
        manifest: true,
        rollupOptions: {
            // Uma entrada por view: cada uma vira um .html em public/, que o nginx serve (/login abre login.html)
            input: [
                "./resources/index.html",
                "./resources/login.html",
                "./resources/signup.html",
                "./resources/users.html",
                "./resources/profile.html",
                "./resources/me.html",
                "./resources/picture.html",
                "./resources/my-posts.html",
                "./resources/groups.html",
                "./resources/my-groups.html",
                "./resources/search.html",
                "./resources/chat.html",
                "./resources/notifications.html"
            ],
            output: {
                assetFileNames: 'src/[name].[hash][extname]',
                entryFileNames: 'src/[name].[hash].js',
                chunkFileNames: 'src/[name].[hash].js',
            }
        }
    }
})
