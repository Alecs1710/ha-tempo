// Opens every page and editor of the panel with a minimal stand-in for the browser, so an error that only
// shows when a page is drawn (like a variable used before it exists) fails here and not in Home Assistant.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

class Node {
  constructor(tag = "") { this.tag = tag; this.kids = []; this.attrs = {}; this.on = {}; this.isConnected = true; this.style = { setProperty() {} }; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; this.dataset = {}; }
  append(...k) { this.kids.push(...k); }
  prepend(...k) { this.kids.unshift(...k); }
  replaceChildren(...k) { this.kids = k; }
  replaceWith() {}
  remove() {}
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  removeEventListener() {}
  dispatchEvent(e) { (this.on[e.type] || []).forEach((f) => f(e)); return true; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  attachShadow() { return (this.shadowRoot = new Node("shadow")); }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  click() { this.dispatchEvent({ type: "click", currentTarget: this, target: this, stopPropagation() {}, preventDefault() {} }); }
  *all() { yield this; for (const k of this.kids) if (k instanceof Node) yield* k.all(); }
  get text() { return [this.textContent || "", ...this.kids.map((k) => (k instanceof Node ? k.text : String(k)))].join(" "); }
}

const FRONTEND = "../../custom_components/tempo/frontend/";
const read = (rel) => fs.readFileSync(new URL(FRONTEND + rel, import.meta.url), "utf8");
const plain = (text) => text.replace(/^import .*$/gm, "").replace(/^export \{[^}]*\}.*$/gm, "").replace(/^export /gm, "");
const source = () => ["dom", "style", "guard", "dialogs", "router"].map((f) => plain(read(`rigo/js/${f}.js`))).join("\n") + "\n" + plain(read("tempo-panel.js"));
async function panel(timers = { setTimeout, clearTimeout }, initial = "") {
  let Panel;
  const sandbox = { console, URL, Intl, ...timers, setInterval: () => 0, clearInterval() {}, HTMLElement: Node, CustomEvent: class { constructor(type, o) { Object.assign(this, { type }, o); } },
    document: { createElement: (t) => new Node(t), createTextNode: (t) => t, body: new Node("body"), querySelector: () => null },
    customElements: { get: (name) => (name === "tempo-panel" ? undefined : class {}), define: (_, c) => { Panel = c; }, whenDefined: async () => {} }, navigator: {}, location: { pathname: "/tempo" + initial } };
  const events = new EventTarget();
  sandbox.addEventListener = events.addEventListener.bind(events);
  sandbox.removeEventListener = events.removeEventListener.bind(events);
  sandbox.dispatchEvent = (e) => events.dispatchEvent(Object.assign(new Event(e.type), { detail: e.detail, key: e.key }));
  const stack = [{ state: { ha: 42 }, path: sandbox.location.pathname }];
  let index = 0;
  function go(i) {
    if (!stack[i]) return;
    index = i;
    sandbox.location.pathname = stack[i].path;
    sandbox.dispatchEvent({ type: "popstate" });
  }
  sandbox.history = {
    get state() { return stack[index].state; },
    get length() { return stack.length; },
    pushState(state, _, path = sandbox.location.pathname) {
      stack.splice(++index, Infinity, { state, path });
      sandbox.location.pathname = path;
    },
    replaceState(state, _, path = sandbox.location.pathname) {
      stack[index] = { state, path };
      sandbox.location.pathname = path;
    },
    back() { go(index - 1); },
    forward() { go(index + 1); },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(source(), sandbox);
  const answers = {
    "tempo/lights": () => ({ lights: [], effects: [], bonds: [], pairs: [], settings: {} }),
    "tempo/calibration/pair": () => ({}),
    "tempo/calibration/show": () => ({}),
    "tempo/calibration/done": () => ({}),
  };
  const p = new Panel();
  p._hass = { states: {}, entities: {}, devices: {}, areas: {}, floors: {}, services: {}, localize: (k) => k, language: "en", connection: {},
    callWS: async (m) => { if (!answers[m.type]) throw new Error(`no answer for ${m.type}`); return answers[m.type](m); } };
  p.browser = sandbox;
  const route = () => { p.route = { prefix: "/tempo", path: sandbox.location.pathname.slice("/tempo".length) }; };
  sandbox.addEventListener("location-changed", route);
  sandbox.addEventListener("popstate", route);
  p.connectedCallback();
  if (initial) {
    route();
    await p._start();
    await settle();
    return p;
  }
  p._root = new Node("root");
  p._labels = {};
  p._ready = true;

  return p;
}
const settle = () => new Promise((r) => setTimeout(r, 5));
const assertDrawn = async (p) => { await settle(); assert.ok(!p._body.text.includes("Something went wrong"), p._body.text.slice(0, 400)); };

test("an update while the page is open loads the page again, once", () => {
  const kept = {};
  let reloads = 0;
  const load = () => {
    const sandbox = { console, URL, Intl, HTMLElement: Node, navigator: {}, document: { createElement: (t) => new Node(t) },
      customElements: { get: () => class {}, define: () => { throw new Error("already defined"); }, whenDefined: async () => {} },
      sessionStorage: { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, location: { pathname: "/tempo", reload: () => { reloads += 1; } } };
    sandbox.window = sandbox;
    vm.runInNewContext(source(), sandbox);
  };
  load();
  assert.equal(reloads, 1);
  load();
  assert.equal(reloads, 1); // no endless reloading
});

const change = (form, value) => form.dispatchEvent({ type: "value-changed", detail: { value: { ...form.data, ...value } }, stopPropagation() {} });
const fields = (form) => form.schema.flatMap((x) => x.schema || [x]).map((x) => x.name);
test("Lights sub-pages and calibration follow browser history", async () => {
  const p = await panel(undefined, "/lights");
  const { history, location } = p.browser;
  for (const [label, path] of [["Effects", "effects"], ["Settings", "settings"], ["Lights & Bonds", "lights"], ["Calibration", "calibration"]]) {
    [...p._body.all()].find((n) => n.tag === "button" && n.text.includes(label)).click();
    await assertDrawn(p);
    assert.equal(location.pathname, "/tempo/lights/" + path);
  }
  let done = 0;
  const answer = p._hass.callWS;
  p._hass.callWS = (m) => {
    if (m.type === "tempo/calibration/done") done++;
    return answer(m);
  };
  p._openCalibration();
  assert.equal(p._editing.kind, "calibrate");
  p._openCalibration("light.a", "light.b");
  await assertDrawn(p);
  assert.equal(location.pathname, "/tempo/lights/calibration/light.a/light.b");
  history.back(); // to the list: neither the picker nor the tabs opened before
  assert.equal(done, 2); // left the picker, then the pair
  assert.equal(p._editing, null);
  assert.equal(location.pathname, "/tempo/lights/calibration");
  history.forward();
  assert.equal(p._editing.kind, "calibrate");
  history.back();
  assert.equal(history.length, 2);
  p._openCalibration(); // the picker shares the list's address
  assert.equal(p._editing.kind, "calibrate");
  p._close();
  assert.equal(p._editing, null);
});

test("Removed lights suggests a match and confirms imports and deletions", async () => {
  const p = await panel(undefined, "/lights/settings");
  const answer = p._hass.callWS, calls = [];
  const key = "archived.one";
  const archive = [{ key, name: "Lamp", entity_id: "light.old", removed: "2026-01-01T10:00:00Z", match: "light.new",
    bonded: ["Light A"], calibrated: ["Light B"], left_out: ["no_effects"], speed: 2, direction: "reverse", modes: 1 }];
  p._hass.callWS = async (m) => {
    if (m.type === "tempo/lights") return { ...await answer(m), lights: [{ entity_id: "light.new" }], archive };
    if (m.type.startsWith("tempo/archive/")) { calls.push({ ...m }); return { ok: true }; }
    return answer(m);
  };
  for (const sub of ["lights", "calibration", "effects"]) {
    p._lightsSub = sub;
    await p._lightsPage(p._body);
    assert.doesNotMatch(p._body.text, /Removed lights|Lamp|light\.old|archived\.one/);
  }
  p._lightsSub = "settings";
  await p._lightsPage(p._body);
  assert.match(p._body.text, /Removed lights.*Lamp.*Bonded with Light A.*Calibrated with Light B.*Left out of effects.*reverse.*Saved colours/);
  const button = (root, label) => [...root.all()].find((n) => n.tag === "ha-button" && n.text.trim() === label);
  button(p._body, "Import into…").click();
  assert.equal([...p._modalEl.all()].find((n) => n.tag === "ha-form").data.entity_id, "light.new");
  button(p._modalEl, "Import").click();
  await assertDrawn(p);
  assert.deepEqual(calls, [{ type: "tempo/archive/import", key, entity_id: "light.new" }]);
  button(p._body, "Delete").click();
  assert.equal(calls.length, 1);
  button(p._modalEl, "Delete").click();
  await assertDrawn(p);
  assert.deepEqual(calls[1], { type: "tempo/archive/delete", key });
});

test("creating a bond reuses the dialog entry", async () => {
  const p = await panel(undefined, "/lights/lights");
  const answer = p._hass.callWS;
  const bond = { id: "pair", name: "Pair", members: ["switch.a", "switch.b"], kind: "switch", settings: {} };
  p._hass.callWS = async (m) => {
    if (m.type === "tempo/bonds/create") return { ok: true, bond };
    if (m.type === "tempo/lights") return { ...await answer(m), bonds: [bond] };
    return answer(m);
  };
  p._newBondDialog();
  [...p._modalEl.all()].find((n) => n.tag === "ha-button" && n.text.trim() === "Bond").click();
  await assertDrawn(p);
  assert.equal(p.browser.location.pathname, "/tempo/lights/bond/pair");
  assert.equal(p._modalEl, null);
  assert.equal(p.browser.history.length, 2);
  p._close();
  assert.equal(p.browser.location.pathname, "/tempo/lights/lights");
});

test("saved effects with encoded ids reopen on Forward", async () => {
  const p = await panel(undefined, "/lights/effects");
  const answer = p._hass.callWS;
  let effect;
  p._hass.callWS = async (m) => {
    if (m.type === "tempo/effects/save") {
      effect = { ...m.effect, id: "one/two & three", name: "Colour" };
      return { ok: true, effect };
    }
    if (m.type === "tempo/lights") return { ...await answer(m), effects: [effect] };
    return answer(m);
  };
  p._newEffect();
  await p._save();
  assert.equal(p.browser.location.pathname, "/tempo/lights/effect/one%2Ftwo%20%26%20three");
  p.browser.history.back();
  assert.equal(p._lightsSub, "effects");
  p.browser.history.forward();
  await assertDrawn(p);
  assert.equal(p._editing.originalId, effect.id);
});

function features() {
  const sandbox = { HTMLElement: Node, customElements: { get: () => class {}, define() {} }, document: { createElement: (t) => new Node(t) } };
  sandbox.window = sandbox;
  return vm.runInNewContext(read("tempo-features.js") + "\n;({ lightGroups, TempoBondFeature, cards: window.customCards })", sandbox);
}
const lamp = (name, attributes = {}, state = "on") => ({ entity_id: `light.${name}_tempo`, state, attributes: { original: `light.${name}`, friendly_name: name, ...attributes } });
const byId = (...list) => Object.fromEntries(list.map((s) => [s.entity_id, s]));
const pair = (x, y) => [lamp(x, { bond_id: "1", bonded_with: [`light.${y}`] }), lamp(y, { bond_id: "1", bonded_with: [`light.${x}`] })];
const plainly = (x) => JSON.parse(JSON.stringify(x));

test("the lights card shows a bond as one tile and other lights on their own", () => {
  const { lightGroups } = features();
  const groups = plainly(lightGroups(byId(...pair("a", "b"), lamp("c"), { entity_id: "light.a", state: "on", attributes: {} })));
  assert.deepEqual(groups.map((g) => [g.entity, g.name, g.bonded]), [["light.a_tempo", "a + b", true], ["light.c_tempo", "c", false]]);
});

test("a bond's tile uses a light that is available, and picked lights keep their order", () => {
  const { lightGroups } = features();
  const [a, b] = pair("a", "b");
  a.state = "unavailable";
  const states = byId(a, b, lamp("c"));
  const groups = plainly(lightGroups(states, { entities: ["light.c_tempo", "light.a_tempo", "light.b"] }));
  assert.deepEqual(groups.map((g) => [g.entity, g.name]), [["light.c_tempo", "c"], ["light.b_tempo", "a (unavailable) + b"]]);
  assert.deepEqual(plainly(lightGroups(states, { area: "x" }, (id) => (id.includes(".c") ? "x" : "y"))).map((g) => g.name), ["c"]);
});

test("the bond feature does not offer lights left out of bonds, and manages a whole bond", () => {
  const { TempoBondFeature } = features();
  const draw = (states, id, config = {}) => {
    const f = new TempoBondFeature(), menus = [], calls = [];
    f._menu = (label, value, options, onPick) => { menus.push({ label, options: plainly(options), onPick }); return new Node("menu"); };
    f.setConfig(config);
    f.context = { entity_id: id };
    f.hass = { states, callService: async (_, service, data) => calls.push([service, plainly(data)]) };
    return { menus, calls };
  };
  const out = lamp("d", { left_out_of: ["bonds"] });
  const states = byId(...pair("a", "b"), lamp("c"), out);
  assert.deepEqual(draw(states, "light.c_tempo").menus[0].options.map((o) => o.label), ["Join a + b"]);
  assert.equal(draw(states, "light.d_tempo").menus[0].label, "Left out of bonds");
  const whole = draw(states, "light.a_tempo", { whole_bond: true });
  assert.deepEqual(whole.menus[1].options.map((o) => o.label), ["Add c", "End the bond"]);
  whole.menus[1].onPick("end");
  assert.deepEqual(whole.calls, [["unbond", { entity_id: ["light.a", "light.b"] }]]);
});

for (const [why, error] of [["the connection is lost", { type: "result", success: false, error: { code: 3, message: "Connection lost" } }], ["Tempo is not loaded yet", { code: "unknown_command", message: "Unknown command." }]]) {
  for (const tab of ["lights"]) {
    test(`the ${tab} page waits for Home Assistant and comes back when ${why}`, async () => {
      const retries = [];
      const p = await panel({ setTimeout: (f) => retries.push(f), clearTimeout() {} });
      const answer = p._hass.callWS;
      p._tab = tab;
      p._hass.callWS = async () => { throw error; };
      p._render();
      await settle();
      assert.match(p._body.text, /Home Assistant is restarting/);
      await retries.pop()(); // still away: waits again
      assert.match(p._body.text, /Home Assistant is restarting/);
      p._hass.callWS = answer;
      await retries.pop()();
      await settle();
      assert.doesNotMatch(p._body.text, /Home Assistant is restarting/);
    });
  }
}

test("other errors show their text", async () => {
  const p = await panel();
  p._tab = "lights";
  p._hass.callWS = async () => { throw { error: { code: "home_assistant_error", message: "Disk is full" } }; };
  p._render();
  await settle();
  assert.match(p._body.text, /Something went wrong: Disk is full/);
});


test("Album colors remembers a solo or bonded media player", async () => {
  const p = await panel(undefined, "/lights/lights");
  const calls = [], answer = p._hass.callWS;
  const bond = { id: "pair", name: "Pair", members: ["light.a", "light.b"], kind: "light",
    settings: { media_player: "media_player.a", calibration: "none" } };
  p._hass.callWS = async (m) => {
    if (m.type === "tempo/lights") return { ...await answer(m), bonds: [bond] };
    calls.push(m);
    return {};
  };
  p._lightEffectSettingsModal({ entity_id: "light.c", media_player: "media_player.a" });
  const selector = (root) => [...root.all()].find((n) => n.tag === "ha-form" && fields(n).includes("media_player"));
  const solo = selector(p._modalEl);
  assert.equal(solo.data.media_player, "media_player.a");
  change(solo, { media_player: "media_player.b" });
  [...p._modalEl.all()].find((n) => n.tag === "ha-button" && n.text.trim() === "Save").click();
  await settle();
  assert.equal(calls[0].media_player, "media_player.b");
  p._open("bond", "pair");
  await assertDrawn(p);
  const form = selector(p._body);
  assert.equal(form.data.media_player, "media_player.a");
  change(form, { media_player: "media_player.c" });
  assert.equal(calls.at(-1).settings.media_player, "media_player.c");
});

test("Album colors marks the cover, shows light values and stops polling on exit", async () => {
  let poll;
  const p = await panel({ setTimeout: (fn, ms) => { if (ms === 2000) poll = fn; return fn; }, clearTimeout: (fn) => { if (fn === poll) poll = null; } });
  const light = { hs_color: [231, 79], xy_color: [.153, .089], brightness: 112, brightness_pct: 44 };
  const sample = { hex: "#0000ff", x: .75, y: .5, lights: { "light.a": light } };
  let items = [{ source: "media_player.a", targets: ["light.a"], cover: "/proxy", index: 1, current: { "light.a": 1 },
    palette: [{ ...sample, x: .25, hex: "#ff0000" }, sample] }];
  p._hass.callWS = async ({ type }) => {
    assert.equal(type, "tempo/album/inspect");
    return items;
  };
  p.route = { prefix: "/tempo", path: "/album" };
  await assertDrawn(p);
  const nodes = [...p._body.all()];
  const markers = nodes.filter((n) => n.className === "marker");
  assert.deepEqual(markers.map((n) => n.text), ["1", "2"]);
  assert.match(markers[1].attrs.style, /left:75%;top:50%;background:#0000ff/);
  const rows = nodes.filter((n) => n.className?.startsWith("album-row"));
  assert.equal(rows.length, 2);
  assert.doesNotMatch(rows[0].text, /Now/);
  assert.match(rows[1].text, /#0000ff.*light.a.*hs 231°, 79% · xy 0.153, 0.089 · 44 %.*Now/);
  items = [];
  await poll();
  assert.match(p._body.text, /No lights are playing/);
  p.disconnectedCallback();
  assert.equal(poll, null);
});
