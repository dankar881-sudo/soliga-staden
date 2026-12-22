// Kör serverkoden med en enkel databas och enkla rum i minnet
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, {GameRoom} from '../server/worker.mjs';

function setup() {
  const saves = new Map(), rooms = new Map();
  const DB = {prepare: sql => ({bind: (...a) => ({
    first: async () => { const row = saves.get(a[0]); return row ? {...row} : null; },
    run: async () => {
      if (sql.startsWith('INSERT')) {
        if (saves.has(a[0])) return {meta: {changes: 0}};
        saves.set(a[0], {rev: 1, packet: a[1]}); return {meta: {changes: 1}};
      }
      const row = saves.get(a[1]);
      if (!row || row.rev !== a[2]) return {meta: {changes: 0}};
      row.rev++; row.packet = a[0]; return {meta: {changes: 1}};
    }
  })})};
  const ROOMS = {idFromName: name => name, get: name => {
    if (!rooms.has(name)) rooms.set(name, new GameRoom({getWebSockets: () => []}));
    return {fetch: (url, init) => rooms.get(name).fetch(new Request(url, init))};
  }};
  const env = {DB, ROOMS, ASSETS: {fetch: async () => new Response('sidan')}};
  return async (op, body, origin) => {
    const response = await worker.fetch(new Request('https://spelet.test/api/' + op, {method: 'POST',
      headers: {'content-type': 'application/json', ...(origin ? {origin} : {})}, body: JSON.stringify(body)}), env);
    return {status: response.status, data: await response.json()};
  };
}
const taxi = 10, digger = 27;   // platser i fordonslistan: taxin tar tre passagerare, grävmaskinen ingen

test('fyra spelare får plats i ett rum, den femte nekas', async () => {
  const api = setup(), {data: {code}} = await api('room', {op: 'create', p: [0, 0, 0, 0, -1]});
  assert.match(code, /^[a-f0-9]{24}$/);
  for (let i = 0; i < 3; i++) assert.equal((await api('room', {op: 'join', code, p: [i, 0, 0, 0, -1]})).status, 200);
  assert.equal((await api('room', {op: 'join', code, p: [9, 0, 0, 0, -1]})).status, 409);
});

test('en passagerare följer med bilen och kan kliva av', async () => {
  const api = setup(), driver = (await api('room', {op: 'create', p: [5, 0, 5, 0, taxi]})).data;
  const friend = (await api('room', {op: 'join', code: driver.code, p: [0, 0, 0, 0, -1]})).data;
  const on = (await api('room', {op: 'board', code: driver.code, sid: friend.sid, driver: driver.me.id})).data;
  assert.equal(on.me.ride, driver.me.id);
  await api('room', {op: 'move', code: driver.code, sid: driver.sid, p: [50, 0, 60, 1, taxi]});
  const off = (await api('room', {op: 'exit', code: driver.code, sid: friend.sid})).data;
  assert.equal(off.me.ride, null);
  assert.deepEqual(off.me.p.slice(0, 3), [50, 0, 60]);
});

test('ett fordon utan passagerarplats nekar', async () => {
  const api = setup(), driver = (await api('room', {op: 'create', p: [5, 0, 5, 0, digger]})).data;
  const friend = (await api('room', {op: 'join', code: driver.code, p: [0, 0, 0, 0, -1]})).data;
  assert.equal((await api('room', {op: 'board', code: driver.code, sid: friend.sid, driver: driver.me.id})).status, 409);
});

test('molnsparningen skriver aldrig över en nyare version', async () => {
  const api = setup(), auth = 'ab'.repeat(32), packet = 'A'.repeat(64);
  assert.equal((await api('load', {auth})).status, 404);
  assert.deepEqual((await api('save', {auth, rev: 0, packet})).data, {rev: 1});
  assert.deepEqual((await api('save', {auth, rev: 1, packet: 'B'.repeat(64)})).data, {rev: 2});
  assert.equal((await api('save', {auth, rev: 1, packet})).status, 409);
  assert.deepEqual((await api('load', {auth})).data, {rev: 2, packet: 'B'.repeat(64)});
});

test('andra webbplatser och trasiga anrop nekas', async () => {
  const api = setup();
  assert.equal((await api('room', {op: 'create', p: [0, 0, 0, 0, -1]}, 'https://annan.test')).status, 403);
  assert.equal((await api('room', {op: 'create', p: [0, 0, 0, 0, 40]})).status, 400);
  assert.equal((await api('load', {auth: 'fel'})).status, 400);
});
