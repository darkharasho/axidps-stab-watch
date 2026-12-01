// Stab watch: who in your squad has stability and aegis now (pure, tested with node).
// Loaded in a page it sets `stabWatch`; under node it is the module's export.
(function (root) {
  "use strict";

  const STAB = 1122, AEGIS = 743;
  const ENDLESS_MS = 60000;
  const WARN_GAP_MS = 10000;
  // The host stops sending the squad to a closed window: older than this, it may be stale.
  const SQUAD_STALE_MS = 3000;

  // `local` arguments are the page's own clock (Date.now()); combat times are core's (`t`).
  function create(opts) {
    let all = !!(opts && opts.all);
    const byAccount = new Map();   // account -> {stab, aegis} expiry in core ms
    const accountOf = new Map();   // agent id -> account (squad members only)
    let squad = null, squadAt = null;
    let lastT = 0, localAt = 0;
    let covered = false, lastWarn = -Infinity;

    const coreNow = local => lastT + Math.max(0, local - localAt);
    const rec = account => {
      let r = byAccount.get(account);
      if (!r) { r = {stab: 0, aegis: 0}; byAccount.set(account, r); }
      return r;
    };

    function groupsOf(local) {
      const members = squad && Array.isArray(squad.members) ? squad.members : [];
      const me = members.find(m => m.me);
      const now = coreNow(local);
      const left = (acc, k) => { const r = byAccount.get(acc); return r ? Math.max(0, r[k] - now) : 0; };
      const out = new Map();
      for (const m of members) {
        if (!all && me && m.group !== me.group) continue;
        let g = out.get(m.group);
        if (!g) { g = {group: m.group, members: [], stab: 0, aegis: 0, size: 0, mine: !!me && m.group === me.group}; out.set(m.group, g); }
        const row = {account: m.account, name: m.name, prof: m.prof, spec: m.spec, me: !!m.me, here: m.here !== false,
          dead: m.state === "dead", stab: left(m.account, "stab"), aegis: left(m.account, "aegis")};
        g.members.push(row);
        if (row.here) {
          g.size++;
          if (row.stab > 0) g.stab++;
          if (row.aegis > 0) g.aegis++;
        }
      }
      return [...out.values()].sort((a, b) => a.group - b.group);
    }

    return {
      // `local`: when it came (the page's clock); without it the squad never goes stale.
      squad(feed, local) {
        squad = feed && typeof feed === "object" ? feed : null;
        squadAt = typeof local === "number" ? local : null;
      },
      setAll(on) { all = !!on; },
      push(batch, local) {
        if (!batch || typeof batch !== "object") return;
        // Agent ids are reused: an id that is now someone else is no longer that squad mate.
        for (const [id, a] of Object.entries(batch.agents || {})) {
          if (a && a.kind === "squad" && a.account) accountOf.set(Number(id), a.account);
          else accountOf.delete(Number(id));
        }
        for (const e of Array.isArray(batch.events) ? batch.events : []) {
          if (typeof e.t === "number") {
            // Core restarted (its clock went back): the old expiries mean nothing now.
            if (e.t < lastT - 60000) { byAccount.clear(); covered = false; lastT = e.t; }
            if (e.t > lastT) lastT = e.t;
          }
          const who = e.type === "state" ? e.src : e.dst;
          const acc = accountOf.get(who);
          if (!acc) continue;
          if (e.type === "buff" && (e.skill === STAB || e.skill === AEGIS)) {
            const k = e.skill === STAB ? "stab" : "aegis", r = rec(acc);
            const until = e.t + (e.duration == null ? ENDLESS_MS : e.duration);
            if (until > r[k]) r[k] = until;
          } else if (e.type === "buff_end" && (e.skill === STAB || e.skill === AEGIS)) {
            rec(acc)[e.skill === STAB ? "stab" : "aegis"] = 0;
          } else if (e.type === "state" && e.state === "dead") {
            const r = rec(acc);
            r.stab = r.aegis = 0;
          }
        }
        localAt = typeof local === "number" ? local : Date.now();
      },
      view(local) { return {groups: groupsOf(local)}; },
      // A warning to show now, or null: your group (2+ near you) went from some stability to none,
      // in combat, at most once every 10 s. Never from a squad that stopped coming (window closed):
      // its group and boons may be old.
      warn(local, inCombat) {
        if (squadAt !== null && local - squadAt > SQUAD_STALE_MS) { covered = false; return null; }
        const wasAll = all;
        all = false;
        const g = groupsOf(local).find(x => x.mine);
        all = wasAll;
        if (!g || g.size < 2) { covered = false; return null; }
        if (g.stab > 0) { covered = true; return null; }
        const fire = covered && inCombat && local - lastWarn >= WARN_GAP_MS;
        covered = false;
        if (!fire) return null;
        lastWarn = local;
        return `Group ${g.group} has no stability`;
      },
    };
  }

  const api = {create, STAB, AEGIS};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.stabWatch = api;
})(typeof window !== "undefined" ? window : globalThis);
