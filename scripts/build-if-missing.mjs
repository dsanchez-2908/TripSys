// Compila API y SPA al terminar `pnpm install` si todavía no existe el build.
// Hostinger (preset Express) solo instala dependencias y arranca: sin este paso `apps/api/dist/main.js` no existiría.
// En desarrollo, una vez compilado, el archivo ya existe y el paso se omite.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

if (existsSync('apps/api/dist/main.js') && existsSync('apps/web/dist/index.html')) {
  process.exit(0);
}

console.log('Compilando API y SPA (no se encontró el build)...');
const result = spawnSync('pnpm', ['-r', 'build'], { stdio: 'inherit', shell: true });
process.exit(result.status ?? 1);
