// Samlar filerna som ska ut på nätet i dist/. Servern, testerna och resten av repot följer inte med.
import {cp, mkdir, rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
export const files = ['index.html', 'uppdatera.html', 'installation.js', 'sw.js', 'app.webmanifest',
  'ikon-192.png', 'ikon-512.png', 'ikon-maskbar.png', 'ikon-apple.png', 'THREE-LICENSE.txt', 'ROCKETBOX-LICENSE.txt'];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../', import.meta.url), dist = new URL('dist/', root);
  await rm(dist, {recursive: true, force: true});
  await mkdir(dist);
  for (const file of files) await cp(new URL(file, root), new URL(file, dist));
  console.log(files.length + ' filer i dist/');
}
