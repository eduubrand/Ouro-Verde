/* Porta de entrada na Cloudflare: recebe tudo que comeca com /api (ver wrangler.jsonc). */

import "./banco-neon.js";
import { app } from "./app.js";

export default app;
