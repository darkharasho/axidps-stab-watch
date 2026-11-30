// Writes dev/preview.html: watch.html with a stand-in SDK, a sample squad and boons, for checking
// the look outside the game. `node dev/preview.js`, then open dev/preview.html.
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..");
let html = fs.readFileSync(path.join(dir, "watch.html"), "utf8");
const stub = `<script>
const H = {}; const T = Date.now();
window.axidps = {on(t, f) { (H[t] = H[t] || []).push(f); }, ready(f) { setTimeout(() => { f(); feed(); }, 0); },
  events: ["combat", "squad", "game"], esc: s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]),
  specIcon: () => "", toast() {}, sound() {}, window: {}};
const emit = (t, v) => (H[t] || []).forEach(f => f(v));
function feed() {
  const m = (a, g, o) => Object.assign({name: a.slice(1, a.indexOf(".")), account: a, prof: 1, spec: "Firebrand", group: g, here: true, state: "up"}, o);
  emit("settings", {show: "All groups"});
  emit("game", {combat: true, mode: "wvw"});
  emit("squad", {members: [m(":Rin Ashfall.1", 1, {me: true}), m(":Jo.2", 1, {spec: "Scourge"}), m(":Kael.3", 1, {spec: "Herald"}),
    m(":Mira.4", 1, {spec: "Spellbreaker"}), m(":Tov.5", 1, {spec: "Tempest", here: false}),
    m(":Ash.6", 2), m(":Bex.7", 2, {spec: "Reaper"}), m(":Cal.8", 2, {spec: "Willbender"})], fight: {active: true}});
  const ag = {}; [":Rin Ashfall.1",":Jo.2",":Kael.3",":Mira.4",":Tov.5",":Ash.6",":Bex.7",":Cal.8"].forEach((a, i) => ag[i + 1] = {kind: "squad", account: a});
  const b = (dst, skill, d) => ({t: 10000, type: "buff", src: 1, dst, skill, duration: d});
  emit("combat", {events: [b(1, 1122, 8200), b(2, 1122, 4100), b(3, 1122, 1500), b(1, 743, 3000), b(3, 743, 3000)], agents: ag});
}
</script>`;
html = html.replace('<script src="/_sdk/axidps.js"></script>', stub).replace('src="watch.js"', 'src="../watch.js"');
html = html.replace("<style>", `<style>:root{--bg:#1b1f27;--raise:#2a303b;--line:#3a4150;--line-hi:#5a6476;--text:#d8dde6;--title:#fff;--dim:#8b93a3;--accent:#e0a040;--bad:#e05a5a;--rs:3px;--bw:1px;--rh:24px} body{background:var(--bg);color:var(--text);font:13px sans-serif}`);
fs.writeFileSync(path.join(__dirname, "preview.html"), html);
console.log("wrote dev/preview.html");
