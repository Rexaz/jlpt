// JLPT N2 Hub: แดชบอร์ดแบบไฟล์นิ่ง อ่านไฟล์ .md ในโฟลเดอร์เดียวกันและเก็บความคืบหน้าส่วนตัวใน localStorage
"use strict";

const STORE = "jlpt-hub-v1";
const EMAIL_KEY = "jlpt-hub-email"; // จำอีเมลล็อกอินไว้ในเบราว์เซอร์นี้เท่านั้น ไม่ใส่ในโค้ดสาธารณะ
const DEFAULT_EXAM = "2026-12-06"; // คาดการณ์ ให้ยืนยันจากบัตรเข้าสอบ
const DOCS = [
  ["README.md", "หน้าเริ่มต้น"], ["NEXT.md", "งานที่ต้องทำ"], ["N2-DOJO.md", "สถานะ N2 Dojo"], ["CHANGELOG.md", "Changelog"],
  ["SUPABASE-SETUP.md", "ตั้งค่าซิงก์"], ["IMPROVEMENT-PLAN.md", "แผนปรับปรุง"], ["GRAMMAR-INDEX.md", "สารบัญไวยากรณ์"], ["GRAMMAR-VS-APP.md", "เทียบหนังสือกับแอป"], ["BOOKS.md", "รายการหนังสือ"],
];
const $ = (selector, root = document) => root.querySelector(selector);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const child of children.flat()) if (child != null) node.append(child.nodeType ? child : document.createTextNode(child));
  return node;
};

let cloud = null; // ตั้งค่าใน startCloud (ด้านล่าง)
// ---------- สถานะส่วนตัว ----------
const defaults = () => ({ examDate: DEFAULT_EXAM, ticks: {}, books: {}, log: {}, stamps: {} });
function load() {
  try { return { ...defaults(), ...JSON.parse(localStorage.getItem(STORE) || "{}") }; }
  catch { return defaults(); }
}
let state = load();
let snapshot = HubSync.snapshot(state);
function persist() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* เบราว์เซอร์ปิดการเก็บข้อมูล */ } }
function save() {
  snapshot = HubSync.stampChanges(state, snapshot, Date.now()); // ประทับเวลารายการที่แก้ ไว้ใช้รวมข้อมูลหลายเครื่อง
  persist();
  cloud?.schedulePush();
}
// ข้อมูลที่รวมมาจากเซิร์ฟเวอร์: แทนที่ state โดยไม่นับเป็นการแก้ไขใหม่
function adopt(next) {
  state = { ...defaults(), ...next };
  snapshot = HubSync.snapshot(state);
  persist();
  render();
}

// ---------- โหลดและแปลงไฟล์ md ----------
const texts = new Map();
async function getDoc(name) {
  if (texts.has(name)) return texts.get(name);
  const promise = fetch(`../${name}`, { cache: "no-cache" }).then((r) => (r.ok ? r.text() : "")).catch(() => "");
  texts.set(name, promise);
  return promise;
}
const plain = (md) => md.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "").trim();

function parseTasks(md) {
  return md.split("\n").flatMap((line) => {
    const m = /^- \[( |x)\] (.+)$/.exec(line);
    return m ? [{ key: plain(m[2]).slice(0, 120), md: m[2], done: m[1] === "x" }] : [];
  });
}
function parseBooks(md) {
  const groups = [];
  for (const line of md.split("\n")) {
    const heading = /^## (.+)$/.exec(line);
    if (heading) { groups.push({ title: heading[1], items: [] }); continue; }
    const item = /^- \[([^\]]+(?:\\\[[^\]]*\\\])?[^\]]*)\]\(/.exec(line);
    if (item && groups.length) groups[groups.length - 1].items.push(item[1].replace(/\\([\[\]])/g, "$1"));
  }
  return groups.filter((group) => group.items.length);
}
const taskDone = (task) => (task.key in state.ticks ? state.ticks[task.key] : task.done);

// ---------- ช่วยเหลือ ----------
const today = () => new Date().toLocaleDateString("sv-SE");
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00`) - Date.parse(`${from}T00:00:00`)) / 86_400_000);
function inline(md) { return window.marked ? marked.parseInline(md) : md; }
function mdNode(md, tag = "span") { const node = el(tag); node.innerHTML = inline(md); node.querySelectorAll("a").forEach(fixLink); return node; }
function fixLink(a) {
  const href = a.getAttribute("href") || "";
  const doc = DOCS.find(([name]) => href === name || href.startsWith(`${name}#`));
  if (doc) { a.href = `#docs/${doc[0]}`; return; }
  if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; return; }
  const span = el("span", { className: "nolink", title: "ไฟล์อยู่ในเครื่อง ไม่ได้อัปโหลดขึ้น GitHub" }, ...a.childNodes);
  a.replaceWith(span);
}

// ---------- หน้าต่าง ๆ ----------
const views = {
  async home() {
    const [readme, next] = await Promise.all([getDoc("README.md"), getDoc("NEXT.md")]);
    const tasks = parseTasks(next);
    const done = tasks.filter(taskDone).length;
    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const left = daysBetween(today(), state.examDate);
    const published = readme.split("\n").find((line) => line.startsWith("เผยแพร่ล่าสุด")) || "";
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return state.log[d.toLocaleDateString("sv-SE")]?.min || 0;
    });
    const weekTotal = week.reduce((a, b) => a + b, 0);
    const max = Math.max(30, ...week);
    const date = el("input", { type: "date", value: state.examDate, onchange: (e) => { state.examDate = e.target.value || DEFAULT_EXAM; save(); render(); } });
    return el("div", { className: "grid" },
      el("section", { className: "card" }, el("h2", {}, "นับถอยหลังวันสอบ"),
        el("div", { className: "big" }, left >= 0 ? `${left} วัน` : "สอบแล้ว"),
        el("p", { className: "muted small" }, left >= 0 ? "ก่อนวันสอบ" : `ผ่านมา ${-left} วัน`),
        el("label", { className: "row small muted" }, "วันสอบ ", date),
        el("p", { className: "muted small" }, "ค่าเริ่มต้น 6 ธ.ค. 2026 เป็นวันที่คาดไว้ ให้ยืนยันกับบัตรเข้าสอบ")),
      el("section", { className: "card" }, el("h2", {}, "ความคืบหน้างาน"),
        el("div", { className: "big" }, `${pct}%`),
        el("div", { className: "bar" }, el("i", { style: `width:${pct}%` })),
        el("p", { className: "muted small" }, `เสร็จ ${done} จาก ${tasks.length} รายการ`),
        el("a", { href: "#tasks" }, "ดูงานทั้งหมด")),
      el("section", { className: "card" }, el("h2", {}, "เรียน 7 วันล่าสุด"),
        el("div", { className: "big" }, `${weekTotal} นาที`),
        el("div", { className: "spark", "aria-hidden": "true" }, week.map((m) => el("i", { style: `height:${Math.round((m / max) * 100)}%`, title: `${m} นาที` }))),
        el("p", {}, el("a", { href: "#log" }, "บันทึกการเรียนวันนี้"))),
      el("section", { className: "card" }, el("h2", {}, "แอปเรียน"),
        el("p", {}, el("a", { href: "https://n2-dojo-th.mr-rexaz.chatgpt.site/", target: "_blank", rel: "noopener" }, "N2 Dojo ↗")),
        published ? el("p", { className: "muted small" }, mdNode(published)) : null),
    );
  },

  async tasks() {
    const md = await getDoc("NEXT.md");
    const tasks = parseTasks(md);
    let filter = "open";
    const box = el("div");
    const chips = el("div", { className: "chips" });
    const draw = () => {
      chips.replaceChildren(...[["open", "ค้างอยู่"], ["done", "เสร็จแล้ว"], ["all", "ทั้งหมด"]].map(([key, label]) =>
        el("button", { type: "button", "aria-pressed": String(filter === key), onclick: () => { filter = key; draw(); } }, label)));
      const rows = tasks.filter((task) => filter === "all" || (filter === "done") === taskDone(task));
      box.replaceChildren(rows.length ? el("ul", { className: "list" }, rows.map((task) => {
        const local = task.key in state.ticks && state.ticks[task.key] !== task.done;
        const done = taskDone(task);
        const li = el("li", { className: `task${done ? " done" : ""}${local ? " local" : ""}` },
          el("input", { type: "checkbox", checked: done, "aria-label": "เสร็จแล้ว", onchange: (e) => {
            if (e.target.checked === task.done) delete state.ticks[task.key]; else state.ticks[task.key] = e.target.checked;
            save(); draw();
          } }),
          el("div", {}, mdNode(task.md)));
        return li;
      })) : el("p", { className: "muted" }, "ไม่มีรายการ"));
    };
    draw();
    return el("div", {},
      el("p", { className: "muted small" }, "รายการมาจาก NEXT.md ในโฟลเดอร์ การติ๊กที่นี่เก็บในเบราว์เซอร์นี้เท่านั้น ถ้าจะให้ตรงกันทุกที่ให้แก้ NEXT.md แล้ว push"),
      chips, box,
      el("p", {}, el("button", { type: "button", onclick: () => { state.ticks = {}; save(); draw(); } }, "ล้างการติ๊กในเครื่อง")));
  },

  async books() {
    const groups = parseBooks(await getDoc("BOOKS.md"));
    const statuses = [["todo", "ยังไม่เริ่ม"], ["doing", "กำลังอ่าน"], ["done", "อ่านจบ"]];
    const root = el("div", {}, el("p", { className: "muted small" }, "PDF อยู่ในเครื่อง ไม่ได้อัปโหลดขึ้น GitHub (ไฟล์ใหญ่และมีลิขสิทธิ์) หน้านี้ใช้ติดตามความคืบหน้าอย่างเดียว"));
    for (const group of groups) {
      const list = group.items.length > 12 ? group.items : group.items;
      root.append(el("h2", { className: "section group" }, `${group.title} · ${list.length} ไฟล์`),
        el("div", { className: "grid" }, list.map((name) => {
          const book = state.books[name] ?? { status: "todo", progress: 0, note: "" };
          const commit = () => { state.books[name] = book; save(); }; // เก็บเมื่อแก้จริงเท่านั้น ไม่งั้นค่าเริ่มต้นจะถูกประทับเวลาแล้วไปทับของจริงบนเครื่องอื่น
          const bar = el("i", { style: `width:${book.progress}%` });
          const pill = el("span", { className: `pill${book.status === "done" ? " ok" : ""}` }, statuses.find(([k]) => k === book.status)[1]);
          const range = el("input", { type: "range", min: 0, max: 100, step: 5, value: book.progress, "aria-label": `ความคืบหน้า ${name}`, oninput: (e) => {
            book.progress = +e.target.value; if (book.progress === 100) book.status = "done"; else if (book.progress > 0 && book.status === "todo") book.status = "doing";
            bar.style.width = `${book.progress}%`; pct.textContent = `${book.progress}%`; select.value = book.status;
            pill.textContent = statuses.find(([k]) => k === book.status)[1]; pill.classList.toggle("ok", book.status === "done"); commit();
          } });
          const pct = el("span", { className: "small muted" }, `${book.progress}%`);
          const select = el("select", { "aria-label": "สถานะ", onchange: (e) => { book.status = e.target.value; if (book.status === "done") { book.progress = 100; range.value = 100; bar.style.width = "100%"; pct.textContent = "100%"; } pill.textContent = statuses.find(([k]) => k === book.status)[1]; pill.classList.toggle("ok", book.status === "done"); commit(); } },
            statuses.map(([value, label]) => el("option", { value, selected: value === book.status }, label)));
          const note = el("textarea", { placeholder: "โน้ต เช่น อ่านถึงหน้าไหน", value: book.note, "aria-label": `โน้ต ${name}`, oninput: (e) => { book.note = e.target.value; commit(); } });
          return el("section", { className: "card book" }, el("div", { className: "name" }, name),
            el("div", { className: "row between" }, pill, pct), el("div", { className: "bar" }, bar), range,
            el("div", { className: "row" }, select), note);
        })));
    }
    return root;
  },

  async log() {
    const day = today();
    const entry = state.log[day] ?? { min: 0, note: "" };
    const min = el("input", { type: "number", min: 0, max: 1440, step: 5, value: entry.min, "aria-label": "นาทีที่เรียนวันนี้" });
    const note = el("textarea", { placeholder: "วันนี้เรียนอะไร", value: entry.note });
    const history = el("div");
    const drawHistory = () => {
      const days = Object.entries(state.log).filter(([, v]) => v.min || v.note).sort(([a], [b]) => b.localeCompare(a)).slice(0, 30);
      history.replaceChildren(days.length ? days.map(([d, v]) => el("div", { className: "log-day" }, el("strong", {}, d), el("span", { className: "pill" }, `${v.min} นาที`), el("span", { className: "muted small" }, v.note))) : el("p", { className: "muted" }, "ยังไม่มีบันทึก"));
    };
    const streak = () => { let s = 0; for (let i = 0; ; i++) { const d = new Date(); d.setDate(d.getDate() - i); const v = state.log[d.toLocaleDateString("sv-SE")]; if (v?.min > 0) s++; else if (i > 0) break; else if (i === 0) continue; } return s; };
    const streakNode = el("p", { className: "muted" }, `เรียนต่อเนื่อง ${streak()} วัน`);
    const saveBtn = el("button", { type: "button", className: "primary", onclick: () => {
      entry.min = Math.max(0, Math.min(1440, +min.value || 0)); entry.note = note.value.trim(); state.log[day] = entry; save(); drawHistory(); streakNode.textContent = `เรียนต่อเนื่อง ${streak()} วัน`; saveBtn.textContent = "บันทึกแล้ว ✓"; setTimeout(() => (saveBtn.textContent = "บันทึกวันนี้"), 1500);
    } }, "บันทึกวันนี้");
    drawHistory();
    return el("div", {}, el("section", { className: "card" }, el("h2", {}, `วันนี้ ${day}`), el("div", { className: "row" }, el("label", {}, "นาทีที่เรียน ", min)), note, el("div", { className: "row between" }, saveBtn, streakNode)),
      el("h2", { className: "section group" }, "ย้อนหลัง 30 วัน"), el("section", { className: "card" }, history));
  },

  async docs(arg) {
    const name = DOCS.find(([n]) => n === arg)?.[0] || "README.md";
    const nav = el("div", { className: "doclist" }, DOCS.map(([n, label]) => el("a", { href: `#docs/${n}`, ...(n === name ? { "aria-current": "page" } : {}) }, label)));
    const results = el("div");
    const search = el("input", { type: "search", placeholder: "ค้นหาในเอกสารทั้งหมด เช่น ～ものの", "aria-label": "ค้นหาในเอกสาร", oninput: async (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (q.length < 2) { results.replaceChildren(); return; }
      const hits = [];
      for (const [n, label] of DOCS) {
        (await getDoc(n)).split("\n").forEach((line) => { if (line.toLowerCase().includes(q)) hits.push([n, label, line]); });
      }
      const mark = (line) => { const frag = document.createDocumentFragment(); const i = line.toLowerCase().indexOf(q); frag.append(line.slice(Math.max(0, i - 40), i), el("mark", {}, line.slice(i, i + q.length)), line.slice(i + q.length, i + q.length + 80)); return frag; };
      results.replaceChildren(el("div", { className: "card" }, el("p", { className: "muted small" }, `พบ ${hits.length} บรรทัด${hits.length > 60 ? " (แสดง 60 แรก)" : ""}`),
        hits.slice(0, 60).map(([n, label, line]) => el("div", { className: "hit" }, el("a", { href: `#docs/${n}` }, label), " · ", mark(line)))));
    } });
    const body = el("article", { className: "md" });
    const md = await getDoc(name);
    if (!md) body.textContent = "โหลดไฟล์ไม่ได้";
    else {
      body.innerHTML = window.marked ? marked.parse(md) : `<pre>${md.replace(/[&<]/g, (c) => ({ "&": "&amp;", "<": "&lt;" })[c])}</pre>`;
      body.querySelectorAll("a").forEach(fixLink);
      body.querySelectorAll("script, iframe, object, embed").forEach((n) => n.remove());
    }
    return el("div", {}, nav, el("div", { className: "row" }, search), results, el("p", {}), body);
  },
};

// ---------- ตัวสลับหน้า ----------
let token = 0;
async function render() {
  document.body.classList.toggle("gated", authState !== "in" && authState !== "guest" && authState !== "none");
  if (authState === "loading") { $("#view").replaceChildren(el("p", { className: "muted" }, "กำลังตรวจสอบการเข้าสู่ระบบ…")); return; }
  if (authState === "out") { $("#view").replaceChildren(loginPage()); return; }
  const hash = location.hash.includes("access_token=") ? "" : location.hash;
  const [route = "home", arg] = decodeURIComponent(hash.slice(1)).split("/");
  const tab = views[route] ? route : "home";
  document.querySelectorAll(".tabs a").forEach((a) => (a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  const mine = ++token;
  const node = await views[tab](arg);
  if (mine === token) { $("#view").replaceChildren(node); }
}
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });

$("#export").addEventListener("click", () => {
  const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })), download: `jlpt-hub-${today()}.json` });
  a.click(); URL.revokeObjectURL(a.href);
});
$("#import").addEventListener("change", async (e) => {
  const file = e.target.files[0]; e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (typeof data !== "object" || data === null) throw new Error("bad");
    const incoming = { ...defaults(), ...data };
    for (const id of HubSync.snapshot(incoming).keys()) incoming.stamps[id] = Math.max(incoming.stamps[id] || 0, Date.now());
    state = incoming; snapshot = HubSync.snapshot(state); persist(); cloud?.schedulePush(); render();
  } catch { alert("ไฟล์สำรองไม่ถูกต้อง"); }
});

if (window.marked) marked.setOptions({ gfm: true, breaks: false });

// ---------- เข้าสู่ระบบและซิงก์ข้ามเครื่อง (Supabase) ----------
// authState: none = ไม่ได้ตั้งค่า Supabase (ใช้ในเครื่อง) | loading | out = แสดงหน้าล็อกอิน | in | guest = ข้ามการล็อกอิน
const GUEST_KEY = "jlpt-hub-guest";
let authState = "none";
const syncBox = $("#sync");

function thaiAuthError(error) {
  const text = error?.message || String(error);
  if (/invalid login credentials/i.test(text)) return "อีเมลหรือรหัสผ่านไม่ถูกต้อง ถ้ายังไม่เคยตั้งรหัสผ่าน ให้กด \"ส่งลิงก์ทางอีเมลแทน\" แล้วตั้งรหัสผ่านหลังเข้าสู่ระบบ";
  if (/email not confirmed/i.test(text)) return "ยังไม่ได้ยืนยันอีเมล เปิดอีเมลแล้วกดลิงก์ยืนยัน";
  if (/rate limit|too many/i.test(text)) return "ส่งบ่อยเกินไป รอสักครู่แล้วลองใหม่";
  if (/failed to fetch|network/i.test(text)) return "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่";
  return text;
}

function loginPage() {
  const msg = el("p", { className: "small", role: "status" });
  const email = el("input", { type: "email", required: true, autocomplete: "username", placeholder: "อีเมล" });
  const password = el("input", { type: "password", autocomplete: "current-password", placeholder: "รหัสผ่าน" });
  try { email.value = localStorage.getItem(EMAIL_KEY) || ""; } catch { /* ไม่มีที่เก็บ */ }
  const remember = () => { try { localStorage.setItem(EMAIL_KEY, email.value.trim()); } catch { /* ไม่มีที่เก็บ */ } };
  const form = el("form", { className: "login-form", onsubmit: async (event) => {
    event.preventDefault();
    msg.textContent = "กำลังเข้าสู่ระบบ…";
    try { await cloud.signInPassword(email.value.trim(), password.value); remember(); password.value = ""; msg.textContent = ""; }
    catch (error) { msg.textContent = thaiAuthError(error); }
  } },
    el("label", {}, "อีเมล", email), el("label", {}, "รหัสผ่าน", password),
    el("button", { type: "submit", className: "primary" }, "เข้าสู่ระบบ"), msg,
    el("div", { className: "row" },
      el("button", { type: "button", onclick: async () => {
        if (!email.value.trim() || !email.checkValidity()) { msg.textContent = "กรอกอีเมลก่อน"; return; }
        msg.textContent = "กำลังส่งลิงก์…";
        try { await cloud.signIn(email.value.trim(), location.origin + location.pathname); remember(); msg.textContent = "ส่งลิงก์แล้ว เปิดอีเมลแล้วกดลิงก์ ถ้าไม่เห็นดูในจดหมายขยะ"; }
        catch (error) { msg.textContent = thaiAuthError(error); }
      } }, "ส่งลิงก์ทางอีเมลแทน"),
      el("button", { type: "button", onclick: () => { try { localStorage.setItem(GUEST_KEY, "1"); } catch { /* ไม่มีที่เก็บ */ } authState = "guest"; renderSync({ kind: "signedout" }); render(); } }, "ใช้โดยไม่ซิงก์")));
  return el("section", { className: "card login-page" },
    el("div", { className: "brand" }, el("span", { className: "logo", lang: "ja" }, "学"), el("div", {}, el("strong", {}, "JLPT N2 Hub"), el("small", {}, "เข้าสู่ระบบเพื่อซิงก์ข้ามเครื่อง"))),
    form,
    el("p", { className: "muted small" }, "ยังไม่มีรหัสผ่าน? ใช้ \"ส่งลิงก์ทางอีเมลแทน\" ครั้งแรก แล้วกด \"ตั้งรหัสผ่าน\" ท้ายหน้า"));
}

function renderSync(status) {
  if (!syncBox) return;
  const time = (d) => d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  if (status.kind === "signedout") {
    syncBox.replaceChildren(el("button", { type: "button", onclick: () => { try { localStorage.removeItem(GUEST_KEY); } catch { /* ไม่มีที่เก็บ */ } authState = "out"; render(); window.scrollTo(0, 0); } }, "เข้าสู่ระบบ"));
    return;
  }
  const text = status.kind === "syncing" ? "กำลังซิงก์…" : status.kind === "ok" ? `ซิงก์แล้ว ${time(status.at)}` : `ซิงก์ไม่สำเร็จ: ${thaiAuthError({ message: status.message })}`;
  syncBox.replaceChildren(el("span", { role: "status" }, `${text} · ${status.email || ""} `),
    el("button", { type: "button", onclick: () => cloud.syncNow() }, "ซิงก์ตอนนี้"), " ",
    el("button", { type: "button", onclick: () => { $("#pwMsg").textContent = ""; $("#pwDialog").showModal(); } }, "ตั้งรหัสผ่าน"), " ",
    el("button", { type: "button", onclick: () => cloud.signOut() }, "ออกจากระบบ"));
}

function startCloud() {
  const cfg = window.HUB_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase) return;
  let guest = false;
  try { guest = localStorage.getItem(GUEST_KEY) === "1"; } catch { /* ไม่มีที่เก็บ */ }
  const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  cloud = HubCloud.createCloud({ client, handlers: { getState: () => state, setState: adopt, onStatus: renderSync } });
  authState = "loading";
  const applySession = (session) => {
    const before = authState;
    authState = session ? "in" : (guest || authState === "guest" ? "guest" : "out");
    cloud.setSession(session);
    if (authState !== before || !session) { if (!session) renderSync({ kind: "signedout" }); render(); }
  };
  client.auth.getSession().then(({ data }) => applySession(data.session));
  client.auth.onAuthStateChange((_event, session) => applySession(session));
  let last = 0;
  const refresh = () => { if (document.visibilityState === "visible" && Date.now() - last > 15_000) { last = Date.now(); cloud.syncNow(); } };
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);
  $("#pwForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const msg = $("#pwMsg");
    if ($("#pw1").value !== $("#pw2").value) { msg.textContent = "รหัสผ่านสองช่องไม่ตรงกัน"; return; }
    msg.textContent = "กำลังบันทึก…";
    try { await cloud.updatePassword($("#pw1").value); $("#pw1").value = $("#pw2").value = ""; msg.textContent = "ตั้งรหัสผ่านแล้ว"; setTimeout(() => $("#pwDialog").close(), 1200); }
    catch (error) { msg.textContent = thaiAuthError(error); }
  });
  $("#pwClose").addEventListener("click", () => $("#pwDialog").close());
}
startCloud();
render();
