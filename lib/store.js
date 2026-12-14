// Upstash Redis when its keys are set, otherwise a local file for development.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CLAIMS = 'tn:isb:claims',
  donors = (n) => `tn:isb:donors:${n}`;

async function redis(...cmds) {
  const r = await fetch(url + '/pipeline', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error('storage ' + r.status);
  return (await r.json()).map((x) => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}
const remote = {
  async all() {
    const [flat] = await redis(['HGETALL', CLAIMS]);
    const out = {};
    for (let i = 0; i < flat.length; i += 2) out[flat[i]] = JSON.parse(flat[i + 1]);
    const ids = Object.keys(out);
    if (ids.length)
      (await redis(...ids.map((i) => ['LRANGE', donors(i), 0, -1]))).forEach((l, i) => {
        out[ids[i]].donors = l.map((x) => JSON.parse(x));
      });
    return out;
  },
  async claim(n, c) {
    const [r] = await redis(['HSETNX', CLAIMS, n, JSON.stringify(c)]);
    return r === 1;
  },
  async release(n, key) {
    // One step on the server, so a donor joining at the same moment is never lost.
    const lua =
      "local c=redis.call('HGET',KEYS[1],ARGV[1]) if not c or cjson.decode(c).key~=ARGV[2] or redis.call('LLEN',KEYS[2])>0 then return 0 end return redis.call('HDEL',KEYS[1],ARGV[1])";
    const [r] = await redis(['EVAL', lua, 2, CLAIMS, donors(n), n, key]);
    return r === 1;
  },
  async busy(who) {
    const k = `tn:rate:${who}`;
    const [n] = await redis(['INCR', k], ['EXPIRE', k, 600, 'NX']);
    return n > 80;
  },
  async join(n, d) {
    await redis(['RPUSH', donors(n), JSON.stringify(d)]);
  },
  async leave(n, id) {
    const [l] = await redis(['LRANGE', donors(n), 0, -1]);
    const hit = l.find((x) => JSON.parse(x).id === id);
    if (hit) await redis(['LREM', donors(n), 1, hit]);
    return !!hit;
  },
};
const FILE = process.env.TN_FILE || '.data/nights.json';
const read = () => {
  try {
    return JSON.parse(readFileSync(FILE, 'utf8'));
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
};
const write = (x) => {
  mkdirSync(FILE.replace(/[\\/][^\\/]*$/, ''), { recursive: true });
  writeFileSync(FILE, JSON.stringify(x));
};
const local = {
  async all() {
    return read();
  },
  async claim(n, c) {
    const x = read();
    if (x[n]) return false;
    x[n] = { ...c, donors: [] };
    write(x);
    return true;
  },
  async release(n, key) {
    const x = read();
    if (!x[n] || x[n].key !== key || x[n].donors.length) return false;
    delete x[n];
    write(x);
    return true;
  },
  async busy() {
    return false;
  },
  async join(n, d) {
    const x = read();
    x[n].donors.push(d);
    write(x);
  },
  async leave(n, id) {
    const x = read(),
      l = x[n]?.donors ?? [],
      i = l.findIndex((d) => d.id === id);
    if (i < 0) return false;
    l.splice(i, 1);
    write(x);
    return true;
  },
};
// On Vercel a local file would silently lose sign-ups, so refuse instead.
export const store = url && token ? remote : process.env.VERCEL ? null : local;
