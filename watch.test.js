const test = require("node:test");
const assert = require("node:assert");
const W = require("./watch.js");

const member = (account, group, o = {}) => Object.assign({name: account.slice(1, 4), account, prof: 1, elite: 62,
  spec: "Firebrand", group, me: false, commander: false, here: true, state: "up"}, o);
const SQUAD = {members: [member(":Me.1", 2, {me: true}), member(":Ann.2", 2), member(":Bo.3", 2),
  member(":Cy.4", 3), member(":Di.5", 3, {here: false})], commander: null, fight: {active: true}};
const AG = {1: {kind: "squad", account: ":Me.1", me: true}, 2: {kind: "squad", account: ":Ann.2"},
  3: {kind: "squad", account: ":Bo.3"}, 4: {kind: "squad", account: ":Cy.4"}, 5: {kind: "squad", account: ":Di.5"},
  20: {kind: "player", team: 5, prof: 2, spec: "Spellbreaker"}};
let seq = 0;
const buff = (t, dst, skill, duration, src = 1) => ({seq: ++seq, t, type: "buff", src, dst, skill, duration});
const end = (t, dst, skill, src = 0) => ({seq: ++seq, t, type: "buff_end", src, dst, skill});
const batch = events => ({events, agents: AG, skills: {}, missed: 0});
const grp = (v, g) => v.groups.find(x => x.group === g);

test("my_group_by_default", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 5000), buff(1000, 1, 1122, 3000), buff(1000, 2, 743, 2000)]), 0);
  const v = w.view(0);
  assert.deepStrictEqual(v.groups.map(g => g.group), [2]);
  const g = grp(v, 2);
  assert.deepStrictEqual([g.stab, g.aegis, g.size], [2, 1, 3]);
  const ann = g.members.find(m => m.account === ":Ann.2");
  assert.deepStrictEqual([ann.stab, ann.aegis], [5000, 2000]);
});

test("all_groups_and_here", () => {
  const w = W.create({all: true});
  w.squad(SQUAD);
  const v = w.view(0);
  assert.deepStrictEqual(v.groups.map(g => g.group), [2, 3]);
  assert.strictEqual(grp(v, 3).members.find(m => m.account === ":Di.5").here, false);
  assert.strictEqual(grp(v, 3).size, 1, "only members near you count");
});

test("counts_down_and_expires", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 5000)]), 100000);
  // 2 s later locally with no new events: 3 s left.
  assert.strictEqual(grp(w.view(102000), 2).members.find(m => m.account === ":Ann.2").stab, 3000);
  assert.strictEqual(grp(w.view(107000), 2).stab, 0);
});

test("longest_application_wins", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 8000), buff(2000, 2, 1122, 2000)]), 0);
  assert.strictEqual(grp(w.view(0), 2).members.find(m => m.account === ":Ann.2").stab, 7000);
});

test("strip_and_death_clear", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 8000), buff(1000, 3, 743, 8000), end(1500, 2, 1122, 20),
    {seq: ++seq, t: 1600, type: "state", src: 3, dst: 0, state: "dead"}]), 0);
  const g = grp(w.view(0), 2);
  assert.deepStrictEqual([g.stab, g.aegis], [0, 0]);
});

test("endless_counts_sixty", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, null)]), 0);
  assert.strictEqual(grp(w.view(0), 2).members.find(m => m.account === ":Ann.2").stab, 60000);
});

test("warns_on_drop_to_none_in_combat", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 3000)]), 0);
  assert.strictEqual(w.warn(0, true), null, "covered");
  assert.strictEqual(w.warn(4000, true), "Group 2 has no stability");
  assert.strictEqual(w.warn(5000, true), null, "once per drop");
  w.push(batch([buff(6000, 1, 1122, 1000)]), 6000);
  assert.strictEqual(w.warn(6000, true), null);
  assert.strictEqual(w.warn(8000, true), null, "within 10 s of the last warning");
  w.push(batch([buff(16000, 1, 1122, 1000)]), 16000);
  w.warn(16000, true);
  assert.strictEqual(w.warn(18000, true), "Group 2 has no stability", "after 10 s it may warn again");
});

test("no_warning_out_of_combat_or_alone", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 1000)]), 0);
  w.warn(0, false);
  assert.strictEqual(w.warn(3000, false), null, "out of combat");
  const solo = W.create();
  solo.squad({members: [member(":Me.1", 1, {me: true})], fight: {active: true}});
  solo.push(batch([buff(1000, 1, 1122, 1000)]), 0);
  solo.warn(0, true);
  assert.strictEqual(solo.warn(3000, true), null, "a group of one");
});

test("no_squad", () => {
  const w = W.create();
  assert.deepStrictEqual(w.view(0).groups, []);
  w.squad(null);
  assert.deepStrictEqual(w.view(0).groups, []);
});

test("core_restart_resets", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(900000, 2, 1122, 5000)]), 0);
  w.push(batch([buff(1000, 1, 1122, 5000)]), 0);
  const g = grp(w.view(0), 2);
  assert.strictEqual(g.members.find(m => m.account === ":Me.1").stab, 5000, "the new clock counts");
  assert.strictEqual(g.members.find(m => m.account === ":Ann.2").stab, 0, "the old session is gone");
});

test("reused_agent_ids_are_forgotten", () => {
  const w = W.create();
  w.squad(SQUAD);
  w.push(batch([buff(1000, 2, 1122, 1000)]), 0);
  // Agent 2 is now an NPC: its boons are not Ann's.
  w.push({events: [buff(3000, 2, 1122, 9000)], agents: {2: {kind: "npc", name: "Guard"}}, skills: {}, missed: 0}, 0);
  assert.strictEqual(grp(w.view(0), 2).members.find(m => m.account === ":Ann.2").stab, 0);
});

test("no_warning_from_a_squad_that_stopped_coming", () => {
  // The window closed: the host stops sending the squad, so its group may be an old one.
  const w = W.create();
  w.squad(SQUAD, 0);
  w.push(batch([buff(1000, 2, 1122, 3000)]), 0);
  assert.strictEqual(w.warn(0, true), null, "covered");
  assert.strictEqual(w.warn(4000, true), null, "the squad is 4 s old");
  w.squad(SQUAD, 4500);
  w.push(batch([buff(5000, 2, 1122, 1000)]), 5000);
  w.warn(5000, true);
  w.squad(SQUAD, 7000);
  assert.strictEqual(w.warn(7000, true), "Group 2 has no stability", "fresh again: it warns");
});
