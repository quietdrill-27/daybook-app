/* Daybook: an offline-first notebook shell.
   All content and data live in a private GitHub repo that the user picks at unlock.
   This file holds no content of its own. */
'use strict';
const APP_VERSION = '1.4.0';

/* ---------------- small helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ym = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const parseDay = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayDiff = (a, b) => Math.round((parseDay(ymd(a)) - parseDay(ymd(b))) / 864e5);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const monthLabel = k => { const [y, m] = k.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const dayLabel = d => `${WD[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const isoWeek = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-W${pad(Math.ceil(((t - y0) / 864e5 + 1) / 7))}`; };
const ago = t => { if (!t) return 'never'; const s = Math.round((Date.now() - t) / 1000); if (s < 45) return 'just now'; const m = Math.round(s / 60); if (m < 60) return `${m} min ago`; const h = Math.round(m / 60); if (h < 24) return `${h} h ago`; return new Date(t).toLocaleDateString(); };
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const enc = new TextEncoder(), dec = new TextDecoder();
const b64FromBytes = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const bytesFromB64 = b => { const s = atob(String(b).replace(/\s/g, '')); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };
const sortKeys = o => Object.keys(o).sort().reduce((a, k) => (a[k] = o[k], a), {});
const ICONS = {
  today: '<path d="M4 6h16M4 12h10M4 18h7"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M17.2 16.5l1 1 1.6-1.9"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  track: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  library: '<path d="M5 4.5A1.5 1.5 0 016.5 3H19v15H6.5A1.5 1.5 0 005 19.5z"/><path d="M5 19.5A1.5 1.5 0 006.5 21H19M9 7h6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  book: '<path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z"/><path d="M12 6.5v13"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
  sync: '<path d="M20 11a8 8 0 00-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0014.3 4.9L20 16M20 20v-4h-4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'
};
const svg = (name, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${ICONS[name] || ''}</svg>`;

/* ---------------- storage (IndexedDB) ---------------- */
const DB = (() => {
  let p;
  const open = () => p || (p = new Promise((res, rej) => {
    const r = indexedDB.open('daybook', 1);
    r.onupgradeneeded = () => { const d = r.result; for (const s of ['kv', 'files', 'blobs']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const run = async (store, mode, fn) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const s = t.objectStore(store); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error); }); };
  return {
    get: (k, s = 'kv') => run(s, 'readonly', st => st.get(k)),
    set: (k, v, s = 'kv') => run(s, 'readwrite', st => st.put(v, k)),
    del: (k, s = 'kv') => run(s, 'readwrite', st => st.delete(k)),
    all: async (s) => { const d = await open(); return new Promise((res, rej) => { const t = d.transaction(s, 'readonly'); const st = t.objectStore(s); const out = {}; const c = st.openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); }); },
    clear: s => run(s, 'readwrite', st => st.clear())
  };
})();

/* ---------------- state ---------------- */
const DEFAULT_LOCAL = {conn: null, me: null, theme: 'auto', size: 'm', accent: 'teal', autoSync: true, syncEvery: 5, startTab: 'today', hints: true, audioMax: 5, photoSize: 1600, haptics: true, confirmDeletes: true, since: 0, lastBackup: 0, backupSnooze: 0, rem: {}};
let L = {...DEFAULT_LOCAL};      // this phone only (never synced)
let CONTENT = null;               // content file from the private repo
let CONTENT_SHA = null;
let FILES = {};                   // path -> {sha, records:{key:{v,t,by}}}
let OPS = [];                     // pending record changes [{id,path,key,t}]
let MEDIAQ = [];                  // pending file uploads/deletes [{id,op,path,mime}]
let POS = {};                     // flow position per day (this phone)
const SYNC = {state: 'idle', last: 0, error: '', busy: false, again: false};
const UI = {setOpen: new Set(), tab: 'today', day: new Date(), planPath: [], trackSeg: 'together', budgetMonth: ym(new Date()), libQuery: '', ideaTag: {}, showAllIdeas: {}, rec: null};
let installPrompt = null;

const P = {
  log: d => `data/log/${ym(d)}.json`, track: 'data/track.json', budget: 'data/budget.json', shared: 'data/settings.json', custom: 'data/custom.json'
};
const CONTENT_DEFAULT = 'content/planner.json';

async function saveLocal() { await DB.set('local', L); }
async function persistFile(path) { await DB.set(path, FILES[path], 'files'); }
async function persistQueues() { await DB.set('ops', OPS); await DB.set('mediaq', MEDIAQ); }

function getRec(path, key) { const r = FILES[path]?.records?.[key]; return r && r.v != null ? r.v : undefined; }
function getMeta(path, key) { return FILES[path]?.records?.[key]; }
function entries(path, prefix = '') { const out = []; const recs = FILES[path]?.records || {}; for (const k in recs) if (k.startsWith(prefix) && recs[k].v != null) out.push([k, recs[k].v, recs[k]]); return out; }
async function put(path, key, v) {
  const f = FILES[path] || (FILES[path] = {sha: null, records: {}});
  f.records[key] = {v: v === undefined ? null : v, t: Date.now(), by: L.me || 'me'};
  OPS = OPS.filter(o => !(o.path === path && o.key === key));
  OPS.push({id: uid(), path, key, t: Date.now()});
  await persistFile(path); await persistQueues();
  flashSaved(); scheduleSync();
}
const shared = k => getRec(P.shared, k);
const setShared = (k, v) => put(P.shared, k, v);

/* ---------------- GitHub ---------------- */
class GHError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
async function gh(path, {method = 'GET', body, raw = false, conn = L.conn} = {}) {
  const url = `https://api.github.com${path}`;
  const headers = {'Accept': raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'Authorization': `Bearer ${conn.token}`};
  if (body) headers['Content-Type'] = 'application/json';
  let res;
  try { res = await fetch(url, {method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store'}); }
  catch (e) { throw new GHError(0, 'No connection'); }
  if (!res.ok) { let m = ''; try { m = (await res.json()).message || ''; } catch (e) {} throw new GHError(res.status, m || res.statusText); }
  try { const ex = res.headers.get('github-authentication-token-expiration'); if (ex && conn === L.conn && L.conn && !L.conn.expiresManual) { const day = ex.slice(0, 10); if (L.conn.expires !== day) { L.conn.expires = day; saveLocal(); } } } catch (e) {}
  if (res.status === 204) return null;
  return raw ? res.arrayBuffer() : res.json();
}
const repoPath = (c = L.conn) => `/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`;
const encPath = p => p.split('/').map(encodeURIComponent).join('/');
async function ghTree() {
  try { const t = await gh(`${repoPath()}/git/trees/${encodeURIComponent(L.conn.branch || 'main')}?recursive=1`); const out = {}; for (const x of t.tree) if (x.type === 'blob') out[x.path] = x.sha; return out; }
  catch (e) { if (e.status === 409 || e.status === 404) return {}; throw e; }
}
async function ghBlobText(sha) { const b = await gh(`${repoPath()}/git/blobs/${sha}`); return dec.decode(bytesFromB64(b.content)); }
async function ghGet(path) { try { const r = await gh(`${repoPath()}/contents/${encPath(path)}?ref=${encodeURIComponent(L.conn.branch || 'main')}`); return {sha: r.sha, text: r.content ? dec.decode(bytesFromB64(r.content)) : null}; } catch (e) { if (e.status === 404) return null; throw e; } }
async function ghPut(path, b64, message, sha) {
  const body = {message, content: b64, branch: L.conn.branch || 'main'};
  if (sha) body.sha = sha;
  if (L.conn.user) body.committer = body.author = L.conn.user;
  try { return await gh(`${repoPath()}/contents/${encPath(path)}`, {method: 'PUT', body}); }
  catch (e) { if (e.status === 422 && /branch/i.test(e.message)) { delete body.branch; return gh(`${repoPath()}/contents/${encPath(path)}`, {method: 'PUT', body}); } throw e; }
}
async function ghDelete(path, sha, message) { const body = {message, sha, branch: L.conn.branch || 'main'}; if (L.conn.user) body.committer = body.author = L.conn.user; return gh(`${repoPath()}/contents/${encPath(path)}`, {method: 'DELETE', body}); }

/* ---------------- sync ---------------- */
function mergeRecords(a = {}, b = {}) {
  const out = {...a};
  for (const k in b) { const r = b[k], cur = out[k]; if (!r || typeof r.t !== 'number') continue; if (!cur || r.t > cur.t || (r.t === cur.t && String(r.by) > String(cur.by))) out[k] = r; }
  return out;
}
const serialize = recs => JSON.stringify({format: 'daybook-records/1', records: sortKeys(recs)}, null, 1) + '\n';
function parseRecords(text) { try { const j = JSON.parse(text); return j.records || {}; } catch (e) { return {}; } }
const waiting = () => OPS.length + MEDIAQ.length;
const scheduleSync = debounce(() => { if (L.autoSync) sync('change'); }, 2500);

async function sync(reason) {
  if (!L.conn?.token) return;
  if (SYNC.busy) { SYNC.again = true; return; }
  if (!navigator.onLine) { SYNC.state = 'offline'; badge(); return; }
  SYNC.busy = true; SYNC.state = 'syncing'; SYNC.error = ''; badge();
  let pulled = false;
  try {
    const tree = await ghTree();
    const contentPath = L.conn.contentPath || CONTENT_DEFAULT;
    if (tree[contentPath] && tree[contentPath] !== CONTENT_SHA) {
      const txt = await ghBlobText(tree[contentPath]);
      const c = JSON.parse(txt); CONTENT = c; CONTENT_SHA = tree[contentPath];
      await DB.set('content', {sha: CONTENT_SHA, content: c}); pulled = true;
    }
    for (const [p, sha] of Object.entries(tree)) {
      if (!p.startsWith('data/') || !p.endsWith('.json')) continue;
      if (FILES[p]?.sha === sha) continue;
      const remote = parseRecords(await ghBlobText(sha));
      FILES[p] = {sha, records: mergeRecords(FILES[p]?.records, remote)};
      await persistFile(p); pulled = true;
    }
    for (const q of [...MEDIAQ]) {
      if (q.op === 'put') {
        if (!tree[q.path]) {
          const buf = await DB.get(q.path, 'blobs');
          if (buf) await ghPut(q.path, b64FromBytes(new Uint8Array(buf.data || buf)), `Add ${q.path.split('/').pop()}`);
        }
      } else if (q.op === 'del' && tree[q.path]) {
        try { await ghDelete(q.path, tree[q.path], `Remove ${q.path.split('/').pop()}`); } catch (e) { if (e.status !== 404 && e.status !== 409) throw e; }
      }
      MEDIAQ = MEDIAQ.filter(x => x.id !== q.id); await persistQueues(); badge();
    }
    const dirty = [...new Set(OPS.map(o => o.path))];
    for (const p of dirty) {
      const ids = new Set(OPS.filter(o => o.path === p).map(o => o.id));
      for (let attempt = 0; ; attempt++) {
        try {
          const r = await ghPut(p, b64FromBytes(enc.encode(serialize(FILES[p].records))), `${personName(L.me) || 'Update'}: ${p.replace(/^data\//, '')}`, FILES[p].sha || tree[p]);
          FILES[p].sha = r.content.sha; break;
        } catch (e) {
          if ((e.status === 409 || e.status === 422) && attempt < 3) {
            const cur = await ghGet(p);
            FILES[p] = cur ? {sha: cur.sha, records: mergeRecords(FILES[p].records, parseRecords(cur.text))} : {sha: null, records: FILES[p].records};
            continue;
          }
          throw e;
        }
      }
      await persistFile(p);
      OPS = OPS.filter(o => !ids.has(o.id)); await persistQueues(); badge();
    }
    SYNC.last = Date.now(); await DB.set('lastSync', SYNC.last);
    SYNC.state = 'ok';
  } catch (e) {
    SYNC.state = e.status === 0 ? 'offline' : 'error';
    SYNC.error = e.status === 401 ? 'The token was refused. It may have expired. Add a new one in Settings.'
      : e.status === 403 || e.status === 404 ? 'The token cannot reach the repo. Check its repo access and that Contents is set to Read and write.'
      : e.status === 0 ? 'Offline. Changes are saved on this phone.' : (e.message || 'Sync failed');
    SYNC.code = e.status;
  } finally {
    SYNC.busy = false; badge();
    if (pulled) safeRender();
    if (SYNC.again) { SYNC.again = false; setTimeout(() => sync('again'), 400); }
  }
}

/* ---------------- sync badge ---------------- */
let flashT;
function badge() {
  const pill = $('#syncPill'); if (!pill) return;
  pill.hidden = !L.conn?.token;
  const n = waiting();
  let cls = 'ok', text, sub = '';
  if (SYNC.state === 'syncing') { cls = 'busy'; text = 'Syncing…'; sub = n ? `${n} waiting` : ''; }
  else if (n > 0) { cls = SYNC.state === 'error' ? 'bad' : 'warn'; text = 'Saved on phone'; sub = `${n} waiting${SYNC.state === 'error' ? ' · tap' : ''}`; }
  else if (SYNC.state === 'error') { cls = 'bad'; text = 'Sync problem'; sub = 'tap for details'; }
  else if (SYNC.last) { cls = 'ok'; text = 'Synced'; }
  else { cls = 'warn'; text = 'Saved on phone'; }
  pill.className = 'pill ' + cls + (pill.classList.contains('flash') ? ' flash' : '');
  $('#syncText').innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  text = sub ? `${text} · ${sub}` : text;
  pill.setAttribute('aria-label', `${text}. ${navigator.onLine ? 'Online' : 'Offline'}. Tap for details.`);
  if ($('#sheet').dataset.kind === 'sync' && !$('#sheet').hidden) fillSyncSheet();
}
function flashSaved() {
  const pill = $('#syncPill'); pill.classList.add('flash'); badge();
  clearTimeout(flashT); flashT = setTimeout(() => { pill.classList.remove('flash'); badge(); }, 900);
  if (L.haptics && navigator.vibrate) try { navigator.vibrate(8); } catch (e) {}
}

/* ---------------- content context ---------------- */
const C = () => CONTENT || {};
const tagOf = id => C().tags?.[id];
const isDark = () => L.theme === 'dark' || (L.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
const tagColor = id => { const t = tagOf(id); return t ? (isDark() && t.dark ? t.dark : t.color) : 'var(--muted)'; };
const chip = id => tagOf(id) ? `<span class="chip"><i style="background:${esc(tagColor(id))}"></i>${esc(tagOf(id).name)}</span>` : '';
const personName = id => (C().people || []).find(p => p.id === id)?.name || '';
function inRange(list, k) { return (list || []).find(x => k >= x.from && k <= x.to); }
function counterText(d) {
  const c = C().counter; if (!c?.from) return '';
  const b = parseDay(c.from); let m = (d.getFullYear() - b.getFullYear()) * 12 + d.getMonth() - b.getMonth(); if (d.getDate() < b.getDate()) m--;
  if (m < 0) return ''; return `${Math.floor(m / 12)} yrs ${m % 12} mo`;
}
function ctxFor(d) {
  const cal = C().calendar || {}; const k = ym(d); const mo = modeAt(d); const mid = mo?.id;
  const weeks = cal.weeks || []; const wi = Math.max(0, Math.min(Math.floor((d.getDate() - 1) / 7), weeks.length - 1));
  return {date: dayLabel(d), month: cal.months?.[k] || {}, monthName: monthLabel(k), weekday: withMode(cal.weekdays?.[d.getDay()], mid) || {name: WD[d.getDay()]}, week: {...(withMode(weeks[wi], mid) || {}), index: wi + 1}, mode: mo || {},
    year: inRange(cal.years, k) || {}, quarter: inRange(cal.quarters, k) || {}, counter: counterText(d), buys: cal.buys?.[k] || [], me: personName(L.me)};
}
function tpl(s, ctx) { return String(s ?? '').replace(/\{([\w.]+)\}/g, (_, p) => { const v = p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), ctx); return v == null ? '' : String(v); }); }
function tplOk(s, ctx) { // null when every placeholder resolved empty
  const str = String(s ?? ''); const keys = str.match(/\{([\w.]+)\}/g); const out = tpl(str, ctx);
  if (!keys) return out;
  const any = keys.some(k => { const v = k.slice(1, -1).split('.').reduce((o, x) => (o == null ? undefined : o[x]), ctx); return v != null && v !== ''; });
  return any ? out.replace(/^[\s:.·,]+|[\s:·,]+$/g, '') : null;
}

/* ---------------- render core ---------------- */
const TABS = [['today', 'Today'], ['plan', 'Plan'], ['track', 'Track'], ['library', 'Library'], ['settings', 'Settings']];
function applyLook() {
  const r = document.documentElement;
  if (L.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = L.theme;
  r.dataset.size = L.size; r.dataset.accent = L.accent;
}
function renderTabbar() {
  const nav = $('#tabbar'); nav.hidden = !L.conn?.token || !CONTENT;
  nav.innerHTML = TABS.map(([id, n]) => `<button type="button" data-act="tab" data-tab="${id}" ${UI.tab === id ? 'aria-current="page"' : ''}>${svg(id)}<span>${n}</span></button>`).join('');
}
function renderHeader() {
  $('#title').textContent = CONTENT && L.conn?.token ? (C().title || 'Daybook') : 'Daybook';
  const d = new Date(); const c = counterText(d);
  $('#subtitle').textContent = CONTENT && L.conn?.token ? [dayLabel(d), c && `${C().counter?.label || ''} ${c}`.trim(), personName(L.me)].filter(Boolean).join(' · ') : '';
}
function render() {
  applyLook(); renderHeader(); renderTabbar(); badge();
  const main = $('#main');
  main.classList.remove('with-actions', 'locked'); document.body.classList.remove('has-actions');
  $('.flow-actions')?.remove();
  if (!L.conn?.token || !CONTENT) { main.classList.add('locked'); main.innerHTML = viewUnlock(); return; }
  if (!L.me && (C().people || []).length) { main.classList.add('locked'); main.innerHTML = viewWho(); return; }
  const v = {today: viewToday, plan: viewPlan, track: viewTrack, library: viewLibrary, settings: viewSettings}[UI.tab] || viewToday;
  const keep = {}; $$('form[data-form] [name]', main).forEach(el => { const k = `${el.form.dataset.form}|${el.form.dataset.step || ''}|${el.name}`; if (el.type !== 'radio' && el.value !== el.defaultValue && !(el.tagName === 'SELECT' && el.selectedIndex === 0 && !el.value)) keep[k] = el.value; });
  main.innerHTML = v();
  for (const k in keep) { const [f, st, n] = k.split('|'); const el = $(`form[data-form="${f}"]${st ? `[data-step="${st}"]` : ''} [name="${n}"]`, main); if (el) el.value = keep[k]; }
  if (UI.tab === 'today') mountFlowActions();
  if (UI.tab === 'today') { const cur = $('.strip [aria-current="step"]'); cur?.scrollIntoView({block: 'nearest', inline: 'center'}); }
  if (UI.tab === 'track') { const sg = $('.segscroll [aria-pressed="true"]'); if (sg) { const box = sg.parentElement; box.scrollLeft = sg.offsetLeft - box.clientWidth / 2 + sg.offsetWidth / 2; } }
}
const isField = a => a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !['date', 'checkbox', 'radio', 'file'].includes(a.type)));
function safeRender() { const a = document.activeElement; if (isField(a) && ($('#main').contains(a) || $('#sheet').contains(a))) { renderHeader(); badge(); UI.pendingRender = true; return; } if (UI.rec) { UI.pendingRender = true; return; } UI.pendingRender = false; render(); }
document.addEventListener('focusout', e => { if (!UI.pendingRender) return; setTimeout(() => { if (!isField(document.activeElement) && !UI.rec && UI.pendingRender) { UI.pendingRender = false; render(); } }, 400); });
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2200); }

/* ---------------- unlock ---------------- */
function guessOwner() { const h = location.hostname; return h.endsWith('.github.io') ? h.split('.')[0] : ''; }
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installHint() {
  if (isStandalone()) return '';
  if (installPrompt) return `<div class="card flat"><b>Install the app</b><p class="small muted">Adds an icon to your Home Screen and works offline.</p><button class="btn primary" type="button" data-act="install">Install</button></div>`;
  if (isIOS()) return `<div class="card flat"><b>Add to Home Screen first</b><ol class="steps-ol"><li>Tap the Share button in Safari.</li><li>Tap <b>Add to Home Screen</b>, then <b>Add</b>.</li><li>Open the new icon and unlock there. The Home Screen app keeps its own storage.</li></ol></div>`;
  return `<div class="card flat"><b>Install the app</b><p class="small muted">In Chrome, open the ⋮ menu and tap <b>Add to Home screen</b> or <b>Install app</b>. Then open it from the icon and unlock there.</p></div>`;
}
function viewUnlock() {
  const c = L.conn || {};
  return `<section class="unlock">
    <img class="logo" src="icons/icon-192.png" alt="">
    <h2>Daybook</h2>
    <p class="lede">Works offline. Your notes are saved on this phone and synced to your own private GitHub repo.</p>
    <div id="installHint">${installHint()}</div>
    <form class="card" id="unlockForm" autocomplete="off">
      <label class="field">GitHub username<input type="text" name="owner" value="${esc(c.owner || guessOwner())}" autocapitalize="off" autocorrect="off" spellcheck="false" required></label>
      <label class="field">Private repo name<input type="text" name="repo" value="${esc(c.repo || '')}" autocapitalize="off" autocorrect="off" spellcheck="false" required></label>
      <label class="field">Access token<small>A fine-grained token for that one repo, with Contents: Read and write. It stays on this phone.</small><input type="password" name="token" value="" autocomplete="off" autocapitalize="off" spellcheck="false" required placeholder="github_pat_…"></label>
      <details><summary class="small muted">More options</summary>
        <div class="row" style="margin-top:10px;flex-direction:column;align-items:stretch">
          <label class="field">Branch<input type="text" name="branch" value="${esc(c.branch || 'main')}" autocapitalize="off" spellcheck="false"></label>
          <label class="field">Content file<input type="text" name="contentPath" value="${esc(c.contentPath || CONTENT_DEFAULT)}" autocapitalize="off" spellcheck="false"></label>
        </div>
      </details>
      <p class="err" id="unlockErr" hidden></p>
      <button class="btn primary block" type="submit" id="unlockBtn">Unlock</button>
    </form>
    <p class="tiny muted" style="text-align:center">Version ${APP_VERSION}. This page holds no data of its own.</p>
  </section>`;
}
async function doUnlock(form) {
  const f = Object.fromEntries(new FormData(form));
  const conn = {owner: f.owner.trim(), repo: f.repo.trim(), token: f.token.trim(), branch: (f.branch || 'main').trim() || 'main', contentPath: (f.contentPath || CONTENT_DEFAULT).trim() || CONTENT_DEFAULT};
  const err = $('#unlockErr'), btn = $('#unlockBtn');
  const fail = m => { err.textContent = m; err.hidden = false; btn.disabled = false; btn.textContent = 'Unlock'; };
  err.hidden = true; btn.disabled = true; btn.textContent = 'Checking…';
  if (!navigator.onLine) return fail('You are offline. Unlocking needs a connection once.');
  try {
    const repo = await gh(repoPath(conn), {conn});
    if (!repo.private) return fail('That repo is public. Use a private repo so your data stays private.');
    if (repo.permissions && !repo.permissions.push) return fail('This token can read the repo but not write to it. Set Contents to Read and write.');
    try { const u = await gh('/user', {conn}); conn.user = {name: u.login, email: `${u.id}+${u.login}@users.noreply.github.com`}; } catch (e) {}
    const prev = L.conn;
    L.conn = conn; await saveLocal();
    if (prev && (prev.owner !== conn.owner || prev.repo !== conn.repo)) { FILES = {}; OPS = []; MEDIAQ = []; await DB.clear('files'); await persistQueues(); CONTENT = null; CONTENT_SHA = null; }
    await sync('unlock');
    if (!CONTENT) { L.conn = prev && prev.repo === conn.repo ? L.conn : conn; return fail(`Connected, but ${conn.contentPath} was not found in the repo.`); }
    toast('Unlocked'); render();
  } catch (e) {
    fail(e.status === 401 ? 'GitHub refused the token. Check you copied all of it.' : e.status === 404 ? 'Repo not found, or the token cannot see it.' : e.status === 0 ? 'Could not reach GitHub.' : `GitHub said: ${e.message}`);
  }
}
function viewWho() {
  return `<section class="unlock"><h2>Who is using this phone?</h2><p class="lede">Your changes are marked with this name. You can change it in Settings.</p>
    <div class="card">${(C().people || []).map(p => `<button class="btn block" type="button" data-act="setMe" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')}</div></section>`;
}

/* ---------------- Today: guided flow ---------------- */
const dk = () => ymd(UI.day);
function flowAll() {
  const all = C().flow || []; const order = shared('flow.order') || []; const byId = Object.fromEntries(all.map(s => [s.id, s]));
  const ids = order.filter(id => byId[id]);
  all.forEach((s, i) => { if (ids.includes(s.id)) return; let at = 0; for (let j = i - 1; j >= 0; j--) { const p = ids.indexOf(all[j].id); if (p >= 0) { at = p + 1; break; } } ids.splice(at, 0, s.id); }); // new steps land next to their neighbours
  return ids.map(id => byId[id]);
}
function stepApplies(s, d) {
  if (s.kind === 'period' && !periodDay(s.period, d)) return false;
  if (!modeOk(s, modeAt(d)?.id) && !shared(`flow.always.${s.id}`)) return false;
  const w = s.when; if (!w || shared(`flow.always.${s.id}`)) return true;
  if (w.weekdays && !w.weekdays.includes(d.getDay())) return false;
  if (w.monthDays && (d.getDate() < w.monthDays[0] || d.getDate() > w.monthDays[1])) return false;
  return true;
}
function flowSteps(d = UI.day) { const off = new Set(shared('flow.off') || []); const mid = modeAt(d)?.id; return flowAll().filter(s => !off.has(s.id) && stepApplies(s, d)).map(s => withMode(s, mid)); }
const lk = (step, item) => `${dk()}|${step}|${item}`;
const logGet = (step, item) => getRec(P.log(UI.day), lk(step, item));
const logPut = (step, item, v) => put(P.log(UI.day), lk(step, item), v);
function periodInfo(pid, d) {
  const p = (C().periods || []).find(x => x.id === pid); if (!p) return null; const T = p.length || 1;
  if (p.mode) { const m = modeAt(d); if (!m || m.id !== p.mode || !m.range) return null; return {p, n: m.n, len: m.len, t: templDay(m.n, m.len, T, p.repeatFrom)}; }
  const start = shared(`period.${pid}.start`); if (!start) return null;
  const n = dayDiff(d, parseDay(start)) + 1; return n >= 1 && n <= T ? {p, n, len: T, t: n} : null;
}
function templDay(n, len, T, lo = 1) { // map day n of a len-day stretch onto a T-day plan: keep the start and the last two days, repeat the middle
  if (len === T) return n; const tail = Math.min(2, T);
  if (n > len - tail) return Math.max(1, T - (len - n));
  if (n <= T - tail) return n;
  lo = Math.min(Math.max(1, lo), T - tail); const span = T - tail - lo + 1; return lo + ((n - lo) % span);
}
const periodDay = (pid, d) => periodInfo(pid, d)?.n || 0;

/* ---------------- modes (e.g. who is home) ---------------- */
const MODES = () => (C().modes?.list?.length ? C().modes : null);
const modeDef = id => MODES()?.list.find(x => x.id === id);
const modeBase = () => { const m = MODES(); const b = shared('mode.base'); return modeDef(b) && !modeDef(b).dated ? b : (m.default || m.list.find(x => !x.dated)?.id); };
function modeRanges() { return entries(P.shared, 'mode.range.').map(([k, v]) => ({id: k.slice(11), ...v})).filter(r => r.from && r.to && modeDef(r.mode)).sort((a, b) => a.from.localeCompare(b.from)); }
function modeAt(d = new Date()) {
  const m = MODES(); if (!m) return null; const k = ymd(d);
  const r = modeDef(modeBase())?.ignoresDated ? null : modeRanges().filter(x => k >= x.from && k <= x.to).pop();
  if (r) { const n = dayDiff(d, parseDay(r.from)) + 1; const len = dayDiff(parseDay(r.to), parseDay(r.from)) + 1; return {...modeDef(r.mode), range: r, n, len}; }
  return {...modeDef(modeBase())};
}
function withMode(o, mid) { const x = o?.modes && !Array.isArray(o.modes) ? o.modes[mid] : null; return x ? {...o, ...x} : o; }
function modeOk(o, mid) { return !Array.isArray(o?.modes) || !mid || o.modes.includes(mid); }
function nextRange(d = new Date()) { const k = ymd(d); return modeRanges().find(r => r.from > k); }
function modeLine(d = new Date()) {
  const m = modeAt(d); if (!m) return ''; if (m.range) return `${m.badge || m.name}, day ${m.n}`;
  return m.id === (MODES().default || '') ? '' : (m.badge || m.name);
}
function modeCard(where) {
  const M = MODES(); if (!M) return ''; const cur = modeAt(); const base = modeBase(); const k = ymd(new Date());
  const fixed = M.list.filter(x => !x.dated); const dated = M.list.filter(x => x.dated);
  const ranges = modeRanges().filter(r => r.to >= k || where === 'settings');
  const fmt = r => `${dayLabel(parseDay(r.from))} – ${dayLabel(parseDay(r.to))}${r.from.slice(0, 4) !== k.slice(0, 4) ? ` ${r.from.slice(0, 4)}` : ''}`;
  const len = r => dayDiff(parseDay(r.to), parseDay(r.from)) + 1;
  return `<div class="setrow"><div class="grow"><b>Now: ${esc(cur.name)}</b><small>${esc(cur.range ? `Day ${cur.n} of ${cur.len}. ` : '')}${esc(cur.sub || '')}</small></div></div>
    ${fixed.length > 1 ? `<div class="setrow"><div class="grow"><b>${esc(M.baseLabel || 'Usually')}</b><small>${esc(modeDef(base)?.sub || '')}</small></div>${miniSeg('setModeBase', base, fixed.map(x => [x.id, x.short || x.name]))}</div>` : ''}
    ${dated.length && modeDef(base)?.ignoresDated ? `<div class="setrow"><div class="grow"><small>${esc(modeDef(base).pausedText || 'Dates are paused in this mode.')}</small></div></div>` : ''}
    ${dated.length && !modeDef(base)?.ignoresDated ? `${ranges.map(r => `<div class="setrow"><div class="grow"><b>${esc(modeDef(r.mode).name)}: ${esc(fmt(r))}</b><small>${len(r)} day${len(r) === 1 ? '' : 's'}${k >= r.from && k <= r.to ? ' · now' : r.to < k ? ' · past' : ` · starts in ${dayDiff(parseDay(r.from), new Date())} day${dayDiff(parseDay(r.from), new Date()) === 1 ? '' : 's'}`}</small></div>
        <button class="icon-btn" type="button" data-act="delModeRange" data-id="${esc(r.id)}" aria-label="Delete dates">${svg('trash')}</button></div>`).join('')}
      <form class="setrow modeform" data-form="modeRange"><div class="grow"><b>Add dates</b><small>${esc(M.datedHint || 'From and to, both days included')}</small>
        <div class="row nowrap" style="margin-top:8px">${dated.length > 1 ? `<select name="mode" aria-label="Mode">${dated.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select>` : `<input type="hidden" name="mode" value="${esc(dated[0].id)}">`}
        <label class="field grow">From<input type="date" name="from" required></label><label class="field grow">To<input type="date" name="to" required></label></div>
        <button class="btn sm primary" type="submit" style="margin-top:8px">${svg('plus')} Add ${esc(dated[0].short || dated[0].name)}</button></div></form>` : ''}`;
}
function stepStatus(s) {
  const k = s.kind;
  if (k === 'checklist') { const n = (s.items || []).filter(i => logGet(s.id, i.id)).length; return n === 0 ? '' : n >= (s.items || []).length ? 'done' : 'partial'; }
  if (k === 'pick') return logGet(s.id, 'done') ? 'done' : logGet(s.id, 'pick') ? 'partial' : '';
  if (k === 'note') { const n = (s.prompts || []).filter((_, i) => (logGet(s.id, i) || '').trim()).length + (logGet(s.id, 'mood') ? 1 : 0); return n === 0 ? '' : n >= (s.prompts || []).length ? 'done' : 'partial'; }
  if (k === 'record') return mediaFor(dk()).length ? 'done' : '';
  if (k === 'routines') { const items = routineItems(s.routines); const n = items.filter(x => getRec(P.track, x.key)).length; return n === 0 ? '' : n >= items.length ? 'done' : 'partial'; }
  if (k === 'summary') return logGet('day', 'done') ? 'done' : '';
  if (k === 'review') return reviewStatus(s);
  if (k === 'counters') return countersStatus(s);
  if (k === 'shelf') { const pk = shelfPick(dk()); return pk && getRec(P2.shelf, `pl|${pk[0].slice(3)}|${dk()}`) ? 'done' : ''; }
  if (k === 'period') return logGet(s.id, 'done') ? 'done' : '';
  if (k === 'menu') { const ms = C().menu?.meals || []; const n = ms.filter(m => logGet(s.id, m.id)).length; return n === 0 ? '' : n >= ms.length ? 'done' : 'partial'; }
  return POS[`seen|${dk()}|${s.id}`] ? 'done' : '';
}
function curStepIndex(steps) { const id = POS[dk()]; const i = steps.findIndex(s => s.id === id); return i < 0 ? 0 : i; }
function viewToday() {
  const steps = flowSteps(); const d = UI.day; const today = ymd(new Date()) === dk();
  if (!steps.length) return `<div class="card empty">No steps are switched on. Turn some on in Settings.</div>`;
  const i = curStepIndex(steps); const s = steps[i]; const ctx = ctxFor(d);
  POS[`seen|${dk()}|${s.id}`] = 1; DB.set('pos', POS);
  const ml = MODES() && modeLine(d);
  return `${nudges()}${ml ? `<button class="modebar" type="button" data-act="tab" data-tab="settings" data-open="mode"><i class="dot"></i><span class="grow">${esc(modeAt(d).range ? `${modeAt(d).badge || modeAt(d).name} · day ${modeAt(d).n} of ${modeAt(d).len}` : ml)}</span><small>Change</small></button>` : ''}
  <div class="daybar">
    <button class="icon-btn" type="button" data-act="dayShift" data-n="-1" aria-label="Previous day">${svg('left')}</button>
    <label class="daypick"><span>${today ? 'Today' : esc(dayLabel(d))}</span><small>${today ? esc(dayLabel(d)) : 'Tap to change day'}</small><input type="date" id="dayInput" value="${dk()}" aria-label="Pick a day"></label>
    <button class="icon-btn" type="button" data-act="dayShift" data-n="1" aria-label="Next day">${svg('right')}</button>
  </div>
  <nav class="strip" aria-label="Steps">${steps.map((x, j) => { const st = stepStatus(x); return `<button type="button" data-act="goStep" data-id="${esc(x.id)}" class="${st}" ${j === i ? 'aria-current="step"' : ''}><i>${st === 'done' ? svg('check', 'style="width:11px;height:11px;stroke-width:3.5"') : j + 1}</i><span>${esc(tpl(shortTitle(x), ctx))}</span></button>`; }).join('')}</nav>
  <article class="card step" aria-labelledby="stepTitle">
    <div class="step-head"><span class="count">Step ${i + 1} of ${steps.length}</span><h2 class="h2" id="stepTitle">${esc(tpl(s.title, ctx))}</h2>${s.sub ? `<p class="muted">${esc(tplOk(s.sub, ctx) ?? '')}</p>` : ''}</div>
    ${renderStep(s, ctx)}
  </article>`;
}
const shortTitle = s => s.short || (s.kind === 'info' ? 'Start' : s.title);
function mountFlowActions() {
  const steps = flowSteps(); const i = curStepIndex(steps); const last = i >= steps.length - 1;
  const el = document.createElement('div'); el.className = 'flow-actions';
  el.innerHTML = `<div class="in"><button class="btn" type="button" data-act="stepMove" data-n="-1" ${i === 0 ? 'disabled' : ''} aria-label="Back">${svg('left')}</button>
    <button class="btn soft ref" type="button" data-act="openRef">${svg('book')}<span>Reference</span></button>
    <button class="btn primary next" type="button" data-act="${last ? 'finishDay' : 'stepMove'}" data-n="1">${last ? 'Finish' : 'Next'} ${last ? '' : svg('right')}</button></div>`;
  document.body.appendChild(el); $('#main').classList.add('with-actions'); document.body.classList.add('has-actions');
}
function renderStep(s, ctx) {
  const tip = s.tip && L.hints ? `<div class="tip">${svg('bulb')}<span>${esc(tpl(s.tip, ctx))}</span></div>` : '';
  switch (s.kind) {
    case 'review': return renderReview(s) + tip;
    case 'counters': return renderCounters(s) + tip;
    case 'shelf': return renderShelfStep(s) + tip;
    case 'menu': return renderMenu(s) + tip;
    case 'info': return dailyTip(s, UI.day) + `<div class="rows">${(s.rows || []).map(r => { const t = tplOk(r.text, ctx); return t ? `<div><b>${esc(r.label)}</b><span class="rtxt">${esc(t)}</span></div>` : ''; }).join('')}</div>${tip}`;
    case 'checklist': return `<ul class="list">${(s.items || []).map(it => checkRow(lk(s.id, it.id), P.log(UI.day), tpl(it.text, ctx), it.sub, it.tag)).join('')}</ul>${tip}`;
    case 'pick': return renderPick(s, ctx) + tip;
    case 'period': return renderPeriod(s) + tip;
    case 'routines': return (s.balance ? balanceCard(ymd(addDays(UI.day, -6)), dk(), 'Last 7 days') : '') + routineItems(s.routines, true).map(g => `<div><p class="blk-title">${esc(g.title)}</p><ul class="list">${g.items.map(x => checkRow(x.key, P.track, x.text)).join('')}</ul></div>`).join('') + tip;
    case 'note': return renderNote(s) + tip;
    case 'record': return renderRecord(s) + tip;
    case 'summary': return renderSummary(s) + tip;
    default: return `<p class="muted">This step type (${esc(s.kind)}) needs a newer app version.</p>`;
  }
}
function checkRow(key, path, text, sub, tag) {
  const on = !!getRec(path, key); const m = getMeta(path, key);
  const who = on && m ? `${personName(m.by) || ''}${personName(m.by) ? ', ' : ''}${new Date(m.t).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}` : '';
  return `<li><button class="check-row" type="button" role="checkbox" aria-checked="${on}" data-act="tick" data-path="${esc(path)}" data-key="${esc(key)}">
    <span class="tick">${svg('check')}</span><span class="li-body"><span class="t">${esc(text)}</span>${sub ? `<span class="s">${esc(sub)}</span>` : ''}${(tag || who) ? `<span class="row" style="gap:6px">${tag ? chip(tag) : ''}${who ? `<span class="who">${esc(who)}</span>` : ''}</span>` : ''}</span></button></li>`;
}
function ideasFor(tags) {
  const out = []; const bank = C().ideas || {};
  for (const t of tags) {
    for (const x of bank[t] || []) out.push({tag: t, text: x.text, star: x.star});
    for (const [, v] of entries(P.custom, 'idea|')) if (v.tag === t) out.push({tag: t, text: v.text, mine: true});
  }
  out.sort((a, b) => (b.star ? 1 : 0) - (a.star ? 1 : 0));
  return out;
}
function pickTags(s, ctx) { return s.from === 'weekday' ? (ctx.weekday.tags || []) : Array.isArray(s.from) ? s.from : Object.keys(C().ideas || {}); }
function renderPick(s, ctx) {
  const tags = pickTags(s, ctx); const filter = UI.ideaTag[s.id] || 'all';
  const chosen = logGet(s.id, 'pick'); const done = !!logGet(s.id, 'done');
  let list = ideasFor(filter === 'all' ? tags : filter === 'any' ? Object.keys(C().ideas || {}) : [filter]);
  const all = UI.showAllIdeas[s.id]; const shown = all ? list : list.slice(0, 5);
  return `${chosen ? `<div class="chosen ${done ? 'isdone' : ''}"><span class="eyebrow">${done ? 'Done' : 'Chosen'}</span><b>${esc(chosen.text)}</b>${chosen.tag ? chip(chosen.tag) : ''}
      <button class="btn ${done ? '' : 'primary'} donebtn" type="button" data-act="pickDone" data-step="${esc(s.id)}">${done ? 'Undo done' : `${svg('check')} Mark done`}</button></div>` : ''}
    <div class="row" role="group" aria-label="Filter ideas">
      <button class="chip" type="button" data-act="ideaTag" data-step="${esc(s.id)}" data-tag="all" aria-pressed="${filter === 'all'}">Suggested</button>
      ${tags.map(t => `<button class="chip" type="button" data-act="ideaTag" data-step="${esc(s.id)}" data-tag="${esc(t)}" aria-pressed="${filter === t}"><i style="background:${esc(tagColor(t))}"></i>${esc(tagOf(t)?.name || t)}</button>`).join('')}
      <button class="chip" type="button" data-act="ideaTag" data-step="${esc(s.id)}" data-tag="any" aria-pressed="${filter === 'any'}">All areas</button>
    </div>
    <div class="ideas">${shown.map(x => `<button class="idea" type="button" data-act="pick" data-step="${esc(s.id)}" data-tag="${esc(x.tag)}" data-text="${esc(x.text)}" aria-pressed="${chosen?.text === x.text}"><span class="star">${x.star ? '★' : x.mine ? '●' : '·'}</span><span class="grow">${esc(x.text)}</span></button>`).join('') || '<p class="muted small">No ideas here yet. Add your own in Library.</p>'}</div>
    ${list.length > 5 ? `<button class="btn sm" type="button" data-act="moreIdeas" data-step="${esc(s.id)}">${all ? 'Show fewer' : `Show all ${list.length}`}</button>` : ''}
    <form class="row nowrap" data-form="ownPick" data-step="${esc(s.id)}"><input type="text" name="text" placeholder="Did something else? Type it" aria-label="Own activity"><button class="btn sm" type="submit">Save</button></form>`;
}
function renderPeriod(s) {
  const pi = periodInfo(s.period, UI.day); if (!pi) return ''; const {p, n, len, t} = pi;
  const e = (p.days || []).find(x => t >= x.from && t <= x.to);
  return `<p class="h3">Day ${n} of ${len}</p><div class="daydots">${Array.from({length: len}, (_, j) => `<span class="${j + 1 < n ? 'past' : j + 1 === n ? 'now' : ''}">${j + 1}</span>`).join('')}</div>
    ${e ? `<div class="card flat"><b>${esc(e.title)}</b><p>${esc(e.text)}</p></div>` : ''}
    <ul class="list">${checkRow(lk(s.id, 'done'), P.log(UI.day), "Did today's plan")}</ul>`;
}
function routineKey(r, d = UI.day) { return r.every === 'week' ? isoWeek(d) : r.every === 'month' ? ym(d) : r.every === 'day' ? ymd(d) : 'once'; }
function routineItems(ids, grouped) {
  const mid = modeAt(UI.day)?.id; const rs = (C().routines || []).filter(r => (!ids || ids.includes(r.id)) && modeOk(r, mid)).map(r => withMode(r, mid));
  const groups = rs.map(r => ({title: r.title, items: (r.items || []).map((t, i) => ({key: `rt|${routineKey(r)}|${r.id}|${i}`, text: t}))}));
  return grouped ? groups : groups.flatMap(g => g.items);
}
function renderNote(s) {
  const m = s.mood; const cur = logGet(s.id, 'mood');
  return `${m ? `<div><p class="blk-title">${esc(m.label || 'Mood')}</p><div class="moods">${m.options.map(o => `<button type="button" data-act="mood" data-step="${esc(s.id)}" data-v="${esc(o)}" aria-pressed="${cur === o}" aria-label="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>` : ''}
    ${(s.prompts || []).map((p, i) => `<label class="field">${esc(p)}<textarea data-note="${esc(s.id)}" data-i="${i}" rows="3">${esc(logGet(s.id, i) || '')}</textarea></label>`).join('')}
    ${s.words ? `<div><p class="blk-title">${esc(s.words === true ? 'New word today?' : s.words)}</p>${wordForm(true)}${entries(P2.words, 'w|').filter(([, v]) => v.date === dk()).map(([, v]) => `<span class="chip" style="margin:6px 6px 0 0">${esc(v.text)}</span>`).join('')}</div>` : ''}
    <p class="tiny muted">Saves as you type.</p>`;
}
function mediaFor(day) { const d = parseDay(day); return entries(P.log(d), `${day}|media|`).sort((a, b) => a[1].at - b[1].at); }
function renderRecord() {
  const items = mediaFor(dk()); const r = UI.rec && UI.rec.target !== 'shelf';
  return `${r ? `<div class="rec-live"><span class="rdot"></span><span class="time" id="recTime">0:00</span><button class="btn primary" type="button" data-act="recStop">${svg('stop')} Stop</button></div>`
      : `<div class="row nowrap"><button class="btn primary grow" type="button" data-act="recStart">${svg('mic')} Record voice</button><label class="btn grow" style="position:relative">${svg('camera')} Add photo<input type="file" accept="image/*" id="photoInput" style="position:absolute;inset:0;opacity:0;width:100%"></label></div>`}
    <div class="media" id="mediaList">${items.length ? items.map(([k, v]) => mediaItem(k, v)).join('') : '<p class="muted small">Nothing recorded for this day yet.</p>'}</div>`;
}
function mediaItem(k, v) {
  const when = timeOf(v.at);
  const queued = MEDIAQ.some(q => q.path === v.path && q.op === 'put');
  return `<div class="media-item ${v.kind}" data-media="${esc(v.path)}">${v.kind === 'photo' ? playerFor(v) : ''}
    <div class="mi-body">${v.kind !== 'photo' ? playerFor(v) : ''}${mediaNoteHtml(v)}<div class="tiny muted">${esc(personName(v.by) || '')} ${esc(when)}${v.dur ? ` · ${Math.round(v.dur)}s` : ''} · ${queued ? 'on phone' : 'synced'}</div>
    <button class="btn sm" type="button" data-act="mediaNote" data-key="${esc(k)}">${svg('edit')} ${v.tag || v.note ? 'Edit note' : 'Add note'}</button></div>
    <button class="icon-btn" type="button" data-act="mediaDel" data-key="${esc(k)}" aria-label="Delete">${svg('trash')}</button></div>`;
}
async function hydrateMedia(root = document) {
  for (const el of $$('[data-src]', root)) {
    if (el.dataset.loaded) continue; el.dataset.loaded = '1';
    const path = el.dataset.src;
    const guess = el.dataset.mime || (path.endsWith('.jpg') ? 'image/jpeg' : path.endsWith('.mp4') || path.endsWith('.mov') ? 'video/mp4' : path.endsWith('.webm') ? 'audio/webm' : 'audio/mp4');
    const show = rec => { el.src = URL.createObjectURL(new Blob([rec.data], {type: rec.mime || guess})); };
    const fetchIt = async () => { if (!L.conn?.token || !navigator.onLine) return null; try { const buf = await gh(`${repoPath()}/contents/${encPath(path)}?ref=${encodeURIComponent(L.conn.branch || 'main')}`, {raw: true}); const rec = {data: buf, mime: guess}; await DB.set(path, rec, 'blobs'); return rec; } catch (e) { return null; } };
    const local = await DB.get(path, 'blobs');
    if (local) { show(local); continue; }
    if (el.tagName === 'IMG') { const r = await fetchIt(); if (r) show(r); continue; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = navigator.onLine ? 'Download to play' : 'Not on this phone yet (offline)';
    el.hidden = true; el.after(b);
    b.addEventListener('click', async () => { b.textContent = 'Downloading…'; b.disabled = true; const r = await fetchIt(); if (r) { show(r); el.hidden = false; b.remove(); } else { b.textContent = 'Could not download. Try again online.'; b.disabled = false; } });
  }
}
function renderSummary() {
  const steps = flowSteps().filter(s => s.kind !== 'summary'); const done = steps.filter(s => stepStatus(s) === 'done').length;
  const tags = new Set();
  for (const s of steps) {
    if (s.kind === 'checklist') (s.items || []).forEach(it => { if (logGet(s.id, it.id) && it.tag) tags.add(it.tag); });
    if (s.kind === 'pick') { const p = logGet(s.id, 'pick'); if (p?.tag && logGet(s.id, 'done')) tags.add(p.tag); }
  }
  const dayDone = !!logGet('day', 'done'); const ctx = ctxFor(UI.day);
  return `<div class="stat"><div><b>${done}/${steps.length}</b><span>steps done</span></div><div><b>${tags.size}</b><span>areas touched</span></div><div><b>${mediaFor(dk()).length}</b><span>recordings</span></div></div>
    ${tags.size ? `<div class="row">${[...tags].map(chip).join('')}</div>` : ''}
    <ul class="list sumlist">${steps.map(s => { const st = stepStatus(s); return `<li><span class="li-body"><span class="t">${esc(tpl(shortTitle(s), ctx))}</span><span class="s">${st === 'done' ? 'Done' : st === 'partial' ? 'Started' : 'Not yet'}</span></span><button class="btn sm" type="button" data-act="goStep" data-id="${esc(s.id)}">${st === 'done' ? 'View' : 'Go'}</button></li>`; }).join('')}</ul>
    <button class="btn ${dayDone ? '' : 'primary'} block donebtn" type="button" data-act="dayDone">${dayDone ? 'Day marked done. Undo' : `${svg('check')} Mark the day done`}</button>`;
}

/* ---------------- reference sheet ---------------- */
function renderBlocks(blocks, ctx, q = '') {
  const hl = s => { const e = esc(s); if (!q) return e; const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'); return e.replace(re, '<mark>$1</mark>'); };
  return (blocks || []).map(b => {
    const title = b.title ? `<p class="blk-title">${esc(b.title)}</p>` : '';
    if (b.type === 'text') { const t = tplOk(b.text, ctx); return t ? `<p>${hl(t)}</p>` : ''; }
    if (b.type === 'quote') return `<blockquote class="quote" style="margin:0">${hl(b.text)}${b.by ? `<div class="tiny muted" style="font-style:normal;margin-top:6px">${esc(b.by)}</div>` : ''}</blockquote>`;
    if (b.type === 'rows') { const rows = (b.rows || []).map(r => { const t = tplOk(r.text, ctx); if (!t || (q && !`${r.label} ${t}`.toLowerCase().includes(q))) return ''; return `<div class="${r.label ? '' : 'nolabel'}">${r.label ? `<b>${hl(r.label)}</b>` : ''}<span class="rtxt">${hl(t)}${r.tag ? ` ${chip(r.tag)}` : ''}</span></div>`; }).join(''); return rows ? `<div>${title}<div class="rows">${rows}</div></div>` : ''; }
    if (b.type === 'list') { const it = (b.items || []).filter(x => !q || x.toLowerCase().includes(q)); return it.length ? `<div>${title}<ul class="bullets">${it.map(x => `<li>${hl(tpl(x, ctx))}</li>`).join('')}</ul></div>` : ''; }
    if (b.type === 'links') { const it = (b.items || []).filter(x => !q || `${x.title} ${x.note}`.toLowerCase().includes(q)); return it.length ? `${title}<ul class="links">${it.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><b>${hl(x.title)}</b>${x.note ? `<small>${hl(x.note)}</small>` : ''}</a></li>`).join('')}</ul>` : ''; }
    if (b.type === 'menu') { const m = menuTable(q); return m ? `<div>${title}${m}</div>` : ''; }
    if (b.type === 'ideas') {
      return Object.keys(C().ideas || {}).map(t => { const it = ideasFor([t]).filter(x => !q || x.text.toLowerCase().includes(q)); return it.length ? `<div><p class="blk-title">${chip(t)}</p><ul class="bullets">${it.map(x => `<li>${x.star ? '★ ' : ''}${hl(x.text)}${x.mine ? ' <span class="tiny muted">(mine)</span>' : ''}</li>`).join('')}</ul></div>` : ''; }).join('') + (q ? '' : `<button class="btn sm" type="button" data-act="addIdea">${svg('plus')} Add my own idea</button>`);
    }
    return '';
  }).join('');
}
function sectionText(sec, ctx) { return JSON.stringify(sec.blocks).toLowerCase() + (sec.blocks.some(b => b.type === 'ideas') ? JSON.stringify(C().ideas).toLowerCase() : ''); }
function openRef() {
  const steps = flowSteps(); const s = steps[curStepIndex(steps)]; const ctx = ctxFor(UI.day);
  const refs = C().reference || []; const first = (s?.ref || []).map(id => refs.find(r => r.id === id)).filter(Boolean);
  const rest = refs.filter(r => !first.includes(r));
  const sec = (r, open) => { const body = renderBlocks(r.blocks, ctx); return body ? `<details class="acc" ${open ? 'open' : ''}><summary>${esc(r.title)}</summary><div class="acc-body">${body}</div></details>` : ''; };
  openSheet('Reference', `${first.length ? `<p class="eyebrow">For this step</p>${first.map((r, i) => sec(r, i < 2)).join('')}` : ''}<p class="eyebrow" style="margin-top:6px">Everything else</p>${rest.map(r => sec(r, false)).join('')}`, 'ref');
}

/* ---------------- Plan ---------------- */
function findNode(path) { let nodes = C().plan || [], node = null; const trail = []; for (const id of path) { node = nodes.find(n => n.id === id); if (!node) break; trail.push(node); nodes = node.children || []; } return {node, trail}; }
const isNow = n => { const k = ym(new Date()); return n.from && n.to && k >= n.from && k <= n.to; };
function nowPath() { const out = []; let nodes = C().plan || []; for (;;) { const n = nodes.find(isNow); if (!n) break; out.push(n.id); nodes = n.children || []; } return out; }
function viewPlan() {
  const {node, trail} = findNode(UI.planPath);
  const kids = node ? node.children || [] : C().plan || [];
  const ctx = ctxFor(new Date());
  return `<div class="row"><h2 class="h2 grow">Plan</h2><button class="btn sm soft" type="button" data-act="planNow">Jump to now</button></div>
    <div class="crumbs"><button type="button" data-act="planGo" data-depth="0" ${!node ? 'aria-current="true"' : ''}>All</button>${trail.map((n, i) => `<button type="button" data-act="planGo" data-depth="${i + 1}" ${i === trail.length - 1 ? 'aria-current="true"' : ''}>${esc(n.title)}</button>`).join('')}</div>
    ${node ? `<section class="card"><div><h3 class="h3">${esc(node.title)}</h3>${node.sub ? `<p class="muted small">${esc(node.sub)}</p>` : ''}</div>${(node.sections || []).map(sx => `<div><p class="eyebrow" style="margin-bottom:6px">${esc(sx.title)}</p>${sx.rows ? renderBlocks([{type: 'rows', rows: sx.rows}], ctx) : ''}${sx.text ? `<p class="muted">${esc(sx.text)}</p>` : ''}</div>`).join('')}</section>` : ''}
    ${kids.length ? `<div class="tiles">${kids.map(n => `<button class="tile ${isNow(n) ? 'now' : ''}" type="button" data-act="planOpen" data-id="${esc(n.id)}">${isNow(n) ? '<span class="nowtag">Now</span>' : ''}<span class="big">${esc(n.title)}</span>${n.sub ? `<span class="s">${esc(n.sub)}</span>` : ''}</button>`).join('')}</div>` : ''}
    ${!node && !kids.length ? '<div class="card empty">No plan in the content file yet.</div>' : ''}`;
}

/* ---------------- Track ---------------- */
const TRACK_SEGS = [['together', 'Together'], ['journal', 'Journal'], ['recap', 'Recap'], ['balance', 'Balance'], ['sleep', 'Sleep'], ['words', 'Words'], ['shelf', 'Shelf'], ['tasks', 'Tasks'], ['checklists', 'Milestones'], ['budget', 'Budget']];
function viewTrack() {
  const has = {checklists: (C().checklists || []).length, budget: !!C().budget, words: !!C().words, sleep: !!C().sleep, shelf: !!C().shelf};
  const segs = TRACK_SEGS.filter(([id]) => has[id] === undefined || has[id]);
  const body = {together: viewTogether, journal: viewJournal, recap: viewRecap, balance: viewBalance, sleep: viewSleep, words: viewWords, shelf: viewShelf, tasks: viewTasks, checklists: viewChecklists, budget: viewBudget}[UI.trackSeg] || viewJournal;
  return `<h2 class="h2">Track</h2><div class="segscroll" role="group" aria-label="Track sections">${segs.map(([id, n]) => `<button type="button" data-act="seg" data-seg="${id}" aria-pressed="${UI.trackSeg === id}">${n}</button>`).join('')}</div>${body()}`;
}
function viewShelf() {
  const items = shelfItems();
  return `<section class="card"><div><h3 class="h3">${esc(C().shelf?.title || 'Shelf')}</h3>${C().shelf?.sub ? `<p class="small muted">${esc(C().shelf.sub)}</p>` : ''}</div>${shelfAddHtml()}</section>
    ${items.length ? items.map(it => `<section class="card">${shelfItemHtml(it, true)}</section>`).join('') : '<div class="card empty">Nothing on the shelf yet.</div>'}`;
}
function viewJournal() {
  const days = {};
  for (const path in FILES) {
    if (!path.startsWith('data/log/')) continue;
    for (const [k, v] of entries(path)) { const [day, step, item] = k.split('|'); const d = days[day] || (days[day] = {ticks: 0, media: 0, notes: [], mood: null, done: false}); if (step === 'media') d.media++; else if (item === 'mood') d.mood = v; else if (step === 'day') d.done = !!v; else if (typeof v === 'string' && v.trim()) d.notes.push(v.trim()); else if (v === true || (v && v.text)) d.ticks++; }
  }
  const list = Object.keys(days).sort().reverse();
  if (!list.length) return `<div class="card empty">Nothing logged yet. Start with the Today tab.</div>`;
  return onThisDay() + list.slice(0, 120).map(day => { const x = days[day]; const d = parseDay(day); return `<button class="daycard" type="button" data-act="openDay" data-day="${day}">
    <span class="row nowrap"><b class="grow">${esc(dayLabel(d))} ${d.getFullYear()}</b>${x.mood ? `<span style="font-size:1.3rem">${esc(x.mood)}</span>` : ''}${x.done ? '<span class="chip" style="background:var(--good);color:#fff">Done</span>' : ''}</span>
    <span class="small muted">${x.ticks} ticked · ${x.media} recording${x.media === 1 ? '' : 's'}</span>${x.notes[0] ? `<span class="small">${esc(x.notes[0].slice(0, 140))}${x.notes[0].length > 140 ? '…' : ''}</span>` : ''}</button>`; }).join('');
}
function viewTasks() {
  const save = UI.day; UI.day = new Date();
  const mid = modeAt()?.id; const groups = (C().routines || []).filter(r => modeOk(r, mid)).map(r => withMode(r, mid)).map(r => `<section class="card"><div class="row nowrap"><h3 class="h3 grow">${esc(r.title)}</h3><span class="tiny muted">${r.every === 'week' ? 'Resets weekly' : r.every === 'month' ? 'Resets monthly' : r.every === 'day' ? 'Daily' : 'One time'}</span></div><ul class="list">${(r.items || []).map((t, i) => checkRow(`rt|${routineKey(r)}|${r.id}|${i}`, P.track, t)).join('')}</ul></section>`).join('');
  UI.day = save;
  const periods = MODES() ? `<details class="sgroup modecard" data-g="mode" ${UI.setOpen?.has('mode') ? 'open' : ''}><summary><span class="grow"><b>${esc(C().modes.title || 'Mode')}</b><small>${esc(modeAt().name)}${modeAt().range ? ` · day ${modeAt().n} of ${modeAt().len}` : ''}</small></span></summary><div class="setlist">${modeCard('tasks')}</div></details>` : (C().periods || []).filter(p => !p.mode).map(p => { const start = shared(`period.${p.id}.start`); const n = periodDay(p.id, new Date());
    return `<section class="card"><h3 class="h3">${esc(p.name)}</h3><p class="small muted">${n ? `Day ${n} of ${p.length}. It shows up in Today's flow.` : start ? `Last started ${esc(dayLabel(parseDay(start)))}.` : `Not active. Start it on the first day and a ${p.length}-day plan appears in Today's flow.`}</p>
      <div class="row">${n ? `<button class="btn sm" type="button" data-act="periodStop" data-id="${esc(p.id)}">End now</button>` : `<button class="btn sm primary" type="button" data-act="periodStart" data-id="${esc(p.id)}">Starts today</button>`}<label class="btn sm" style="position:relative">Pick start date<input type="date" data-period="${esc(p.id)}" style="position:absolute;inset:0;opacity:0;min-height:0;padding:0"></label></div></section>`; }).join('');
  return (periods + groups) || `<div class="card empty">No tasks in the content file.</div>`;
}
function viewChecklists() {
  const {am, now, flagged} = msState(); const groups = [...(C().checklists || [])];
  if (now) groups.sort((a, b) => (b === now) - (a === now));
  return `<section class="card flat"><div class="row nowrap"><span class="grow small">${am != null ? `${esc(C().counter?.label || 'Age')}: ${esc(counterText(new Date()))}. ${now ? `Showing <b>${esc(now.title)}</b> first.` : ''}` : ''}</span><button class="btn sm primary" type="button" data-act="msSummary">Summary</button></div>${C().milestonesInfo?.note ? `<p class="tiny muted">${esc(C().milestonesInfo.note)}</p>` : ''}</section>` +
  groups.map(g => { const n = g.items.filter(i => getRec(P.track, `cl|${i.id}`)).length; const fl = flagged(g);
    return `<section class="card ${g === now ? 'nowcard' : ''}"><div class="row nowrap"><div class="grow">${g === now ? '<span class="nowtag">Now</span> ' : ''}<h3 class="h3" style="display:inline">${esc(g.title)}</h3>${g.sub ? `<div class="small muted">${esc(g.sub)}</div>` : ''}</div><span class="money">${n}/${g.items.length}</span></div><div class="bar"><span style="width:${g.items.length ? (n / g.items.length * 100) : 0}%"></span></div>
      ${fl && n < g.items.length ? `<div class="flagnote">${svg('flag')}<span>${esc(msFlagText())}</span></div>` : ''}
      <ul class="list">${g.items.map(i => checkRow(`cl|${i.id}`, P.track, `${fl && !getRec(P.track, `cl|${i.id}`) ? '⚑ ' : ''}${i.text}`, null, i.tag)).join('')}</ul></section>`; }).join('');
}
function budgetConf() {
  const b = C().budget || {}; const cats = (b.categories || []).map(c => ({...c, amount: shared(`budget.cat.${c.id}`) ?? c.amount}));
  return {currency: shared('budget.currency') || b.currency || '', monthly: shared('budget.monthly') ?? b.monthly ?? cats.reduce((a, c) => a + (+c.amount || 0), 0), cats};
}
const money = (n, cur) => `${cur ? cur + ' ' : ''}${Math.round(n).toLocaleString()}`;
function viewBudget() {
  const conf = budgetConf(); const k = UI.budgetMonth;
  const list = entries(P.budget, 'b|').filter(([, v]) => v.date?.startsWith(k)).sort((a, b) => b[1].date.localeCompare(a[1].date));
  const spent = list.reduce((a, [, v]) => a + (+v.amount || 0), 0);
  const sugg = C().budget?.suggestions?.[k];
  return `<div class="daybar"><button class="icon-btn" type="button" data-act="budgetShift" data-n="-1" aria-label="Previous month">${svg('left')}</button><div class="daypick">${esc(monthLabel(k))}</div><button class="icon-btn" type="button" data-act="budgetShift" data-n="1" aria-label="Next month">${svg('right')}</button></div>
    <section class="card"><div class="row nowrap"><div class="grow"><span class="eyebrow">Spent</span><div class="h2">${money(spent, conf.currency)}</div></div><div style="text-align:right"><span class="eyebrow">Left</span><div class="h3" style="color:${spent > conf.monthly ? 'var(--bad)' : 'var(--good)'}">${money(conf.monthly - spent, conf.currency)}</div></div></div>
      <div class="bar ${spent > conf.monthly ? 'over' : ''}"><span style="width:${Math.min(100, conf.monthly ? spent / conf.monthly * 100 : 0)}%"></span></div>
      ${conf.cats.map(c => { const s = list.filter(([, v]) => v.cat === c.id).reduce((a, [, v]) => a + (+v.amount || 0), 0); return `<div><div class="row nowrap small"><span class="grow">${esc(c.name)}</span><span class="money">${money(s, '')} / ${money(c.amount, '')}</span></div><div class="bar ${s > c.amount ? 'over' : ''}" style="height:6px"><span style="width:${Math.min(100, c.amount ? s / c.amount * 100 : 0)}%"></span></div></div>`; }).join('')}
      <button class="btn primary" type="button" data-act="addSpend">${svg('plus')} Add spending</button></section>
    ${sugg ? `<section class="card"><span class="eyebrow">Ideas to buy this month</span><ul class="bullets">${sugg.map(s => `<li>${esc(s)}</li>`).join('')}</ul></section>` : ''}
    <section class="card"><span class="eyebrow">Entries</span>${list.length ? `<ul class="list">${list.map(([key, v]) => `<li><span class="li-body"><span class="t">${esc(v.note || conf.cats.find(c => c.id === v.cat)?.name || 'Spending')}</span><span class="s">${esc(dayLabel(parseDay(v.date)))} · ${esc(conf.cats.find(c => c.id === v.cat)?.name || '')} · ${esc(personName(getMeta(P.budget, key)?.by))}</span></span><span class="money">${money(v.amount, '')}</span><button class="icon-btn" type="button" data-act="delSpend" data-key="${esc(key)}" aria-label="Delete">${svg('trash')}</button></li>`).join('')}</ul>` : '<p class="muted small">No spending logged this month.</p>'}</section>`;
}
function openSpendSheet() {
  const conf = budgetConf();
  openSheet('Add spending', `<form class="card" data-form="spend">
    <label class="field">Amount${conf.currency ? ` (${esc(conf.currency)})` : ''}<input type="number" name="amount" inputmode="decimal" min="0" step="any" required></label>
    <label class="field">Category<select name="cat">${conf.cats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
    <label class="field">What was it<input type="text" name="note" placeholder="Optional"></label>
    <label class="field">Date<input type="date" name="date" value="${UI.budgetMonth === ym(new Date()) ? ymd(new Date()) : UI.budgetMonth + '-01'}" required></label>
    <button class="btn primary block" type="submit">Save</button></form>`, 'spend');
}

/* ---------------- Library ---------------- */
function viewLibrary() {
  const q = UI.libQuery.trim().toLowerCase(); const ctx = ctxFor(new Date());
  let groups = []; const byGroup = {};
  for (const r of C().reference || []) { const g = r.group || ''; if (!byGroup[g]) { byGroup[g] = []; groups.push(g); } byGroup[g].push(r); }
  const sec = r => { if (q && !r.title.toLowerCase().includes(q) && !sectionText(r, ctx).includes(q)) return ''; const body = renderBlocks(r.blocks, ctx, r.title.toLowerCase().includes(q) ? '' : q); return body ? `<details class="acc" ${q ? 'open' : ''}><summary>${esc(r.title)}</summary><div class="acc-body">${body}</div></details>` : ''; };
  const html = groups.map(g => { const inner = byGroup[g].map(sec).join(''); return inner ? `${g ? `<p class="eyebrow" style="margin-top:6px">${esc(g)}</p>` : ''}${inner}` : ''; }).join('');
  return `<h2 class="h2">Library</h2>${askButton()}<input type="search" id="libSearch" placeholder="Search everything" value="${esc(UI.libQuery)}" aria-label="Search">
    <div id="libResults" style="display:flex;flex-direction:column;gap:10px">${html || '<div class="card empty">Nothing matches.</div>'}</div>`;
}
function openIdeaSheet() {
  const tags = Object.keys(C().tags || C().ideas || {});
  const mine = entries(P.custom, 'idea|');
  openSheet('My ideas', `<form class="card" data-form="idea"><label class="field">Area<select name="tag">${tags.map(t => `<option value="${esc(t)}">${esc(tagOf(t)?.name || t)}</option>`).join('')}</select></label>
    <label class="field">Idea<input type="text" name="text" required></label><button class="btn primary block" type="submit">Add idea</button></form>
    ${mine.length ? `<section class="card"><ul class="list">${mine.map(([k, v]) => `<li><span class="li-body"><span class="t">${esc(v.text)}</span><span>${chip(v.tag)}</span></span><button class="icon-btn" type="button" data-act="delIdea" data-key="${esc(k)}" aria-label="Delete">${svg('trash')}</button></li>`).join('')}</ul></section>` : ''}`, 'ideas');
}

/* ---------------- Settings ---------------- */
const sw = (act, on, label, extra = '') => `<button class="switch" type="button" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-act="${act}" ${extra}></button>`;
const miniSeg = (act, cur, opts) => `<div class="mini-seg" role="group">${opts.map(([v, n]) => `<button type="button" data-act="${act}" data-v="${esc(v)}" aria-pressed="${String(cur) === String(v)}">${esc(n)}</button>`).join('')}</div>`;
function viewSettings() {
  const n = waiting(); const conn = L.conn || {}; const steps = flowAll(); const off = new Set(shared('flow.off') || []);
  const conf = budgetConf(); const tok = conn.token ? `${conn.token.slice(0, 11)}…${conn.token.slice(-4)}` : '';
  const people = C().people || [];
  return `<h2 class="h2">Settings</h2>${askButton()}
  <details class="sgroup" data-g="sync" ${UI.setOpen?.has('sync') ? 'open' : ''}><summary><span class="grow"><b>Sync</b><small>${n ? `${n} waiting` : 'All synced'}</small></span></summary><div class="setlist">
    <div class="setrow"><div class="grow"><b>${n ? `${n} change${n === 1 ? '' : 's'} waiting` : 'Everything synced'}</b><small>Last synced ${esc(ago(SYNC.last))}${SYNC.error ? `. ${esc(SYNC.error)}` : ''}</small></div><button class="btn sm primary" type="button" data-act="syncNow">${svg('sync')} Sync</button></div>
    <div class="setrow"><div class="grow"><b>Sync automatically</b><small>When online, after each change and when the app opens</small></div>${sw('toggleLocal', L.autoSync, 'Sync automatically', 'data-k="autoSync"')}</div>
    <div class="setrow"><div class="grow"><b>Also check every</b><small>While the app is open</small></div>${miniSeg('setEvery', L.syncEvery, [[1, '1m'], [5, '5m'], [15, '15m'], [0, 'Off']])}</div>
  </div></details>
  ${MODES() ? `<details class="sgroup" data-g="mode" ${UI.setOpen?.has('mode') ? 'open' : ''}><summary><span class="grow"><b>${esc(C().modes.title || 'Mode')}</b><small>${esc(modeAt().name)}${modeAt().range ? ` · day ${modeAt().n} of ${modeAt().len}` : ''}</small></span></summary><div class="setlist">${modeCard('settings')}</div></details>` : ''}
  <details class="sgroup" data-g="phone" ${UI.setOpen?.has('phone') ? 'open' : ''}><summary><span class="grow"><b>This phone</b><small>Who I am, theme, text size</small></span></summary><div class="setlist">
    ${people.length ? `<div class="setrow"><div class="grow"><b>I am</b><small>Marks who did what</small></div>${miniSeg('setMe', L.me, people.map(p => [p.id, p.name]))}</div>` : ''}
    <div class="setrow"><div class="grow"><b>Theme</b></div>${miniSeg('setTheme', L.theme, [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']])}</div>
    <div class="setrow"><div class="grow"><b>Text size</b></div>${miniSeg('setSize', L.size, [['s', 'S'], ['m', 'M'], ['l', 'L'], ['xl', 'XL']])}</div>
    <div class="setrow"><div class="grow"><b>Colour</b></div><div class="swatches">${[['teal', '#1f7a66'], ['blue', '#2f63b8'], ['purple', '#6a4fc4'], ['rose', '#b8456b'], ['amber', '#a7650f']].map(([id, c]) => `<button type="button" data-act="setAccent" data-v="${id}" aria-pressed="${L.accent === id}" aria-label="${id}" style="background:${c}"></button>`).join('')}</div></div>
    <div class="setrow"><div class="grow"><b>Open on</b></div><select style="width:auto;min-height:38px;padding:6px 30px 6px 10px" data-setlocal="startTab">${TABS.filter(t => t[0] !== 'settings').map(([id, nm]) => `<option value="${id}" ${L.startTab === id ? 'selected' : ''}>${nm}</option>`).join('')}</select></div>
    <div class="setrow"><div class="grow"><b>Show tips</b><small>Small hints inside steps</small></div>${sw('toggleLocal', L.hints, 'Show tips', 'data-k="hints"')}</div>
    <div class="setrow"><div class="grow"><b>Vibrate on save</b><small>Android only</small></div>${sw('toggleLocal', L.haptics, 'Vibrate on save', 'data-k="haptics"')}</div>
    <div class="setrow"><div class="grow"><b>Ask before deleting</b></div>${sw('toggleLocal', L.confirmDeletes, 'Ask before deleting', 'data-k="confirmDeletes"')}</div>
  </div></details>
  <details class="sgroup" data-g="flow" ${UI.setOpen?.has('flow') ? 'open' : ''}><summary><span class="grow"><b>Daily flow (shared)</b><small>Turn steps on or off, change order</small></span></summary><div class="setlist">
    ${steps.map((s, i) => `<div class="setrow"><div class="grow"><b>${esc(tpl(shortTitle(s), ctxFor(new Date())))}</b><small>${s.when ? `${s.when.weekdays ? ` · only ${s.when.weekdays.map(w => WD[w].slice(0, 3)).join(', ')}` : ''}${s.when.monthDays ? ` · days ${s.when.monthDays.join('–')} of month` : ''}`.replace(/^ · /, '') : 'Every day'}${s.kind === 'period' ? ' · only when active' : ''}${Array.isArray(s.modes) && MODES() ? ` · only ${s.modes.map(m => modeDef(m)?.short || modeDef(m)?.name || m).join(', ')}` : ''}</small>
      ${s.when || Array.isArray(s.modes) ? `<label class="tiny row" style="margin-top:4px;gap:6px"><input type="checkbox" data-act="always" data-id="${esc(s.id)}" ${shared(`flow.always.${s.id}`) ? 'checked' : ''} style="width:18px;height:18px;min-height:0"> Show every day</label>` : ''}</div>
      <span class="ctl"><span class="order-btns"><button class="icon-btn" type="button" data-act="flowMove" data-id="${esc(s.id)}" data-n="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">${svg('up')}</button><button class="icon-btn" type="button" data-act="flowMove" data-id="${esc(s.id)}" data-n="1" ${i === steps.length - 1 ? 'disabled' : ''} aria-label="Move down">${svg('down')}</button></span>
      ${sw('flowToggle', !off.has(s.id), `Show ${s.title}`, `data-id="${esc(s.id)}"`)}</span></div>`).join('')}
    <button class="setrow" type="button" data-act="flowReset"><span class="grow"><b>Reset order and switches</b></span></button>
  </div></details>
  ${C().budget ? `<details class="sgroup" data-g="budget" ${UI.setOpen?.has('budget') ? 'open' : ''}><summary><span class="grow"><b>Budget (shared)</b><small>Monthly amounts</small></span></summary><div class="setlist">
    <div class="setrow"><div class="grow"><b>Monthly total</b></div><input type="number" inputmode="decimal" style="width:120px" data-shared="budget.monthly" value="${esc(conf.monthly)}"></div>
    ${conf.cats.map(c => `<div class="setrow"><div class="grow"><b>${esc(c.name)}</b></div><input type="number" inputmode="decimal" style="width:120px" data-shared="budget.cat.${esc(c.id)}" value="${esc(c.amount)}"></div>`).join('')}
    <div class="setrow"><div class="grow"><b>Currency label</b></div><input type="text" style="width:120px" data-shared="budget.currency" value="${esc(conf.currency)}"></div>
  </div></details>` : ''}
  ${(C().reminders || []).length ? `<details class="sgroup" data-g="rem" ${UI.setOpen?.has('rem') ? 'open' : ''}><summary><span class="grow"><b>Reminders</b><small>Calendar alerts</small></span></summary><div class="setlist">
    ${remList().map(r => `<div class="setrow"><div class="grow"><b>${esc(r.title)}</b><small>${esc(r.when || '')}</small></div><input type="time" style="width:112px" data-remtime="${esc(r.id)}" value="${esc(r.time)}" aria-label="Time for ${esc(r.title)}">${sw('remToggle', r.on, r.title, `data-id="${esc(r.id)}"`)}</div>`).join('')}
    <button class="setrow" type="button" data-act="ics"><span class="grow"><b>Add these to my calendar</b><small>Phones can't get app alerts without a server, so this makes calendar alerts instead. Download again after changes.</small></span><span class="chev"></span></button>
  </div></details>` : ''}
  <details class="sgroup" data-g="rec" ${UI.setOpen?.has('rec') ? 'open' : ''}><summary><span class="grow"><b>Recordings</b><small>Voice note length, photo size</small></span></summary><div class="setlist">
    <div class="setrow"><div class="grow"><b>Longest voice note</b></div>${miniSeg('setAudioMax', L.audioMax, [[2, '2m'], [5, '5m'], [10, '10m'], [30, '30m']])}</div>
    <div class="setrow"><div class="grow"><b>Photo size</b><small>Smaller syncs faster</small></div>${miniSeg('setPhoto', L.photoSize, [[1024, 'S'], [1600, 'M'], [2400, 'L']])}</div>
  </div></details>
  <details class="sgroup" data-g="content" ${UI.setOpen?.has('content') ? 'open' : ''}><summary><span class="grow"><b>Content</b><small>Own ideas, backup</small></span></summary><div class="setlist">
    <button class="setrow" type="button" data-act="addIdea"><span class="grow"><b>My own activity ideas</b><small>${entries(P.custom, 'idea|').length} added</small></span><span class="chev"></span></button>
    <button class="setrow" type="button" data-act="reloadContent"><span class="grow"><b>Reload content from repo</b><small>${esc(conn.contentPath || CONTENT_DEFAULT)}</small></span><span class="chev"></span></button>
    <button class="setrow" type="button" data-act="exportData"><span class="grow"><b>Download a backup</b><small>All data from this phone as one file. Last: ${L.lastBackup ? esc(ago(L.lastBackup)) : 'never'}. A reminder shows monthly.</small></span><span class="chev"></span></button>
  </div></details>
  <details class="sgroup" data-g="conn" ${UI.setOpen?.has('conn') ? 'open' : ''}><summary><span class="grow"><b>Connection</b><small>Token and repo</small></span></summary><div class="setlist">
    <div class="setrow"><div class="grow"><b>Repo</b><small>${esc(conn.owner)}/${esc(conn.repo)} · ${esc(conn.branch || 'main')}</small></div></div>
    <div class="setrow"><div class="grow"><b>Token</b><small>${esc(tok)} · stored only on this phone</small></div></div>
    <div class="setrow"><div class="grow"><b>Token ends on</b><small>${conn.expires ? `${esc(dayLabel(parseDay(conn.expires)))} ${parseDay(conn.expires).getFullYear()}. A reminder shows 30 days before.` : 'Enter the date GitHub showed, so the app can remind you'}</small></div><input type="date" style="width:150px" data-setexp value="${esc(conn.expires || '')}" aria-label="Token end date"></div>
    <button class="setrow" type="button" data-act="testConn"><span class="grow"><b>Test connection</b></span><span class="chev"></span></button>
    <button class="setrow" type="button" data-act="changeToken"><span class="grow"><b>Change token or repo</b></span><span class="chev"></span></button>
    <button class="setrow" type="button" data-act="lock"><span class="grow"><b>Lock app</b><small>Removes the token from this phone. Data stays.</small></span><span class="chev"></span></button>
    <button class="setrow" type="button" data-act="wipe"><span class="grow"><b style="color:var(--bad)">Erase this phone</b><small>Removes token, data and recordings from this phone only</small></span><span class="chev"></span></button>
  </div></details>
  <details class="sgroup" data-g="app" ${UI.setOpen?.has('app') ? 'open' : ''}><summary><span class="grow"><b>App</b><small>Install, update</small></span></summary><div class="setlist">
    ${!isStandalone() ? `<button class="setrow" type="button" data-act="installHelp"><span class="grow"><b>Install on Home Screen</b></span><span class="chev"></span></button>` : ''}
    <button class="setrow" type="button" data-act="checkUpdate"><span class="grow"><b>Check for app update</b><small>Version ${APP_VERSION}</small></span><span class="chev"></span></button>
  </div></details>
  <p class="tiny muted" style="text-align:center">The app code is public. Your content and data live only in your private repo and on this phone.</p>`;
}

/* ---------------- sheets ---------------- */
function openSheet(title, html, kind = '') {
  $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; const s = $('#sheet'); s.dataset.kind = kind; s.hidden = false; document.body.classList.add('noscroll');
  $('#sheetBody').scrollTop = 0; hydrateMedia($('#sheetBody'));
}
function closeSheet() { $('#sheet').hidden = true; $('#sheet').dataset.kind = ''; document.body.classList.remove('noscroll'); }
function fillSyncSheet() {
  const n = waiting();
  const byPath = {}; OPS.forEach(o => { byPath[o.path] = (byPath[o.path] || 0) + 1; });
  $('#sheetBody').innerHTML = `<section class="card"><div class="stat"><div><b>${n}</b><span>waiting</span></div><div><b>${navigator.onLine ? 'Online' : 'Offline'}</b><span>connection</span></div></div>
    <p>${n ? 'These changes are saved on this phone. They upload to GitHub the next time the app is online.' : 'Everything on this phone is in GitHub.'}</p>
    <p class="small muted">Last synced ${esc(ago(SYNC.last))}.${SYNC.state === 'syncing' ? ' Syncing now…' : ''}</p>
    ${SYNC.error ? `<p class="err">${esc(SYNC.error)}</p>` : ''}
    <button class="btn primary block" type="button" data-act="syncNow" ${SYNC.busy ? 'disabled' : ''}>${svg('sync')} Sync now</button></section>
    ${n ? `<section class="card"><span class="eyebrow">Waiting</span><ul class="list">${Object.entries(byPath).map(([p, c]) => `<li><span class="li-body"><span class="t">${esc(p.replace(/^data\//, ''))}</span></span><span class="money">${c}</span></li>`).join('')}${MEDIAQ.map(q => `<li><span class="li-body"><span class="t">${esc(q.path.split('/').pop())}</span><span class="s">${q.op === 'put' ? 'Recording to upload' : 'Recording to delete'}</span></span></li>`).join('')}</ul></section>` : ''}`;
}

/* ---------------- media capture ---------------- */
async function recStart(el) {
  const target = el?.dataset?.target || 'day';
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast('Recording is not supported in this browser');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { return toast('Microphone permission was not given'); }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/aac'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  const mr = new MediaRecorder(stream, type ? {mimeType: type} : undefined); const chunks = [];
  mr.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
  const started = Date.now(); const day = dk();
  mr.onstop = async () => {
    stream.getTracks().forEach(t => t.stop()); clearInterval(UI.rec?.timer); UI.rec = null;
    const mime = (mr.mimeType || type || 'audio/mp4').split(';')[0]; const blob = new Blob(chunks, {type: mime});
    if (blob.size) { if (target === 'shelf') await saveShelf(blob, mime, (Date.now() - started) / 1000); else await saveMedia(day, 'audio', blob, mime, (Date.now() - started) / 1000); }
    render();
  };
  mr.start(1000);
  UI.rec = {mr, started, target, timer: setInterval(() => { const s = Math.floor((Date.now() - started) / 1000); const t = $('#recTime'); if (t) t.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; if (s >= L.audioMax * 60) mr.stop(); }, 250)};
  render();
}
async function saveMedia(day, kind, blob, mime, dur) {
  const id = uid(); const ext = mime.includes('jpeg') ? 'jpg' : mime.includes('webm') ? 'webm' : 'm4a';
  const path = `recordings/${day.slice(0, 7)}/${day}-${id}.${extOf(mime)}`;
  await DB.set(path, {data: await blob.arrayBuffer(), mime}, 'blobs');
  MEDIAQ.push({id: uid(), op: 'put', path}); await persistQueues();
  await put(P.log(parseDay(day)), `${day}|media|${id}`, {path, kind, mime, dur: dur || 0, size: blob.size, at: Date.now(), by: L.me});
}
async function savePhoto(file) {
  try {
    const url = URL.createObjectURL(file); const img = new Image(); img.src = url; await img.decode();
    const max = L.photoSize; const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * sc); cv.height = Math.round(img.naturalHeight * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
    const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.82));
    await saveMedia(dk(), 'photo', blob, 'image/jpeg'); render(); toast('Photo saved on phone');
  } catch (e) { toast('Could not read that photo'); }
}


/* ---------------- research features ---------------- */
const P2 = {shelf: 'data/shelf.json', review: 'data/review.json', words: 'data/words.json', sleep: 'data/sleep.json', requests: 'data/requests.json'};
function ageMonths(d = new Date()) { const c = C().counter; if (!c?.from) return null; const b = parseDay(c.from); let m = (d.getFullYear() - b.getFullYear()) * 12 + d.getMonth() - b.getMonth(); if (d.getDate() < b.getDate()) m--; return m; }
const timeOf = t => new Date(t).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
const extOf = mime => mime.includes('jpeg') ? 'jpg' : mime.includes('png') ? 'png' : mime.startsWith('video/') ? (mime.includes('webm') ? 'webm' : mime.includes('quicktime') ? 'mov' : 'mp4') : mime.includes('webm') ? 'webm' : 'm4a';
const tagSelect = (name, cur) => `<select name="${name}"><option value="">No area</option>${Object.keys(C().tags || {}).map(t => `<option value="${esc(t)}" ${cur === t ? 'selected' : ''}>${esc(tagOf(t).name)}</option>`).join('')}</select>`;
function playerFor(v) {
  const mime = esc(v.mime || '');
  if (v.kind === 'photo') return `<img alt="Photo" data-src="${esc(v.path)}" data-mime="${mime}">`;
  if (v.kind === 'video') return `<video controls playsinline preload="metadata" data-src="${esc(v.path)}" data-mime="${mime}"></video>`;
  return `<audio controls preload="none" data-src="${esc(v.path)}" data-mime="${mime}"></audio>`;
}

/* 1. media notes */
const mediaFields = () => C().media?.fields || [{id: 'shows', label: 'What it shows'}, {id: 'next', label: 'Next idea'}];
function mediaNoteHtml(v) {
  const f = mediaFields().filter(x => v.note?.[x.id]);
  if (!v.tag && !f.length) return '';
  return `<div class="mnote">${v.tag ? chip(v.tag) : ''}${f.map(x => `<div class="small"><b>${esc(x.label)}:</b> ${esc(v.note[x.id])}</div>`).join('')}</div>`;
}
function openMediaNote(key) {
  const path = P.log(parseDay(key.slice(0, 10))); const v = getRec(path, key); if (!v) return;
  openSheet('Add a note', `<form class="card" data-form="mnote" data-key="${esc(key)}">
    <label class="field">${esc(C().media?.tagLabel || 'Area')}${tagSelect('tag', v.tag)}</label>
    ${mediaFields().map(x => `<label class="field">${esc(x.label)}${x.hint ? `<small>${esc(x.hint)}</small>` : ''}<textarea name="${esc(x.id)}" rows="2">${esc(v.note?.[x.id] || '')}</textarea></label>`).join('')}
    <button class="btn primary block" type="submit">Save note</button></form>`, 'mnote');
}

/* 2. milestones by age */
function msState() {
  const am = ageMonths(); const groups = C().checklists || [];
  const aged = groups.filter(g => g.age != null);
  const now = am == null ? null : aged.find(g => g.age >= am) || null;
  const flagged = g => am != null && g.age != null && g.age < am;
  return {am, now, flagged};
}
function msFlagText() { return C().milestonesInfo?.flagText || 'Past this age and not ticked yet. Worth raising at the next check-up.'; }
function openMsSummary() {
  const {am, flagged} = msState(); const today = new Date();
  const rows = (C().checklists || []).map(g => {
    const done = g.items.filter(i => getRec(P.track, `cl|${i.id}`)); const not = g.items.filter(i => !getRec(P.track, `cl|${i.id}`));
    return `<section class="card print-block"><h3 class="h3">${esc(g.title)}${g.sub ? ` <span class="small muted">(${esc(g.sub)})</span>` : ''}</h3>
      ${done.length ? `<div><p class="blk-title">Doing (${done.length})</p><ul class="bullets">${done.map(i => `<li>${esc(i.text)} <span class="tiny muted">${esc(String(getRec(P.track, `cl|${i.id}`)).length === 10 ? getRec(P.track, `cl|${i.id}`) : '')}</span></li>`).join('')}</ul></div>` : ''}
      ${not.length ? `<div><p class="blk-title">${flagged(g) ? '⚑ Not yet, past this age' : 'Not yet'} (${not.length})</p><ul class="bullets">${not.map(i => `<li>${esc(i.text)}</li>`).join('')}</ul></div>` : ''}</section>`;
  }).join('');
  const notes = C().milestonesInfo?.note ? `<p class="small muted">${esc(C().milestonesInfo.note)}</p>` : '';
  openSheet('Milestone summary', `<div class="row no-print"><button class="btn primary" type="button" data-act="printSheet">Print or save as PDF</button><button class="btn" type="button" data-act="shareMs">Share as text</button></div>
    <div class="card print-block"><b>${esc(C().title || '')}</b><span class="small">${esc(dayLabel(today))} ${today.getFullYear()}${am != null ? ` · ${esc(C().counter?.label || 'Age')} ${esc(counterText(today))}` : ''}</span>${notes}</div>${rows}`, 'ms');
}
function msText() {
  const t = new Date(); let out = `${C().title || ''} milestones, ${dayLabel(t)} ${t.getFullYear()} (${counterText(t)})\n`; const {flagged} = msState();
  for (const g of C().checklists || []) { out += `\n${g.title}\n`; for (const i of g.items) { const d = getRec(P.track, `cl|${i.id}`); out += `${d ? '✓' : flagged(g) ? '⚑' : '○'} ${i.text}\n`; } }
  return out;
}

/* 3. shelf */
const shelfItems = () => entries(P2.shelf, 'sh|').sort((a, b) => b[1].at - a[1].at);
const playsOf = id => entries(P2.shelf, `pl|${id}|`).map(([k]) => k.split('|')[2]).sort();
function shelfPick(day) {
  const items = shelfItems(); if (!items.length) return null;
  const today = items.find(([k]) => getRec(P2.shelf, `pl|${k.slice(3)}|${day}`)); if (today) return today;
  return [...items].sort((a, b) => (playsOf(a[0].slice(3)).pop() || '') .localeCompare(playsOf(b[0].slice(3)).pop() || '') || a[1].at - b[1].at)[0];
}
function shelfItemHtml([k, v], full) {
  const id = k.slice(3); const plays = playsOf(id); const last = plays[plays.length - 1];
  const queued = MEDIAQ.some(q => q.path === v.path && q.op === 'put');
  return `<div class="shelf-item"><div class="row nowrap"><b class="grow">${esc(v.title || 'Recording')}</b>${full ? `<button class="icon-btn" type="button" data-act="shelfRename" data-key="${esc(k)}" aria-label="Rename">${svg('edit')}</button><button class="icon-btn" type="button" data-act="shelfDel" data-key="${esc(k)}" aria-label="Delete">${svg('trash')}</button>` : ''}</div>
    ${playerFor(v)}<div class="tiny muted">${esc(personName(v.by))} · ${esc(dayLabel(new Date(v.at)))} · played ${plays.length}×${last ? `, last ${esc(dayLabel(parseDay(last)))}` : ''} · ${queued ? 'on phone' : 'synced'}</div></div>`;
}
function renderShelfStep(s) {
  const pick = shelfPick(dk()); const played = pick && getRec(P2.shelf, `pl|${pick[0].slice(3)}|${dk()}`);
  return `${pick ? `<div class="chosen ${played ? 'isdone' : ''}"><span class="eyebrow">${played ? 'Played today' : 'Tonight’s pick'}</span>${shelfItemHtml(pick)}
      <button class="btn ${played ? '' : 'primary'} donebtn" type="button" data-act="shelfPlayed" data-id="${esc(pick[0].slice(3))}">${played ? 'Undo' : `${svg('check')} Played it`}</button></div>`
    : `<p class="muted">${esc(s.empty || 'Nothing on the shelf yet. Record something to add one.')}</p>`}
    ${shelfAddHtml()}<p class="tiny muted">${shelfItems().length} on the shelf. Manage them in Track › Shelf.</p>`;
}
function shelfAddHtml() {
  return UI.rec?.target === 'shelf' ? `<div class="rec-live"><span class="rdot"></span><span class="time" id="recTime">0:00</span><button class="btn primary" type="button" data-act="recStop">${svg('stop')} Stop</button></div>`
    : `<div class="row nowrap"><button class="btn grow" type="button" data-act="recStart" data-target="shelf">${svg('mic')} Record</button><label class="btn grow" style="position:relative">${svg('video')} Add video<input type="file" accept="video/*,audio/*" data-shelf-file style="position:absolute;inset:0;opacity:0;width:100%"></label></div>`;
}
async function saveShelf(blob, mime, dur, title) {
  if (blob.size > 60e6) return toast('That file is too big (over 60 MB). Try a shorter clip.');
  const id = uid(); const path = `recordings/shelf/${id}.${extOf(mime)}`;
  await DB.set(path, {data: await blob.arrayBuffer(), mime}, 'blobs');
  MEDIAQ.push({id: uid(), op: 'put', path}); await persistQueues();
  await put(P2.shelf, `sh|${id}`, {path, kind: mime.startsWith('video/') ? 'video' : 'audio', mime, title: title || `${personName(L.me) || 'Recording'}, ${dayLabel(new Date())}`, dur: dur || 0, size: blob.size, at: Date.now(), by: L.me});
  toast('Saved to the shelf');
}

/* 4. spaced review */
function reviewState(id, v, d) {
  const iv = v.intervals || [1, 2, 4, 7, 14]; const done = entries(P2.review, `rd|${id}|`).map(([k]) => k.split('|')[2]);
  for (let i = 0; i < iv.length; i++) { const due = ymd(addDays(parseDay(v.start), iv[i])); if (done.some(x => x >= due)) continue; return {due, n: i + 1, of: iv.length, dueNow: due <= ymd(d), doneToday: done.includes(ymd(d))}; }
  return {finished: true, doneToday: done.includes(ymd(d))};
}
function renderReview(s) {
  const d = UI.day; const items = entries(P2.review, 'rv|').map(([k, v]) => [k.slice(3), v, reviewState(k.slice(3), {...v, intervals: v.intervals || s.intervals}, d)]);
  const due = items.filter(x => x[2].dueNow || x[2].doneToday); const later = items.filter(x => !x[2].finished && !x[2].dueNow && !x[2].doneToday); const fin = items.filter(x => x[2].finished && !x[2].doneToday);
  return `${due.length ? `<ul class="list">${due.map(([id, v, st]) => `<li><button class="check-row" type="button" role="checkbox" aria-checked="${!!st.doneToday}" data-act="reviewDone" data-id="${esc(id)}"><span class="tick">${svg('check')}</span><span class="li-body"><span class="t">${esc(v.text)}</span><span class="s">${st.finished ? 'Last review done' : `Review ${st.n} of ${st.of}`}</span></span></button></li>`).join('')}</ul>` : `<p class="muted">Nothing to review today.</p>`}
    <form class="row nowrap" data-form="review"><input type="text" name="text" list="reviewList" placeholder="She learned something new? Add it" aria-label="New item"><button class="btn sm" type="submit">Add</button></form>
    <datalist id="reviewList">${(s.suggest || []).map(x => `<option value="${esc(x)}">`).join('')}</datalist>
    ${later.length ? `<details><summary class="small muted">Coming up (${later.length})</summary><ul class="list" style="margin-top:6px">${later.map(([id, v, st]) => `<li><span class="li-body"><span class="t">${esc(v.text)}</span><span class="s">Next: ${esc(dayLabel(parseDay(st.due)))}</span></span><button class="icon-btn" type="button" data-act="reviewDel" data-id="${esc(id)}" aria-label="Remove">${svg('trash')}</button></li>`).join('')}</ul></details>` : ''}
    ${fin.length ? `<p class="tiny muted">Learned for good: ${fin.map(x => esc(x[1].text)).join(', ')}</p>` : ''}`;
}
function reviewStatus(s) { const items = entries(P2.review, 'rv|').map(([k, v]) => reviewState(k.slice(3), {...v, intervals: v.intervals || s.intervals}, UI.day)); const due = items.filter(x => x.dueNow || x.doneToday); if (!due.length) return ''; return due.every(x => x.doneToday) ? 'done' : due.some(x => x.doneToday) ? 'partial' : ''; }

/* 5. counters + 10. sleep */
function sleepEntries() { return entries(P2.sleep, 'sl|').sort((a, b) => (b[1].start || '').localeCompare(a[1].start || '')); }
const hrs = (a, b) => Math.max(0, (new Date(b) - new Date(a)) / 36e5);
function sleepFor(day) { return sleepEntries().filter(([, v]) => v.end && v.end.slice(0, 10) === day).reduce((t, [, v]) => t + hrs(v.start, v.end), 0); }
function sleepTarget(d = new Date()) { const am = ageMonths(d); const bands = C().sleep?.targets || []; return bands.find(b => am == null || b.toMonths == null || am <= b.toMonths) || null; }
const openSleep = () => sleepEntries().find(([, v]) => !v.end);
const fmtH = h => `${Math.floor(h)}h ${pad(Math.round((h % 1) * 60))}m`;
function renderCounters(s) {
  return `<div class="counters">${(s.counters || []).map(c => {
    if (c.source === 'sleep') { const h = sleepFor(dk()); const t = sleepTarget(UI.day); const ok = t && h >= t.min && h <= t.max; const op = openSleep();
      return `<div class="counter"><div class="row nowrap"><b class="grow">${esc(c.label)}</b><span class="cval ${h ? (ok ? 'good' : 'warn') : ''}">${h ? fmtH(h) : '–'}</span></div>
        <div class="tiny muted">${t ? `Aim: ${t.min} to ${t.max} hours, naps included` : ''}${c.note ? ` · ${esc(c.note)}` : ''}</div>
        <div class="row">${op ? `<button class="btn sm primary" type="button" data-act="sleepWake">Awake now (asleep since ${esc(timeOf(op[1].start))})</button>` : `<button class="btn sm" type="button" data-act="sleepStart" data-kind="nap">Nap starts now</button><button class="btn sm" type="button" data-act="sleepStart" data-kind="night">Bedtime now</button>`}<button class="btn sm" type="button" data-act="sleepAdd">Add times</button></div></div>`; }
    const v = +logGet('counter', c.id) || 0; const max = c.max != null; const goal = max ? c.max : c.min || 0;
    const ok = max ? v <= c.max : v >= goal; const pct = Math.min(100, goal ? v / goal * 100 : 0);
    return `<div class="counter"><div class="row nowrap"><b class="grow">${esc(c.label)}</b><span class="cval ${v ? (ok ? 'good' : 'warn') : ''}">${v} ${esc(c.unit || '')}</span></div>
      <div class="bar ${max && v > c.max ? 'over' : ''}"><span style="width:${pct}%;${ok && !max ? 'background:var(--good)' : ''}"></span></div>
      <div class="tiny muted">${max ? `Up to ${c.max} ${esc(c.unit || '')}` : `Aim: ${goal} ${esc(c.unit || '')}`}${c.note ? ` · ${esc(c.note)}` : ''}</div>
      <div class="row"><button class="btn sm" type="button" data-act="count" data-id="${esc(c.id)}" data-n="${-(c.steps || [15])[0]}" ${v ? '' : 'disabled'} aria-label="Less">−${(c.steps || [15])[0]}</button>${(c.steps || [15]).map(n => `<button class="btn sm soft" type="button" data-act="count" data-id="${esc(c.id)}" data-n="${n}">+${n}</button>`).join('')}</div></div>`;
  }).join('')}</div>`;
}
function countersStatus(s) { return (s.counters || []).some(c => c.source === 'sleep' ? sleepFor(dk()) : +logGet('counter', c.id)) ? 'done' : ''; }
function openSleepSheet(key) {
  const v = key ? getRec(P2.sleep, key) : null; const now = new Date(); const local = d => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  openSheet(key ? 'Edit sleep' : 'Add sleep', `<form class="card" data-form="sleep" data-key="${esc(key || '')}">
    <div class="mini-seg" role="radiogroup" style="align-self:flex-start"><label class="tiny"><input type="radio" name="kind" value="night" ${v?.kind !== 'nap' ? 'checked' : ''}> Night</label><label class="tiny" style="margin-left:12px"><input type="radio" name="kind" value="nap" ${v?.kind === 'nap' ? 'checked' : ''}> Nap</label></div>
    <label class="field">Fell asleep<input type="datetime-local" name="start" value="${esc(v?.start || local(addDays(now, 0)))}" required></label>
    <label class="field">Woke up<input type="datetime-local" name="end" value="${esc(v?.end || local(now))}"></label>
    <button class="btn primary block" type="submit">Save</button></form>`, 'sleep');
}
function viewSleep() {
  const op = openSleep(); const t = sleepTarget();
  const days = Array.from({length: 14}, (_, i) => ymd(addDays(new Date(), -i)));
  const list = sleepEntries().slice(0, 40);
  return `<section class="card"><div class="row nowrap"><h3 class="h3 grow">Sleep and naps</h3>${t ? `<span class="tiny muted">Aim ${t.min}–${t.max} h</span>` : ''}</div>
      <div class="row">${op ? `<button class="btn primary" type="button" data-act="sleepWake">Awake now</button><span class="small muted">Asleep since ${esc(timeOf(op[1].start))}</span>` : `<button class="btn" type="button" data-act="sleepStart" data-kind="nap">Nap starts now</button><button class="btn" type="button" data-act="sleepStart" data-kind="night">Bedtime now</button>`}<button class="btn soft" type="button" data-act="sleepAdd">${svg('plus')} Add</button></div></section>
    <section class="card"><span class="eyebrow">Last 14 days</span><div class="sleepbars">${days.map(d => { const h = sleepFor(d); const ok = t && h >= t.min && h <= t.max; return `<div><span class="tiny">${esc(dayLabel(parseDay(d)).slice(0, 6))}</span><div class="bar"><span style="width:${Math.min(100, h / 16 * 100)}%;background:${h ? (ok ? 'var(--good)' : 'var(--hi)') : 'transparent'}"></span></div><span class="tiny money">${h ? fmtH(h) : '–'}</span></div>`; }).join('')}</div></section>
    <section class="card"><span class="eyebrow">Entries</span>${list.length ? `<ul class="list">${list.map(([k, v]) => `<li><span class="li-body"><span class="t">${v.kind === 'nap' ? 'Nap' : 'Night'} · ${esc(dayLabel(new Date(v.start)))} ${esc(timeOf(v.start))}${v.end ? ` to ${esc(timeOf(v.end))}` : ' (still asleep)'}</span><span class="s">${v.end ? fmtH(hrs(v.start, v.end)) : ''} · ${esc(personName(getMeta(P2.sleep, k)?.by))}</span></span><button class="icon-btn" type="button" data-act="sleepEdit" data-key="${esc(k)}" aria-label="Edit">${svg('edit')}</button><button class="icon-btn" type="button" data-act="sleepDel" data-key="${esc(k)}" aria-label="Delete">${svg('trash')}</button></li>`).join('')}</ul>` : '<p class="muted small">No sleep logged yet.</p>'}</section>`;
}

/* 6. weekly balance */
function areaCounts(fromDay, toDay) {
  const counts = {}; const add = t => { if (t && tagOf(t)) counts[t] = (counts[t] || 0) + 1; };
  const itemTag = {}; for (const s of C().flow || []) { (s.items || []).forEach(it => { itemTag[`${s.id}|${it.id}`] = it.tag; }); }
  for (const path in FILES) {
    if (!path.startsWith('data/log/')) continue;
    for (const [k, v] of entries(path)) {
      const [day, step, item] = k.split('|'); if (day < fromDay || day > toDay) continue;
      if (step === 'media') { add(v.tag); continue; }
      if (item === 'pick' && v?.tag && getRec(path, `${day}|${step}|done`)) { add(v.tag); continue; }
      if (v === true && itemTag[`${step}|${item}`]) add(itemTag[`${step}|${item}`]);
    }
  }
  const rtag = (C().flow || []).find(s => s.kind === 'review')?.tag;
  if (rtag) for (const [k] of entries(P2.review, 'rd|')) { const day = k.split('|')[2]; if (day >= fromDay && day <= toDay) add(rtag); }
  const wtag = C().words?.tag; if (wtag) for (const [, v] of entries(P2.words, 'w|')) if (v.date >= fromDay && v.date <= toDay) add(wtag);
  return counts;
}
function balanceCard(fromDay, toDay, title) {
  const counts = areaCounts(fromDay, toDay); const tags = Object.keys(C().tags || {}); const max = Math.max(1, ...Object.values(counts));
  const gaps = tags.filter(t => !counts[t]);
  return `<section class="card"><div class="row nowrap"><h3 class="h3 grow">${esc(title)}</h3><span class="tiny muted">${tags.length - gaps.length} of ${tags.length} areas</span></div>
    <div class="balance">${tags.map(t => `<div class="brow"><span class="bl">${chip(t)}</span><div class="bar"><span style="width:${(counts[t] || 0) / max * 100}%;background:${esc(tagColor(t))}"></span></div><span class="tiny money">${counts[t] || '–'}</span></div>`).join('')}</div>
    ${gaps.length ? `<p class="small"><b>No time yet:</b> ${gaps.map(t => esc(tagOf(t).name)).join(', ')}. Tilt next week toward ${gaps.length > 2 ? 'two of these' : 'these'}.</p>` : '<p class="small">Every area got some time. Lovely balance.</p>'}</section>`;
}
function weekRange(d) { const x = new Date(d); const day = (x.getDay() + 6) % 7; const mon = addDays(x, -day); return [ymd(mon), ymd(addDays(mon, 6))]; }
function viewBalance() {
  const base = addDays(new Date(), 7 * (UI.balWeek || 0)); const [a, b] = weekRange(base);
  return `<div class="daybar"><button class="icon-btn" type="button" data-act="balShift" data-n="-1" aria-label="Previous week">${svg('left')}</button><div class="daypick">${esc(dayLabel(parseDay(a)))} to ${esc(dayLabel(parseDay(b)))}</div><button class="icon-btn" type="button" data-act="balShift" data-n="1" aria-label="Next week" ${(UI.balWeek || 0) >= 0 ? 'disabled' : ''}>${svg('right')}</button></div>${balanceCard(a, b, 'Areas this week')}`;
}

/* 7. on this day + recap */
function dayData(day) {
  const d = parseDay(day); const path = P.log(d); const out = {notes: [], media: [], mood: null};
  for (const [k, v] of entries(path, `${day}|`)) { const [, step, item] = k.split('|'); if (step === 'media') out.media.push(v); else if (item === 'mood') out.mood = v; else if (typeof v === 'string' && v.trim() && /^\d+$/.test(item)) out.notes.push(v.trim()); }
  return out;
}
function onThisDay() {
  const t = new Date(); const picks = [];
  for (const [n, label] of [[12, 'A year ago'], [6, '6 months ago'], [3, '3 months ago'], [1, 'A month ago']]) { const d = new Date(t.getFullYear(), t.getMonth() - n, t.getDate()); if (d.getDate() !== t.getDate()) continue; const x = dayData(ymd(d)); if (x.notes.length || x.media.length) picks.push([label, ymd(d), x]); }
  if (!picks.length) return '';
  const [label, day, x] = picks[0];
  return `<section class="card otd"><span class="eyebrow">On this day · ${esc(label)}</span>${x.notes[0] ? `<p>${esc(x.notes[0])}</p>` : ''}${x.media.filter(m => m.kind === 'photo').slice(0, 3).map(m => `<img class="thumb" alt="Photo" data-src="${esc(m.path)}" data-mime="image/jpeg">`).join('')}<button class="btn sm" type="button" data-act="openDay" data-day="${day}">Open that day</button></section>`;
}
function recapData(k) {
  const days = {}; const path = `data/log/${k}.json`;
  for (const [key, v] of entries(path)) { const [day, step, item] = key.split('|'); const d = days[day] || (days[day] = {}); if (step === 'day' && v) d.done = true; d.any = true; }
  const wins = []; for (const day of Object.keys(days).sort()) { const x = dayData(day); x.notes.forEach(n => wins.push([day, n])); }
  const media = entries(path).filter(([key]) => key.split('|')[1] === 'media').map(([, v]) => v);
  const words = entries(P2.words, 'w|').filter(([, v]) => v.date?.startsWith(k)).map(([, v]) => v);
  const ms = []; for (const g of C().checklists || []) for (const i of g.items) { const d = getRec(P.track, `cl|${i.id}`); if (typeof d === 'string' && d.startsWith(k)) ms.push(i.text); }
  const learned = entries(P2.review, 'rv|').filter(([, v]) => v.start?.startsWith(k)).map(([, v]) => v.text);
  const counts = areaCounts(`${k}-01`, `${k}-31`); const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => tagOf(t).name);
  return {days: Object.keys(days).length, done: Object.values(days).filter(d => d.done).length, wins, media, words, ms, learned, top};
}
function viewRecap() {
  const k = UI.recapMonth || ym(new Date()); const r = recapData(k);
  return `<div class="daybar"><button class="icon-btn" type="button" data-act="recapShift" data-n="-1" aria-label="Previous month">${svg('left')}</button><div class="daypick">${esc(monthLabel(k))}</div><button class="icon-btn" type="button" data-act="recapShift" data-n="1" aria-label="Next month" ${k >= ym(new Date()) ? 'disabled' : ''}>${svg('right')}</button></div>
    <section class="card"><div class="stat"><div><b>${r.days}</b><span>days logged</span></div><div><b>${r.media.length}</b><span>photos and voice</span></div><div><b>${r.words.length}</b><span>new words</span></div></div>
      ${r.top.length ? `<p class="small"><b>Most time on:</b> ${esc(r.top.join(', '))}</p>` : ''}
      ${r.ms.length ? `<p class="small"><b>New milestones:</b> ${esc(r.ms.join('; '))}</p>` : ''}
      ${r.learned.length ? `<p class="small"><b>Started learning:</b> ${esc(r.learned.join(', '))}</p>` : ''}
      ${r.words.length ? `<p class="small"><b>Words:</b> ${esc(r.words.map(w => w.text).join(', '))}</p>` : ''}
      <button class="btn primary" type="button" data-act="shareRecap">Send to ${esc(C().recap?.to || 'family')}</button></section>
    ${r.wins.length ? `<section class="card"><span class="eyebrow">Moments</span><ul class="list">${r.wins.slice(0, 30).map(([d, n]) => `<li><span class="li-body"><span class="s">${esc(dayLabel(parseDay(d)))}</span><span class="t">${esc(n)}</span></span></li>`).join('')}</ul></section>` : ''}
    ${r.media.some(m => m.kind === 'photo') ? `<section class="card"><span class="eyebrow">Photos</span><div class="thumbs">${r.media.filter(m => m.kind === 'photo').slice(0, 24).map(m => `<img class="thumb" alt="Photo" data-src="${esc(m.path)}" data-mime="image/jpeg">`).join('')}</div></section>` : ''}
    ${!r.days ? '<div class="card empty">Nothing logged this month.</div>' : ''}`;
}
function recapText(k) {
  const r = recapData(k); let t = `${C().title || ''}: ${monthLabel(k)}\n${r.days} days logged, ${r.media.length} photos and voice notes.\n`;
  if (r.top.length) t += `Most time on: ${r.top.join(', ')}.\n`; if (r.ms.length) t += `New milestones: ${r.ms.join('; ')}.\n`; if (r.learned.length) t += `Started learning: ${r.learned.join(', ')}.\n`; if (r.words.length) t += `New words: ${r.words.map(w => w.text).join(', ')}.\n`;
  if (r.wins.length) t += `\nMoments:\n${r.wins.slice(0, 12).map(([d, n]) => `- ${dayLabel(parseDay(d))}: ${n}`).join('\n')}\n`; return t;
}
async function shareText(title, text) {
  try { if (navigator.share) { await navigator.share({title, text}); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message.'); } catch (e) { openSheet(title, `<textarea rows="14" readonly>${esc(text)}</textarea>`); }
}

/* 8. words */
const langs = () => C().words?.languages || [{id: 'en', name: 'English'}];
function wordForm(compact) { return `<form class="row" data-form="word"><input type="text" name="text" placeholder="New word" aria-label="New word" required style="flex:1 1 100%"><select name="lang" style="flex:1 1 auto;width:auto">${langs().map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select><button class="btn sm" type="submit">${compact ? 'Add' : 'Add'}</button></form>`; }
function viewWords() {
  const all = entries(P2.words, 'w|').sort((a, b) => b[1].date.localeCompare(a[1].date));
  const byLang = l => all.filter(([, v]) => v.lang === l).length;
  const months = {}; all.forEach(([k, v]) => { (months[v.date.slice(0, 7)] ||= []).push([k, v]); });
  return `<section class="card"><div class="stat">${langs().map(l => `<div><b>${byLang(l.id)}</b><span>${esc(l.name)}</span></div>`).join('')}</div>${wordForm()}</section>
    ${Object.keys(months).map(m => `<section class="card"><div class="row nowrap"><h3 class="h3 grow">${esc(monthLabel(m))}</h3><span class="tiny muted">${months[m].length} new</span></div><div class="wordlist">${months[m].map(([k, v]) => `<span class="word"><b>${esc(v.text)}</b><small>${esc(langs().find(l => l.id === v.lang)?.name || v.lang)}</small><button class="icon-btn" type="button" data-act="wordDel" data-key="${esc(k)}" aria-label="Delete ${esc(v.text)}">${svg('trash')}</button></span>`).join('')}</div></section>`).join('') || '<div class="card empty">No words yet. Add them as she says them.</div>'}`;
}

/* 9. daily tip */
function dailyTip(s, d) { const it = s.daily?.items || []; if (!it.length) return ''; const doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5); return `<div class="tip">${svg('bulb')}<span><b>${esc(s.daily.label || 'Tip')}:</b> ${esc(it[doy % it.length])}</span></div>`; }

/* 11. token + backup nudges */
function nudges() {
  const out = []; const now = new Date();
  const exp = L.conn?.expires; if (exp) { const n = dayDiff(parseDay(exp), now); if (n <= 30) out.push(`<div class="nudge ${n < 0 ? 'bad' : ''}"><span class="grow">${n < 0 ? 'The GitHub token has ended. Sync is paused until you add a new one.' : `The GitHub token ends in ${n} day${n === 1 ? '' : 's'}. Make a new one before then.`}</span><button class="btn sm" type="button" data-act="tab" data-tab="settings">Settings</button></div>`); }
  const nw = newFromOthers(); if (nw.n) out.push(`<button class="nudge info" type="button" data-act="openTogether" data-who="${esc(nw.who)}"><span class="grow">${esc(personName(nw.who) || 'Someone')} added ${nw.n} new thing${nw.n === 1 ? '' : 's'}${nw.what ? `: ${esc(nw.what)}` : ''}.</span><small>See</small></button>`);
  const ans = entries(P2.requests, 'rq|').filter(([, v]) => v.reply && !v.seen && (!v.from || v.from === L.me)); if (ans.length) out.push(`<button class="nudge info" type="button" data-act="askOpen"><span class="grow">${ans.length === 1 ? 'Your request has an answer' : `${ans.length} requests have answers`}.</span><small>Read</small></button>`);
  if (MODES()) { const r = nextRange(now); const def = r && modeDef(r.mode); const n = r ? dayDiff(parseDay(r.from), now) : 99; if (def && n <= (def.soonDays ?? 7) && !modeAt(now).range && !modeDef(modeBase())?.ignoresDated) out.push(`<div class="nudge"><span class="grow">${esc(tpl(def.soon || '{name} starts in {n} days.', {name: def.name, n: n === 1 ? '1' : n}).replace('in 1 days', 'tomorrow'))}</span></div>`); }
  const lb = L.lastBackup || L.since || Date.now(); const snooze = L.backupSnooze || 0;
  if (Date.now() - lb > 30 * 864e5 && Date.now() > snooze && Object.keys(FILES).length) out.push(`<div class="nudge"><span class="grow">Time for the monthly backup file.</span><button class="btn sm primary" type="button" data-act="exportData">Download</button><button class="btn sm" type="button" data-act="backupLater">Later</button></div>`);
  return out.join('');
}

/* 12. calendar reminders */
function remList() { return (C().reminders || []).map(r => ({...r, time: L.rem?.[r.id]?.time || r.time, on: L.rem?.[r.id]?.on ?? true})); }
function icsFile() {
  const d = new Date(); const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daybook//EN', 'CALSCALE:GREGORIAN'];
  for (const r of remList().filter(r => r.on)) {
    const [h, m] = r.time.split(':'); const start = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(m)}00`;
    lines.push('BEGIN:VEVENT', `UID:${r.id}-${uid()}@daybook`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT10M', `RRULE:${r.rrule || 'FREQ=DAILY'}`, `SUMMARY:${String(r.title).replace(/[,;\\]/g, m => '\\' + m)}`, ...(r.text ? [`DESCRIPTION:${String(r.text).replace(/[,;\\]/g, m => '\\' + m)}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${String(r.title).replace(/[,;\\]/g, m => '\\' + m)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR'); return lines.join('\r\n') + '\r\n';
}
async function downloadIcs() {
  const text = icsFile(); const file = new File([text], 'daybook-reminders.ics', {type: 'text/calendar'});
  try { if (navigator.canShare?.({files: [file]})) { await navigator.share({files: [file], title: 'Reminders'}); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = 'daybook-reminders.ics'; document.body.appendChild(a); a.click(); a.remove();
}

/* ---------------- actions ---------------- */
const confirmDel = msg => !L.confirmDeletes || confirm(msg);
const ACT = {
  tab: el => { UI.tab = el.dataset.tab; if (el.dataset.open) UI.setOpen.add(el.dataset.open); if (UI.tab === 'plan' && !UI.planPath.length) UI.planPath = []; render(); window.scrollTo(0, 0); },
  openSync: () => { openSheet('Sync', '', 'sync'); fillSyncSheet(); },
  syncNow: () => { sync('manual'); },
  closeSheet,
  install: async () => { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice.catch(() => {}); installPrompt = null; const h = $('#installHint'); if (h) h.innerHTML = installHint(); },
  installHelp: () => openSheet('Install', installHint() || '<p>Already installed.</p>'),
  setMe: async el => { L.me = el.dataset.id || el.dataset.v; await saveLocal(); render(); },
  dayShift: el => { UI.day = addDays(UI.day, +el.dataset.n); render(); },
  goStep: el => { POS[dk()] = el.dataset.id; render(); window.scrollTo(0, 0); DB.set('pos', POS); },
  stepMove: async el => { const steps = flowSteps(); const i = curStepIndex(steps) + (+el.dataset.n); if (i < 0 || i >= steps.length) return; POS[dk()] = steps[i].id; render(); window.scrollTo(0, 0); DB.set('pos', POS); },
  finishDay: async () => { if (!logGet('day', 'done')) await logPut('day', 'done', true); toast('Day saved. Well done.'); render(); },
  openRef,
  tick: async el => { const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); await put(el.dataset.path, el.dataset.key, on ? (el.dataset.key.startsWith('cl|') ? ymd(new Date()) : true) : null); if (UI.tab === 'today') refreshStrip(); else safeRender(); },
  pick: async el => { const s = el.dataset.step; const cur = logGet(s, 'pick'); if (cur?.text === el.dataset.text) return; await logPut(s, 'pick', {text: el.dataset.text, tag: el.dataset.tag}); if (logGet(s, 'done')) await logPut(s, 'done', null); render(); },
  pickDone: async el => { const s = el.dataset.step; await logPut(s, 'done', logGet(s, 'done') ? null : true); render(); },
  ideaTag: el => { UI.ideaTag[el.dataset.step] = el.dataset.tag; render(); },
  moreIdeas: el => { UI.showAllIdeas[el.dataset.step] = !UI.showAllIdeas[el.dataset.step]; render(); },
  mood: async el => { const cur = logGet(el.dataset.step, 'mood'); await logPut(el.dataset.step, 'mood', cur === el.dataset.v ? null : el.dataset.v); render(); },
  dayDone: async () => { await logPut('day', 'done', logGet('day', 'done') ? null : true); render(); },
  recStart, recStop: () => UI.rec?.mr.state !== 'inactive' && UI.rec.mr.stop(),
  mediaDel: async el => {
    if (!confirmDel('Delete this recording?')) return; const key = el.dataset.key; const v = getRec(P.log(UI.day), key) || getRec(P.log(parseDay(key.slice(0, 10))), key);
    const path = P.log(parseDay(key.slice(0, 10)));
    if (v?.path) { const q = MEDIAQ.find(x => x.path === v.path && x.op === 'put'); if (q) MEDIAQ = MEDIAQ.filter(x => x !== q); else MEDIAQ.push({id: uid(), op: 'del', path: v.path}); await DB.del(v.path, 'blobs'); await persistQueues(); }
    await put(path, key, null); render();
  },
  planOpen: el => { UI.planPath = [...UI.planPath, el.dataset.id]; render(); window.scrollTo(0, 0); },
  planGo: el => { UI.planPath = UI.planPath.slice(0, +el.dataset.depth); render(); },
  planNow: () => { UI.planPath = nowPath(); render(); },
  seg: el => { UI.trackSeg = el.dataset.seg; render(); },
  togSpan: el => { UI.togSpan = el.dataset.v; UI.togShift = 0; render(); },
  togShift: el => { UI.togShift = Math.min(0, (UI.togShift || 0) + +el.dataset.n); render(); },
  togWho: el => { UI.togWho = el.dataset.v; render(); },
  openTogether: async el => { L.seenOther = Date.now(); await saveLocal(); UI.tab = 'track'; UI.trackSeg = 'together'; UI.togWho = el.dataset.who || UI.togWho; render(); window.scrollTo(0, 0); },
  askOpen: () => openAskSheet(),
  menuEdit: el => openMenuSheet(+el.dataset.wd),
  menuDay: el => openMenuSheet(+el.dataset.v),
  menuReset: async el => { const wd = +el.dataset.wd; for (const m of C().menu?.meals || []) await setShared(`menu.${wd}.${m.id}`, null); openMenuSheet(wd); render(); toast('Back to the plan'); },
  askDel: async el => { if (!confirmDel('Delete this request?')) return; await put(P2.requests, el.dataset.key, null); openAskSheet(); render(); },
  openDay: el => { UI.day = parseDay(el.dataset.day); const steps = flowSteps(); const sum = steps.find(s => s.kind === 'summary'); if (sum) POS[dk()] = sum.id; UI.tab = 'today'; render(); window.scrollTo(0, 0); },
  setModeBase: async el => { await setShared('mode.base', el.dataset.v); render(); toast(`Now: ${modeAt().name}`); },
  delModeRange: async el => { if (!confirmDel('Delete these dates?')) return; await setShared(`mode.range.${el.dataset.id}`, null); render(); },
  periodStart: async el => { await setShared(`period.${el.dataset.id}.start`, ymd(new Date())); render(); },
  periodStop: async el => { await setShared(`period.${el.dataset.id}.start`, null); render(); },
  budgetShift: el => { const d = parseDay(UI.budgetMonth + '-01'); d.setMonth(d.getMonth() + (+el.dataset.n)); UI.budgetMonth = ym(d); render(); },
  addSpend: openSpendSheet,
  delSpend: async el => { if (!confirmDel('Delete this entry?')) return; await put(P.budget, el.dataset.key, null); render(); },
  addIdea: openIdeaSheet,
  delIdea: async el => { await put(P.custom, el.dataset.key, null); openIdeaSheet(); render(); },
  toggleLocal: async el => { const k = el.dataset.k; L[k] = !L[k]; await saveLocal(); render(); if (k === 'autoSync' && L.autoSync) sync('toggle'); },
  setEvery: async el => { L.syncEvery = +el.dataset.v; await saveLocal(); startTimer(); render(); },
  setTheme: async el => { L.theme = el.dataset.v; await saveLocal(); render(); },
  setSize: async el => { L.size = el.dataset.v; await saveLocal(); render(); },
  setAccent: async el => { L.accent = el.dataset.v; await saveLocal(); render(); },
  setAudioMax: async el => { L.audioMax = +el.dataset.v; await saveLocal(); render(); },
  setPhoto: async el => { L.photoSize = +el.dataset.v; await saveLocal(); render(); },
  flowToggle: async el => { const off = new Set(shared('flow.off') || []); off.has(el.dataset.id) ? off.delete(el.dataset.id) : off.add(el.dataset.id); await setShared('flow.off', [...off]); render(); },
  flowMove: async el => { const ids = flowAll().map(s => s.id); const i = ids.indexOf(el.dataset.id); const j = i + (+el.dataset.n); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; await setShared('flow.order', ids); render(); },
  flowReset: async () => { if (!confirm('Reset the daily flow to the default order with all steps on?')) return; await setShared('flow.order', null); await setShared('flow.off', null); render(); },
  reloadContent: async () => { CONTENT_SHA = null; await sync('reload'); toast(CONTENT ? 'Content reloaded' : 'Could not reload'); render(); },
  exportData: () => { const data = {exported: new Date().toISOString(), app: APP_VERSION, files: Object.fromEntries(Object.entries(FILES).map(([p, f]) => [p, f.records])), waiting: waiting()}; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], {type: 'application/json'})); a.download = `daybook-backup-${ymd(new Date())}.json`; document.body.appendChild(a); a.click(); a.remove(); L.lastBackup = Date.now(); saveLocal(); safeRender(); },
  testConn: async () => { toast('Testing…'); try { const r = await gh(repoPath()); toast(r.private ? 'Connected. Repo is private.' : 'Connected, but the repo is PUBLIC.'); } catch (e) { toast(e.status === 0 ? 'Offline' : e.status === 401 ? 'Token refused' : `Error: ${e.message}`); } },
  changeToken: () => { L.conn = {...L.conn, token: ''}; render(); },
  lock: async () => { if (!confirm('Remove the token from this phone? Your data stays on the phone. You will need the token to unlock again.')) return; L.conn = {...L.conn, token: ''}; await saveLocal(); render(); },
  wipe: async () => { const n = waiting(); if (!confirm(n ? `${n} changes have not synced yet and will be lost. Erase this phone anyway?` : 'Erase the token and all data from this phone? Your GitHub repo is not touched.')) return; await Promise.all(['kv', 'files', 'blobs'].map(s => DB.clear(s))); location.reload(); },
  checkUpdate: async () => { const r = await navigator.serviceWorker?.getRegistration(); if (!r) return toast('No update service'); await r.update(); if (r.waiting) { r.waiting.postMessage('skipWaiting'); toast('Updating…'); } else toast('You have the latest version'); }
};
Object.assign(ACT, {
  mediaNote: el => openMediaNote(el.dataset.key),
  msSummary: openMsSummary, printSheet: () => window.print(), shareMs: () => shareText('Milestones', msText()),
  shelfPlayed: async el => { const k = `pl|${el.dataset.id}|${dk()}`; await put(P2.shelf, k, getRec(P2.shelf, k) ? null : true); render(); },
  shelfRename: async el => { const v = getRec(P2.shelf, el.dataset.key); const t = prompt('Name', v?.title || ''); if (t == null) return; await put(P2.shelf, el.dataset.key, {...v, title: t.trim() || v.title}); render(); },
  shelfDel: async el => { if (!confirmDel('Delete this recording from the shelf?')) return; const v = getRec(P2.shelf, el.dataset.key); if (v?.path) { const q = MEDIAQ.find(x => x.path === v.path && x.op === 'put'); if (q) MEDIAQ = MEDIAQ.filter(x => x !== q); else MEDIAQ.push({id: uid(), op: 'del', path: v.path}); await DB.del(v.path, 'blobs'); await persistQueues(); } await put(P2.shelf, el.dataset.key, null); render(); },
  reviewDone: async el => { const k = `rd|${el.dataset.id}|${dk()}`; await put(P2.review, k, getRec(P2.review, k) ? null : true); render(); },
  reviewDel: async el => { if (!confirmDel('Stop reviewing this one?')) return; await put(P2.review, `rv|${el.dataset.id}`, null); render(); },
  count: async el => { const id = el.dataset.id; const v = Math.max(0, (+logGet('counter', id) || 0) + (+el.dataset.n)); await logPut('counter', id, v || null); render(); },
  sleepStart: async el => { if (openSleep()) return; const d = new Date(); await put(P2.sleep, `sl|${uid()}`, {kind: el.dataset.kind, start: `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`, end: null}); toast('Asleep. Tap Awake when she wakes.'); render(); },
  sleepWake: async () => { const op = openSleep(); if (!op) return; const d = new Date(); await put(P2.sleep, op[0], {...op[1], end: `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`}); toast(`Slept ${fmtH(hrs(op[1].start, d))}`); render(); },
  sleepAdd: () => openSleepSheet(), sleepEdit: el => openSleepSheet(el.dataset.key),
  sleepDel: async el => { if (!confirmDel('Delete this sleep entry?')) return; await put(P2.sleep, el.dataset.key, null); render(); },
  balShift: el => { UI.balWeek = Math.min(0, (UI.balWeek || 0) + (+el.dataset.n)); render(); },
  recapShift: el => { const d = parseDay((UI.recapMonth || ym(new Date())) + '-01'); d.setMonth(d.getMonth() + (+el.dataset.n)); UI.recapMonth = ym(d); render(); },
  shareRecap: () => { const k = UI.recapMonth || ym(new Date()); shareText(`${monthLabel(k)} recap`, recapText(k)); },
  wordDel: async el => { if (!confirmDel('Delete this word?')) return; await put(P2.words, el.dataset.key, null); render(); },
  backupLater: async () => { L.backupSnooze = Date.now() + 7 * 864e5; await saveLocal(); render(); },
  remToggle: async el => { const id = el.dataset.id; L.rem = {...L.rem, [id]: {...(L.rem?.[id] || {}), on: el.getAttribute('aria-checked') !== 'true'}}; await saveLocal(); render(); },
  ics: downloadIcs
});
function refreshStrip() { if (UI.tab !== 'today') return; const strip = $('.strip'); if (!strip) return; const steps = flowSteps(); $$('button', strip).forEach((b, j) => { const st = stepStatus(steps[j]); b.classList.remove('done', 'partial'); if (st) b.classList.add(st); b.querySelector('i').innerHTML = st === 'done' ? svg('check', 'style="width:11px;height:11px;stroke-width:3.5"') : String(j + 1); }); }

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  if (el.tagName === 'INPUT' && el.type === 'checkbox') return;
  const fn = ACT[el.dataset.act]; if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'dayInput' && t.value) { UI.day = parseDay(t.value); render(); }
  if (t.id === 'photoInput' && t.files?.[0]) savePhoto(t.files[0]);
  if (t.dataset.shelfFile !== undefined && t.files?.[0]) { const f = t.files[0]; await saveShelf(f, f.type || 'video/mp4', 0, f.name.replace(/\.[^.]+$/, '')); render(); }
  if (t.dataset.setexp !== undefined) { L.conn = {...L.conn, expires: t.value || null, expiresManual: !!t.value}; await saveLocal(); render(); }
  if (t.dataset.remtime) { const id = t.dataset.remtime; L.rem = {...L.rem, [id]: {...(L.rem?.[id] || {}), time: t.value}}; await saveLocal(); }
  if (t.dataset.period && t.value) { await setShared(`period.${t.dataset.period}.start`, t.value); render(); }
  if (t.dataset.setlocal) { L[t.dataset.setlocal] = t.value; await saveLocal(); }
  if (t.dataset.act === 'always') { await setShared(`flow.always.${t.dataset.id}`, t.checked || null); render(); }
  if (t.dataset.shared) { const v = t.type === 'number' ? (t.value === '' ? null : +t.value) : (t.value || null); await setShared(t.dataset.shared, v); }
});
const saveNote = debounce(async (step, i, v, day) => { await put(P.log(parseDay(day)), `${day}|${step}|${i}`, v || null); refreshStrip(); }, 500);
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.note) saveNote(t.dataset.note, t.dataset.i, t.value, dk());
  if (t.id === 'libSearch') { UI.libQuery = t.value; const pos = t.selectionStart; render(); const n = $('#libSearch'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) {} }
});
document.addEventListener('submit', async e => {
  const f = e.target; e.preventDefault();
  if (f.id === 'unlockForm') return doUnlock(f);
  const d = Object.fromEntries(new FormData(f));
  if (['word', 'review', 'ownPick', 'idea', 'modeRange'].includes(f.dataset.form)) f.reset();
  if (f.dataset.form === 'ownPick' && d.text.trim()) { const s = f.dataset.step; await logPut(s, 'pick', {text: d.text.trim(), tag: ''}); await logPut(s, 'done', true); render(); }
  if (f.dataset.form === 'spend') { const amt = parseFloat(d.amount); if (!(amt >= 0)) return; await put(P.budget, `b|${uid()}`, {amount: amt, cat: d.cat, note: d.note.trim(), date: d.date}); UI.budgetMonth = d.date.slice(0, 7); closeSheet(); render(); toast('Saved on phone'); }
  if (f.dataset.form === 'mnote') { const key = f.dataset.key; const path = P.log(parseDay(key.slice(0, 10))); const v = getRec(path, key); const note = {}; mediaFields().forEach(x => { if ((d[x.id] || '').trim()) note[x.id] = d[x.id].trim(); }); await put(path, key, {...v, tag: d.tag || null, note}); closeSheet(); render(); toast('Note saved on phone'); }
  if (f.dataset.form === 'review' && d.text.trim()) { await put(P2.review, `rv|${uid()}`, {text: d.text.trim(), start: dk()}); render(); toast('Added. It comes back tomorrow.'); }
  if (f.dataset.form === 'word' && d.text.trim()) { await put(P2.words, `w|${uid()}`, {text: d.text.trim(), lang: d.lang, date: UI.tab === 'today' ? dk() : ymd(new Date())}); render(); toast('Word saved'); }
  if (f.dataset.form === 'sleep') { if (d.end && d.end <= d.start) return toast('Wake time must be after sleep time'); await put(P2.sleep, f.dataset.key || `sl|${uid()}`, {kind: d.kind || 'night', start: d.start, end: d.end || null}); closeSheet(); render(); }
  if (f.dataset.form === 'modeRange') { if (!d.from || !d.to) return; if (d.to < d.from) return toast('The end date is before the start date'); await setShared(`mode.range.${uid()}`, {mode: d.mode, from: d.from, to: d.to}); render(); toast(`${modeDef(d.mode)?.name || 'Dates'} saved`); }
  if (f.dataset.form === 'ask' && d.text.trim()) { await put(P2.requests, `rq|${uid()}`, {text: d.text.trim(), kind: d.kind || 'change', at: Date.now(), status: 'new', from: L.me}); f.reset(); openAskSheet(); render(); toast(navigator.onLine ? 'Sent. It is in the list below.' : 'Saved on phone. It goes out when you are online.'); }
  if (f.dataset.form === 'menu') { const wd = +f.dataset.wd; const M = C().menu; for (const m of M.meals) { const v = (d[m.id] || '').trim(); const def = M.days[wd]?.[m.id] || ''; await setShared(`menu.${wd}.${m.id}`, v && v !== def ? v : null); } closeSheet(); render(); toast('Menu saved'); }
  if (f.dataset.form === 'idea' && d.text.trim()) { await put(P.custom, `idea|${uid()}`, {tag: d.tag, text: d.text.trim()}); openIdeaSheet(); render(); toast('Idea added'); }
});
document.addEventListener('toggle', e => { const d = e.target; if (d.classList?.contains('sgroup')) { d.open ? UI.setOpen.add(d.dataset.g) : UI.setOpen.delete(d.dataset.g); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
window.addEventListener('online', () => { badge(); sync('online'); });
window.addEventListener('offline', () => { SYNC.state = 'offline'; badge(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { renderHeader(); if (L.autoSync) sync('visible'); } });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; const h = $('#installHint'); if (h) h.innerHTML = installHint(); });
window.addEventListener('appinstalled', () => { installPrompt = null; const h = $('#installHint'); if (h) h.innerHTML = ''; });
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => safeRender());
new MutationObserver(() => hydrateMedia($('#main'))).observe(document.getElementById('main'), {childList: true});

let timer;
function startTimer() { clearInterval(timer); if (L.syncEvery > 0) timer = setInterval(() => { if (L.autoSync && document.visibilityState === 'visible') sync('timer'); }, L.syncEvery * 60000); }

/* ---------------- boot ---------------- */
(async function boot() {
  try {
    L = {...DEFAULT_LOCAL, ...(await DB.get('local') || {})};
    const c = await DB.get('content'); if (c) { CONTENT = c.content; CONTENT_SHA = c.sha; }
    FILES = await DB.all('files'); OPS = await DB.get('ops') || []; MEDIAQ = await DB.get('mediaq') || []; POS = await DB.get('pos') || {};
    SYNC.last = await DB.get('lastSync') || 0;
  } catch (e) { console.error(e); }
  if (!L.since) { L.since = Date.now(); saveLocal(); }
  UI.tab = L.startTab || 'today';
  render(); startTimer();
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  if (L.conn?.token && L.autoSync) sync('boot');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(r => { r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('App update ready. Settings › Check for app update.'); }); }); }).catch(() => {});
    const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController || reloaded || UI.rec) return; reloaded = true; location.reload(); });
  }
})();

/* ---------------- Together: what each person did with her ---------------- */
function personActs(fromDay, toDay) {
  const out = {}; const me = id => out[id] || (out[id] = {days: new Set(), acts: 0, ticks: 0, notes: 0, media: 0, words: 0, ms: 0, tags: {}, feed: []});
  const itemTag = {}; for (const s of C().flow || []) for (const it of s.items || []) if (it.tag) itemTag[`${s.id}|${it.id}`] = it.tag;
  const stepTitle = Object.fromEntries((C().flow || []).map(s => [s.id, s.short || s.title]));
  for (const path in FILES) {
    if (!path.startsWith('data/log/')) continue;
    for (const [k, v, rec] of entries(path)) {
      const [day, step, item] = k.split('|'); if (!day || day < fromDay || day > toDay || !rec.by) continue;
      const x = me(rec.by); const tg = tag => { if (tag) x.tags[tag] = (x.tags[tag] || 0) + 1; };
      if (step === 'media') { x.media++; x.days.add(day); tg(v.tag); x.feed.push({t: rec.t, day, kind: v.kind, path: v.path, text: v.note ? Object.values(v.note).join(' · ') : (v.kind === 'photo' ? 'Photo' : 'Voice note')}); continue; }
      if (item === 'pick' && v?.text) { if (getRec(path, `${day}|${step}|done`)) { x.acts++; x.days.add(day); tg(v.tag); x.feed.push({t: rec.t, day, text: v.text, tag: v.tag}); } continue; }
      if (item === 'done' || step === 'day') continue;
      if (typeof v === 'string' && v.trim() && /^\d+$/.test(item)) { x.notes++; x.days.add(day); x.feed.push({t: rec.t, day, text: v.trim(), note: true}); continue; }
      if (v === true) { x.ticks++; x.days.add(day); tg(itemTag[`${step}|${item}`]); }
    }
  }
  for (const [, v, rec] of entries(P2.words, 'w|')) if (rec.by && v.date >= fromDay && v.date <= toDay) { const x = me(rec.by); x.words++; x.feed.push({t: rec.t, day: v.date, text: `New word: ${v.text}`}); }
  const msName = {}; for (const g of C().checklists || []) for (const i of g.items || []) msName[i.id] = i.text;
  for (const [k, v, rec] of entries(P.track, 'cl|')) { const day = ymd(new Date(rec.t)); if (v && rec.by && day >= fromDay && day <= toDay) { const x = me(rec.by); x.ms++; x.feed.push({t: rec.t, day, text: `Milestone: ${msName[k.slice(3)] || ''}`}); } }
  for (const [, v, rec] of entries(P2.shelf, 'sh|')) { const day = ymd(new Date(rec.t)); if (rec.by && day >= fromDay && day <= toDay) me(rec.by).feed.push({t: rec.t, day, text: `Added to the shelf: ${v.title || ''}`}); }
  for (const id in out) out[id].feed.sort((a, b) => b.t - a.t);
  return out;
}
function togRange() {
  const span = UI.togSpan || 'week'; const s = UI.togShift || 0; const now = new Date();
  if (span === 'month') { const d = new Date(now.getFullYear(), now.getMonth() + s, 1); const k = ym(d); return [`${k}-01`, ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)), monthLabel(k)]; }
  const [a, b] = weekRange(addDays(now, 7 * s)); return [a, b, `${dayLabel(parseDay(a))} to ${dayLabel(parseDay(b))}`];
}
function viewTogether() {
  const [a, b, label] = togRange(); const all = personActs(a, b); const people = C().people || [];
  const who = UI.togWho || people.find(p => p.id !== L.me)?.id || people[0]?.id;
  const x = all[who] || {days: new Set(), acts: 0, ticks: 0, notes: 0, media: 0, words: 0, ms: 0, tags: {}, feed: []};
  const top = Object.entries(x.tags).sort((p, q) => q[1] - p[1]).slice(0, 4);
  if (L.seenOther == null || Date.now() - L.seenOther > 5000) { L.seenOther = Date.now(); saveLocal(); }
  const both = people.map(p => { const y = all[p.id]; return `<div><b>${y ? y.days.size : 0}</b><span>${esc(p.name)}: days</span></div>`; }).join('');
  return `${miniSeg('togWho', who, people.map(p => [p.id, `With ${p.name}`]))}
    <div class="daybar"><button class="icon-btn" type="button" data-act="togShift" data-n="-1" aria-label="Earlier">${svg('left')}</button><div class="daypick">${esc(label)}</div><button class="icon-btn" type="button" data-act="togShift" data-n="1" aria-label="Later" ${(UI.togShift || 0) >= 0 ? 'disabled' : ''}>${svg('right')}</button></div>
    ${miniSeg('togSpan', UI.togSpan || 'week', [['week', 'Week'], ['month', 'Month']])}
    <section class="card"><span class="eyebrow">With ${esc(personName(who))}</span>
      <div class="stat"><div><b>${x.days.size}</b><span>days</span></div><div><b>${x.acts}</b><span>activities</span></div><div><b>${x.media}</b><span>photos, voice</span></div></div>
      <div class="stat"><div><b>${x.ticks}</b><span>ticks</span></div><div><b>${x.words}</b><span>new words</span></div><div><b>${x.ms}</b><span>milestones</span></div></div>
      ${top.length ? `<p class="small"><b>Most time on:</b> ${top.map(([tg]) => chip(tg)).join(' ')}</p>` : ''}
      ${people.length > 1 ? `<div class="stat sm">${both}</div>` : ''}</section>
    <section class="card"><span class="eyebrow">Latest with ${esc(personName(who))}</span>
      ${x.feed.length ? `<ul class="list feed">${x.feed.slice(0, 25).map(f => `<li>${f.kind === 'photo' ? `<img class="thumb" alt="Photo" data-src="${esc(f.path)}" data-mime="image/jpeg">` : ''}<span class="li-body"><span class="s">${esc(dayLabel(parseDay(f.day)))}${f.tag ? ` ${chip(f.tag)}` : ''}</span><span class="t">${f.note ? '“' : ''}${esc(f.text.slice(0, 220))}${f.note ? '”' : ''}</span></span>${f.kind ? `<button class="icon-btn" type="button" data-act="openDay" data-day="${esc(f.day)}" aria-label="Open day">${svg('right')}</button>` : ''}</li>`).join('')}</ul>` : `<p class="muted small">Nothing from ${esc(personName(who))} in this ${UI.togSpan === 'month' ? 'month' : 'week'} yet. It shows here after their phone syncs.</p>`}</section>`;
}
function newFromOthers() {
  const since = L.seenOther ?? L.since ?? Date.now(); if (!L.me) return {n: 0};
  const by = {}; const what = {};
  const bump = (rec, w) => { if (rec.by && rec.by !== L.me && rec.by !== 'me' && rec.t > since && rec.v != null) { by[rec.by] = (by[rec.by] || 0) + 1; if (w) (what[rec.by] || (what[rec.by] = new Set())).add(w); } };
  for (const path in FILES) { if (!path.startsWith('data/log/')) continue; for (const k in FILES[path].records) { const r = FILES[path].records[k]; const [, step, item] = k.split('|'); if (step === 'media') bump(r, r.v?.kind === 'photo' ? 'photos' : 'voice notes'); else if (item === 'pick' || (/^\d+$/.test(item || '') && typeof r.v === 'string')) bump(r, item === 'pick' ? 'activities' : 'notes'); } }
  for (const k in FILES[P2.words]?.records || {}) bump(FILES[P2.words].records[k], 'words');
  const who = Object.keys(by).sort((p, q) => by[q] - by[p])[0]; if (!who) return {n: 0};
  return {who, n: by[who], what: [...(what[who] || [])].slice(0, 3).join(', ')};
}

/* ---------------- Ask for a change ---------------- */
function openAskSheet() {
  const R = C().requests || {}; const list = entries(P2.requests, 'rq|').sort((a, b) => b[1].at - a[1].at);
  for (const [k, v] of list) if (v.reply && !v.seen && (!v.from || v.from === L.me)) put(P2.requests, k, {...v, seen: true});
  const kinds = R.kinds || [['change', 'Change something'], ['add', 'Add something'], ['problem', 'Something is wrong'], ['question', 'A question']];
  const st = v => v.status === 'done' ? 'Done' : v.status === 'working' ? 'Being worked on' : v.status === 'no' ? 'Not possible' : 'Waiting';
  openSheet(R.title || 'Ask for a change', `<form class="card" data-form="ask"><p class="small">${esc(R.sub || 'Write what you want in your own words. Your request is saved with your data and picked up from there.')}</p>
    <label class="field">What kind<select name="kind">${kinds.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join('')}</select></label>
    <label class="field">Your request<textarea name="text" rows="5" required placeholder="${esc(R.placeholder || 'For example: make the morning steps shorter')}"></textarea></label>
    <button class="btn primary block" type="submit">Send request</button></form>
    ${list.length ? `<section class="card"><span class="eyebrow">Your requests</span><ul class="list">${list.map(([k, v, rec]) => `<li><span class="li-body"><span class="s">${esc(dayLabel(new Date(v.at)))} · ${esc(personName(rec.by))} · <b class="rqst ${esc(v.status || 'new')}">${st(v)}</b></span><span class="t">${esc(v.text)}</span>${v.reply ? `<span class="reply">${esc(v.reply)}</span>` : ''}</span>${v.status === 'new' || !v.status ? `<button class="icon-btn" type="button" data-act="askDel" data-key="${esc(k)}" aria-label="Delete">${svg('trash')}</button>` : ''}</li>`).join('')}</ul></section>` : ''}`, 'ask');
}
function askButton() { const R = C().requests; if (!R) return ''; const open = entries(P2.requests, 'rq|').filter(([, v]) => v.status !== 'done' && v.status !== 'no').length;
  return `<button class="askbtn" type="button" data-act="askOpen">${svg('edit')}<span class="grow"><b>${esc(R.title || 'Ask for a change')}</b><small>${open ? `${open} waiting` : esc(R.hint || 'Tell us what to change in the app')}</small></span>${svg('right')}</button>`; }

/* ---------------- food menu ---------------- */
const menuText = (wd, mid) => shared(`menu.${wd}.${mid}`) ?? C().menu?.days?.[wd]?.[mid] ?? '';
const MENU_ORDER = [1, 2, 3, 4, 5, 6, 0];
function renderMenu(s) {
  const M = C().menu; if (!M) return ''; const wd = UI.day.getDay();
  return `<ul class="list">${M.meals.map(m => checkRow(lk(s.id, m.id), P.log(UI.day), menuText(wd, m.id) || '–', m.name)).join('')}</ul>
    ${M.fallback ? `<div class="card flat"><b>${esc(M.fallbackLabel || 'Tired day?')}</b><p>${esc(M.fallback)}</p></div>` : ''}
    ${(M.grab || []).length ? `<div><p class="blk-title">${esc(M.grabLabel || 'Grab list')}</p><ul class="bullets">${M.grab.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}
    <button class="btn sm" type="button" data-act="menuEdit" data-wd="${wd}">${svg('edit')} Change ${esc(WD[wd])}'s menu</button>`;
}
function menuTable(q = '') {
  const M = C().menu; if (!M) return '';
  const rows = MENU_ORDER.map(wd => { const txt = M.meals.map(m => `${m.name}: ${menuText(wd, m.id)}`).join(' · '); return (!q || `${WD[wd]} ${txt}`.toLowerCase().includes(q)) ? `<div><b>${esc(WD[wd].slice(0, 3))}</b><span class="rtxt">${M.meals.map(m => `<span class="ml"><i>${esc(m.name)}</i> ${esc(menuText(wd, m.id))}</span>`).join('')}</span></div>` : ''; }).join('');
  return rows ? `<div class="rows menu">${rows}</div><button class="btn sm" type="button" data-act="menuEdit" data-wd="${new Date().getDay()}">${svg('edit')} Change the menu</button>` : '';
}
function openMenuSheet(wd) {
  const M = C().menu; if (!M) return;
  openSheet(M.editTitle || 'Change the menu', `${miniSeg('menuDay', wd, MENU_ORDER.map(x => [x, WD[x].slice(0, 3)]))}
    <form class="card" data-form="menu" data-wd="${wd}"><p class="small muted">${esc(WD[wd])}. Change any meal. Leave it as it is to keep the plan. Both phones get the change.</p>
    ${M.meals.map(m => `<label class="field">${esc(m.name)}<textarea name="${esc(m.id)}" rows="2">${esc(menuText(wd, m.id))}</textarea></label>`).join('')}
    <button class="btn primary block" type="submit">Save ${esc(WD[wd])}</button><button class="btn block" type="button" data-act="menuReset" data-wd="${wd}">Back to the original plan</button></form>`, 'menu');
}
