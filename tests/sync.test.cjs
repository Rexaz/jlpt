const assert = require("node:assert/strict");
const test = require("node:test");
const core = require("../hub/assets/sync-core.js");
const { createCloud } = require("../hub/assets/sync.js");

const fresh = () => ({ examDate: "2026-12-06", ticks: {}, books: {}, log: {}, stamps: {} });

test("stampChanges stamps edits and deletions only", () => {
  const state = fresh();
  let snap = core.snapshot(state);
  state.ticks.a = true;
  snap = core.stampChanges(state, snap, 100);
  assert.deepEqual(state.stamps, { "tick:a": 100 });
  state.books.b = { status: "doing", progress: 10, note: "" };
  snap = core.stampChanges(state, snap, 200);
  assert.equal(state.stamps["book:b"], 200);
  assert.equal(state.stamps["tick:a"], 100);
  delete state.ticks.a;
  core.stampChanges(state, snap, 300);
  assert.equal(state.stamps["tick:a"], 300);
});

test("merge takes the newer side per item and keeps both sides' other items", () => {
  const a = { ...fresh(), ticks: { x: true }, log: { "2026-12-01": { min: 30, note: "a" } }, stamps: { "tick:x": 10, "log:2026-12-01": 10 } };
  const b = { ...fresh(), ticks: { x: false, y: true }, log: { "2026-12-01": { min: 45, note: "b" }, "2026-12-02": { min: 20, note: "" } }, stamps: { "tick:x": 20, "tick:y": 5, "log:2026-12-01": 5, "log:2026-12-02": 6 } };
  const m = core.merge(a, b);
  assert.equal(m.ticks.x, false);
  assert.equal(m.ticks.y, true);
  assert.equal(m.log["2026-12-01"].note, "a");
  assert.equal(m.log["2026-12-02"].min, 20);
  assert.deepEqual(core.merge(a, b), core.merge(a, b));
});

test("a newer deletion removes the item on the other device; an older one does not", () => {
  const withTick = { ...fresh(), ticks: { x: true }, stamps: { "tick:x": 10 } };
  const deleted = { ...fresh(), ticks: {}, stamps: { "tick:x": 20 } };
  assert.equal("x" in core.merge(withTick, deleted).ticks, false);
  const staleDelete = { ...fresh(), ticks: {}, stamps: { "tick:x": 5 } };
  assert.equal(core.merge(withTick, staleDelete).ticks.x, true);
});

test("a new device with empty local data receives the remote data, including unstamped legacy items", () => {
  const remote = { ...fresh(), examDate: "2026-12-20", books: { B: { status: "done", progress: 100, note: "" } }, stamps: { exam: 50 } };
  const m = core.merge(fresh(), remote);
  assert.equal(m.examDate, "2026-12-20");
  assert.equal(m.books.B.progress, 100);
});

test("fingerprint ignores key order", () => {
  const a = { ...fresh(), ticks: { a: true, b: false } };
  const b = { ...fresh(), ticks: { b: false, a: true } };
  assert.equal(core.fingerprint(a), core.fingerprint(b));
});

// ---- ตัวจำลอง Supabase ----
function fakeServer() {
  const rows = new Map();
  const hooks = { beforeUpdate: null };
  class Query {
    constructor() { this.f = {}; }
    select() { return this; }
    eq(k, v) { this.f[k] = v; return this; }
    maybeSingle() { const r = rows.get(this.f.user_id); return Promise.resolve({ data: r ? { rev: r.rev, data: structuredClone(r.data) } : null, error: null }); }
    update(obj) { this.op = "update"; this.obj = obj; return this; }
    upsert(obj, opts) { this.op = "upsert"; this.obj = obj; this.opts = opts; return this; }
    then(resolve, reject) {
      try {
        if (this.op === "update") {
          hooks.beforeUpdate?.(rows);
          const r = rows.get(this.f.user_id);
          if (r && r.rev === this.f.rev) { rows.set(this.f.user_id, { rev: this.obj.rev, data: structuredClone(this.obj.data) }); return resolve({ data: [{ rev: this.obj.rev }], error: null }); }
          return resolve({ data: [], error: null });
        }
        if (rows.has(this.obj.user_id)) return resolve({ data: [], error: null });
        rows.set(this.obj.user_id, { rev: this.obj.rev, data: structuredClone(this.obj.data) });
        return resolve({ data: [{ rev: this.obj.rev }], error: null });
      } catch (e) { return reject(e); }
    }
  }
  return { rows, hooks, client: { from: () => new Query(), auth: {} } };
}

function device(server, state) {
  const ctx = { state, statuses: [] };
  ctx.cloud = createCloud({
    client: server.client,
    handlers: { getState: () => ctx.state, setState: (s) => { ctx.state = s; }, onStatus: (s) => ctx.statuses.push(s.kind) },
    schedule: (fn) => { ctx.pending = fn; return 1; }, clear: () => {},
  });
  ctx.login = async () => { ctx.cloud.setSession({ user: { id: "u1", email: "me@example.com" } }); await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)); };
  return ctx;
}

test("two devices converge through the server", async () => {
  const server = fakeServer();
  const phone = device(server, { ...fresh(), ticks: { t1: true }, stamps: { "tick:t1": 10 } });
  await phone.login();
  assert.equal(server.rows.get("u1").data.ticks.t1, true);
  const laptop = device(server, { ...fresh(), books: { B: { status: "doing", progress: 40, note: "" } }, stamps: { "book:B": 20 } });
  await laptop.login();
  assert.equal(laptop.state.ticks.t1, true);
  assert.equal(server.rows.get("u1").data.books.B.progress, 40);
  await phone.cloud.syncNow();
  assert.equal(phone.state.books.B.progress, 40);
  assert.equal(phone.statuses.at(-1), "ok");
});

test("a write that loses the race is merged and retried, not lost", async () => {
  const server = fakeServer();
  const phone = device(server, { ...fresh(), ticks: { t1: true }, stamps: { "tick:t1": 10 } });
  await phone.login();
  const laptop = device(server, { ...fresh(), ticks: { t2: true }, stamps: { "tick:t2": 30 } });
  let raced = false;
  server.hooks.beforeUpdate = (rows) => {
    if (raced) return;
    raced = true; // เครื่องอื่นเขียนแทรกก่อนอัปเดตของ laptop
    const r = rows.get("u1");
    rows.set("u1", { rev: r.rev + 1, data: { ...r.data, ticks: { ...r.data.ticks, t3: true }, stamps: { ...r.data.stamps, "tick:t3": 40 } } });
  };
  await laptop.login();
  const final = server.rows.get("u1").data;
  assert.deepEqual(Object.keys(final.ticks).sort(), ["t1", "t2", "t3"]);
  assert.equal(laptop.state.ticks.t3, true);
});

test("server errors surface as an error status without touching local data", async () => {
  const server = fakeServer();
  server.client.from = () => ({ select() { return this; }, eq() { return this; }, maybeSingle: () => Promise.resolve({ data: null, error: { message: "boom" } }) });
  const phone = device(server, { ...fresh(), ticks: { t1: true }, stamps: { "tick:t1": 10 } });
  await phone.login();
  assert.equal(phone.statuses.at(-1), "error");
  assert.equal(phone.state.ticks.t1, true);
});
