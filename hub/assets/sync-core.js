// ตรรกะรวมข้อมูลหลายเครื่อง (ไม่แตะเบราว์เซอร์หรือเครือข่าย ทดสอบด้วย node ได้)
// แต่ละรายการมีเวลาแก้ล่าสุดใน state.stamps[id] ตอนรวมจะเลือกฝั่งที่แก้หลังสุดทีละรายการ
// id: "exam" | "tick:<งาน>" | "book:<หนังสือ>" | "log:<วัน>" ค่าที่ถูกลบจะเหลือแค่เวลาไว้ให้ลบตามบนเครื่องอื่น
(function (root) {
  "use strict";

  function entries(state) {
    const map = new Map();
    if (state.examDate) map.set("exam", state.examDate);
    for (const [key, value] of Object.entries(state.ticks || {})) map.set(`tick:${key}`, value);
    for (const [key, value] of Object.entries(state.books || {})) map.set(`book:${key}`, value);
    for (const [key, value] of Object.entries(state.log || {})) map.set(`log:${key}`, value);
    return map;
  }

  /** สำเนาข้อความ JSON ของแต่ละรายการ ใช้เทียบว่ารายการไหนเปลี่ยนตั้งแต่ครั้งก่อน */
  function snapshot(state) {
    return new Map([...entries(state)].map(([id, value]) => [id, JSON.stringify(value)]));
  }

  /** ประทับเวลารายการที่เปลี่ยนหรือถูกลบ คืนสแนปช็อตใหม่ */
  function stampChanges(state, before, now) {
    const after = snapshot(state);
    state.stamps ||= {};
    for (const id of new Set([...after.keys(), ...before.keys()])) {
      if (after.get(id) !== before.get(id)) state.stamps[id] = now;
    }
    return after;
  }

  function assign(out, id, value) {
    if (id === "exam") out.examDate = value;
    else if (id.startsWith("tick:")) out.ticks[id.slice(5)] = value;
    else if (id.startsWith("book:")) out.books[id.slice(5)] = value;
    else if (id.startsWith("log:")) out.log[id.slice(4)] = value;
  }

  /** รวม local กับ remote: ทีละรายการเลือกฝั่งที่เวลาใหม่กว่า ถ้าเวลาเท่ากันให้ local ชนะ เว้นแต่ local ไม่มีรายการนั้น */
  function merge(local, remote) {
    const ls = local.stamps || {};
    const rs = remote.stamps || {};
    const le = entries(local);
    const re = entries(remote);
    const out = { examDate: undefined, ticks: {}, books: {}, log: {}, stamps: {} };
    const ids = new Set([...le.keys(), ...re.keys(), ...Object.keys(ls), ...Object.keys(rs)]);
    for (const id of ids) {
      const lt = ls[id] || 0;
      const rt = rs[id] || 0;
      const useRemote = rt > lt || (rt === lt && !le.has(id) && re.has(id));
      const source = useRemote ? re : le;
      if (Math.max(lt, rt) > 0) out.stamps[id] = Math.max(lt, rt);
      if (source.has(id)) assign(out, id, source.get(id));
    }
    out.examDate ??= local.examDate ?? remote.examDate;
    return out;
  }

  function sortKeys(value) {
    if (Array.isArray(value)) return value.map(sortKeys);
    if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((k) => [k, sortKeys(value[k])]));
    return value;
  }
  /** ข้อความเทียบสถานะสองชุดว่าเหมือนกันไหม ไม่สนลำดับ key */
  function fingerprint(state) {
    return JSON.stringify(sortKeys({ examDate: state.examDate, ticks: state.ticks || {}, books: state.books || {}, log: state.log || {}, stamps: state.stamps || {} }));
  }

  const api = { entries, snapshot, stampChanges, merge, fingerprint };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HubSync = api;
})(typeof window !== "undefined" ? window : globalThis);
