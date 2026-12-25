import react from "@vitejs/plugin-react";
import { getRequestListener } from "@hono/node-server";
import { defineConfig } from "vite";

/* No computador, "npm run dev" liga o site e a API juntos, no mesmo endereco. */
function apiLocal() {
    return {
        name: "api-local",
        apply: "serve",
        configureServer(vite) {
            const atender = getRequestListener(async (requisicao) => {
                const { app } = await vite.ssrLoadModule("/servidor/local.js");
                return app.fetch(requisicao);
            });
            vite.middlewares.use((req, res, proximo) =>
                req.url.startsWith("/api/") ? atender(req, res) : proximo());
        }
    };
}

export default defineConfig({
    plugins: [react(), apiLocal()],
    server: { port: 5173, watch: { ignored: ["**/dados-locais/**"] } }
});
