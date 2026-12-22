// Hämtar den publicerade sidan och servern och jämför med versionen i repot.
import {readFile} from 'node:fs/promises';
const address = process.argv[2];
const version = JSON.parse(await readFile(new URL('../package.json', import.meta.url))).version.replace(/\.0$/, '');
const title = async () => (await (await fetch(address + '?t=' + Date.now())).text()).match(/<title>([^<]*)<\/title>/)?.[1];
let seen = '';
for (let i = 0; i < 12 && seen !== 'Soliga Staden ' + version; i++) {
  if (i) await new Promise(done => setTimeout(done, 5000));
  try { seen = await title() ?? 'ingen titel'; } catch (error) { seen = String(error); }
}
if (seen !== 'Soliga Staden ' + version) throw Error('Sidan visar "' + seen + '", väntade version ' + version);
// Skapa och lämna ett rum, så att även serverdelen är provad
const call = body => fetch(address + 'api/room', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)});
const made = await call({op: 'create', p: [0, 0, 0, 0, -1]}), room = await made.json();
if (!made.ok || !/^[a-f0-9]{24}$/.test(room.code)) throw Error('Spela ihop svarade ' + made.status + ' ' + JSON.stringify(room));
await call({op: 'leave', code: room.code, sid: room.sid});
const save = await fetch(address + 'api/load', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({auth: '0'.repeat(64)})});
if (save.status !== 404) throw Error('Molnsparningen svarade ' + save.status + ', väntade 404 för en okänd kod');
console.log('Version ' + version + ' ligger ute. Spela ihop och molnsparningen svarar.');
