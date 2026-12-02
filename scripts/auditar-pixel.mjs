import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
const python = fileURLToPath(new URL(process.platform === 'win32'
  ? '.cache/pixelwright-venv/Scripts/python.exe'
  : '.cache/pixelwright-venv/bin/python', raiz));

if (!existsSync(python)) {
  console.error('Falta el entorno de auditoría. Seguí la instalación en docs/ART_DIRECTION.md.');
  process.exitCode = 1;
} else {
  const resultado = spawnSync(python, ['scripts/auditar-pixel.py', ...process.argv.slice(2)], {
    cwd: fileURLToPath(raiz), stdio: 'inherit',
  });
  if (resultado.error) console.error(resultado.error.message);
  process.exitCode = resultado.status ?? 1;
}
