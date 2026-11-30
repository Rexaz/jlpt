// ซิงก์ข้ามเครื่องผ่าน Supabase (ล็อกอินด้วยลิงก์ทางอีเมล เก็บทั้งก้อนเป็นหนึ่งแถวต่อผู้ใช้ใน hub_state)
// ใช้ rev กันเขียนทับกัน: อัปเดตเฉพาะเมื่อ rev ตรงกับที่อ่านมา ถ้าไม่ตรงให้อ่านและรวมใหม่
(function (root) {
  "use strict";
  const core = typeof module !== "undefined" && module.exports ? require("./sync-core.js") : root.HubSync;

  function createCloud({ client, handlers, schedule = (fn, ms) => setTimeout(fn, ms), clear = (id) => clearTimeout(id) }) {
    let session = null;
    let busy = false;
    let again = false;
    let timer = null;
    let status = { kind: "signedout" };

    const setStatus = (next) => { status = next; handlers.onStatus(next); };

    async function syncNow() {
      if (!session) return;
      if (busy) { again = true; return; }
      busy = true;
      setStatus({ kind: "syncing", email: session.user.email });
      try {
        const uid = session.user.id;
        for (let attempt = 0; ; attempt++) {
          const { data: row, error } = await client.from("hub_state").select("rev,data").eq("user_id", uid).maybeSingle();
          if (error) throw error;
          const local = handlers.getState();
          const merged = row ? core.merge(local, row.data) : local;
          if (core.fingerprint(merged) !== core.fingerprint(local)) handlers.setState(merged);
          if (row && core.fingerprint(merged) === core.fingerprint(row.data)) break;
          let saved;
          if (row) {
            const res = await client.from("hub_state")
              .update({ data: merged, rev: row.rev + 1, updated_at: new Date().toISOString() })
              .eq("user_id", uid).eq("rev", row.rev).select("rev");
            if (res.error) throw res.error;
            saved = res.data.length > 0;
          } else {
            const res = await client.from("hub_state")
              .upsert({ user_id: uid, rev: 1, data: merged }, { onConflict: "user_id", ignoreDuplicates: true }).select("rev");
            if (res.error) throw res.error;
            saved = res.data.length > 0;
          }
          if (saved) break;
          if (attempt >= 3) throw new Error("conflict");
        }
        setStatus({ kind: "ok", at: new Date(), email: session.user.email });
      } catch (error) {
        setStatus({ kind: "error", message: error?.message || String(error), email: session?.user?.email });
      } finally {
        busy = false;
        if (again) { again = false; schedulePush(300); }
      }
    }

    function schedulePush(ms = 1500) {
      if (!session) return;
      clear(timer);
      timer = schedule(syncNow, ms);
    }

    function setSession(next) {
      const had = session;
      session = next;
      if (next && !had) syncNow();
      if (!next) setStatus({ kind: "signedout" });
    }

    async function signIn(email, redirectTo) {
      const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
      if (error) throw error;
    }
    async function signInPassword(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
    }
    async function updatePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
    }
    async function signOut() { await client.auth.signOut(); }

    return { syncNow, schedulePush, setSession, signIn, signInPassword, updatePassword, signOut, get status() { return status; } };
  }

  const api = { createCloud };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.HubCloud = api;
})(typeof window !== "undefined" ? window : globalThis);
