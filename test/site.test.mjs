// Kontrollerar att spelets filer hör ihop innan de publiceras
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import vm from 'node:vm';
import {files} from '../tools/build.mjs';
const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
const [html, sw, repair, manifest, server, pack] = await Promise.all(
  ['index.html', 'sw.js', 'uppdatera.html', 'app.webmanifest', 'server/worker.mjs', 'package.json'].map(read));
const version = html.match(/<title>Soliga Staden ([\d.]+)<\/title>/)?.[1];

test('alla skript i sidorna går att tolka', () => {
  let count = 0;
  for (const page of [html, repair]) for (const [, attributes, code] of page.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=|type="(?!text\/javascript)/.test(attributes)) continue;
    new vm.Script(code); count++;
  }
  assert.ok(count >= 3);
});

test('samma version överallt', () => {
  assert.ok(version);
  assert.equal(html.match(/id="updateMark131">([\d.]+)</)?.[1], version);
  assert.equal(sw.match(/const version = '([\d.]+)'/)?.[1], version);
  assert.equal(repair.match(/UPPDATERING · ([\d.]+)</)?.[1], version);
  assert.equal(JSON.parse(pack).version, version + '.0');
});

test('allt som sparas offline och allt i manifestet publiceras', async () => {
  const offline = [...sw.match(/const paths = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  const icons = JSON.parse(manifest).icons.map(icon => icon.src.replace('./', ''));
  for (const name of [...offline, ...icons]) assert.ok(files.includes(name === './' ? 'index.html' : name), name);
  for (const name of files) await access(new URL('../' + name, import.meta.url));
});

test('spelet och servern har samma lista med passagerarplatser', () => {
  const list = text => text.match(/seats(?:14)?\s*=\s*\[([\d,\s]+)\]/)[1].split(',').map(Number);
  assert.equal(list(server).length, 40);
  assert.deepEqual(list(html), list(server));
});
