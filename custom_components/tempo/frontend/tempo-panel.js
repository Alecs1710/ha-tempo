import { el, loadHaElements, toast, fab, RIGO_STYLE, defineOnce, createDialogs, createRouter } from "./rigo/js/index.js?v=2.0.0";

const MDI = {
  bulb: "M12,2A7,7 0 0,0 5,9C5,11.38 6.19,13.47 8,14.74V17A1,1 0 0,0 9,18H15A1,1 0 0,0 16,17V14.74C17.81,13.47 19,11.38 19,9A7,7 0 0,0 12,2M9,21A1,1 0 0,0 10,22H14A1,1 0 0,0 15,21V20H9V21Z",
  effect: "M7.5,5.6L5,7L6.4,4.5L5,2L7.5,3.4L10,2L8.6,4.5L10,7L7.5,5.6M19.5,15.4L22,14L20.6,16.5L22,19L19.5,17.6L17,19L18.4,16.5L17,14L19.5,15.4M22,2L20.6,4.5L22,7L19.5,5.6L17,7L18.4,4.5L17,2L19.5,3.4L22,2M13.34,12.78L15.78,10.34L13.66,8.22L11.22,10.66L13.34,12.78M14.37,7.29L16.71,9.63C17.1,10 17.1,10.65 16.71,11.04L5.04,22.71C4.65,23.1 4,23.1 3.63,22.71L1.29,20.37C0.9,20 0.9,19.35 1.29,18.96L12.96,7.29C13.35,6.9 14,6.9 14.37,7.29Z",
  calibrate: "M3,17V19H9V17H3M3,5V7H13V5H3M13,21V19H21V17H13V15H11V21H13M7,9V11H3V13H7V15H9V9H7M21,13V11H11V13H21M15,9H17V7H21V5H17V3H15V9Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  save: "M15,9H5V5H15M12,19A3,3 0 0,1 9,16A3,3 0 0,1 12,13A3,3 0 0,1 15,16A3,3 0 0,1 12,19M17,3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V7L17,3Z",
  up: "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z",
  down: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
  delete: "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z",
  copy: "M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
  bond: "M10.59,13.41C11,13.8 11,14.44 10.59,14.83C10.2,15.22 9.56,15.22 9.17,14.83C7.22,12.88 7.22,9.71 9.17,7.76V7.76L12.71,4.22C14.66,2.27 17.83,2.27 19.78,4.22C21.73,6.17 21.73,9.34 19.78,11.29L18.29,12.78C18.3,11.96 18.17,11.14 17.89,10.36L18.36,9.88C19.54,8.71 19.54,6.81 18.36,5.64C17.19,4.46 15.29,4.46 14.12,5.64L10.59,9.17C9.41,10.34 9.41,12.24 10.59,13.41M13.41,9.17C13.8,8.78 14.44,8.78 14.83,9.17C16.78,11.12 16.78,14.29 14.83,16.24V16.24L11.29,19.78C9.34,21.73 6.17,21.73 4.22,19.78C2.27,17.83 2.27,14.66 4.22,12.71L5.71,11.22C5.7,12.04 5.83,12.86 6.11,13.65L5.64,14.12C4.46,15.29 4.46,17.19 5.64,18.36C6.81,19.54 8.71,19.54 9.88,18.36L13.41,14.83C14.59,13.66 14.59,11.76 13.41,10.59C13,10.2 13,9.56 13.41,9.17Z",
  run: "M8,5.14V19.14L19,12.14L8,5.14Z",
  refresh: "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
};
const EDITOR_TABS = { effect: "lights", bond: "lights" };
const TABS = [["lights", "Lights", MDI.bond], ["album", "Album colors", MDI.effect]];
const BOND_MODES = [["mirror", "Mirror: all at once"], ["wave", "Wave: one after another"], ["random", "Random delay: each at its own moment"], ["independent", "Independent: effects run separately on each"]];
const BOND_MANUAL = [["ask", "Ask (phone notification and here)"], ["apply", "Apply it to all"], ["keep", "Keep it until the bond changes"], ["snap", "Undo it (back to the bond)"], ["leave", "That light leaves the bond"]];
const CALIBRATIONS = [["ceiling", "Ceiling: as vivid as the best"], ["average", "Average"], ["floor", "Floor: as the weakest, all match"], ["none", "None: same values to all"]];
const KEEP_RULES = [["ask", "Ask which mode to keep"], ["newest", "The newest one's mode"], ["group", "The group's mode"]];
const EFFECT_LIGHTS = [["auto", "The ones that can play it (worked out from its frames)"], ["color", "Colour lights (RGB)"], ["white", "Lights with white tones"], ["any", "Every light"]];
const CAL_HUES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const CAL_WHITES = [2700, 4000, 6000];
const CAL_LEVELS = [64, 128, 255];
const BOND_CHOICES = [["apply", "Apply to all"], ["leave", "Leave the bond"], ["undo", "Undo"], ["keep", "Keep it"]];
const clone = (x) => JSON.parse(JSON.stringify(x ?? null));
const fmtTime = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "");
const fmtWhen = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—");
const slug = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60);
const STYLE = `
:host{display:block;height:100%;--c-surface:var(--ha-card-background,var(--card-background-color,#fff));--c-outline:var(--outline-color,var(--divider-color));--c-radius:var(--ha-card-border-radius,12px);--c-tint:color-mix(in srgb,var(--primary-text-color) 6%,transparent)}
.album{overflow-wrap:anywhere}
.album-grid{display:grid;grid-template-columns:minmax(0, 38%) minmax(0, 1fr);gap:20px;align-items:start}
.cover{position:relative;margin:10px}
.cover img{display:block;width:100%;border-radius:var(--c-radius)}
.marker,.sample{display:inline-grid;place-items:center;flex:none;border-radius:50%;width:24px;height:24px;border:1px solid var(--c-outline)}
.marker{position:absolute;transform:translate(-50%,-50%);border:2px solid white;box-shadow:0 1px 5px #0009;font-weight:bold}
.album-row{padding:10px;border-radius:var(--c-radius);border:1px solid transparent}
.album-row.active{border-color:var(--primary-color);background:var(--c-tint)}
.album-line{display:flex;align-items:center;gap:10px}
.album-line+.album-line{margin-top:8px}
.album-line strong{margin-left:auto;color:var(--primary-color);font-size:13px}
@media(max-width:640px){.album-grid{grid-template-columns:minmax(0,1fr);gap:8px}}
.toolbar-icons{display:flex;align-items:center}
.alert-action{margin-top:8px}
.kv{border-top:1px solid var(--divider-color)}
.kv .row{display:flex;justify-content:space-between;gap:16px;padding:12px 16px;border-bottom:1px solid var(--divider-color)}
.kv .row:last-child{border-bottom:none}
.kv .label{color:var(--primary-text-color)}
hass-tabs-subpage{height:100%}
.content{max-width:1040px;margin:0 auto;padding:16px 16px 96px}
ha-card{display:block;margin-bottom:16px}
.card-content{padding:0 16px 16px}
.card-header{display:flex;align-items:center;gap:8px;padding:12px 16px}
.card-header h2{margin:0;font-size:var(--ha-font-size-xl,20px);font-weight:var(--ha-font-weight-normal,400);flex:1}
.intro{color:var(--secondary-text-color);padding:0 16px 12px;margin:0}
.list{display:flex;flex-direction:column;padding-bottom:8px}
.item{display:flex;align-items:center;gap:16px;padding:10px 12px 10px 16px;min-height:52px;box-sizing:border-box;cursor:pointer;outline:none}
.item:hover,.item:focus-visible{background:var(--c-tint)}
.item-icon{color:var(--secondary-text-color);flex:none}
.item-text{flex:1;min-width:0}
.item-head{font-size:16px;line-height:24px;color:var(--primary-text-color);overflow-wrap:anywhere}
.item-sub{font-size:14px;line-height:20px;color:var(--secondary-text-color);display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.item-end{flex:none;display:flex;align-items:center}
.subnav{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}
.subnav button{border:1px solid var(--c-outline);background:var(--c-surface);color:var(--primary-text-color);border-radius:18px;padding:6px 14px;font:inherit;font-size:14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.subnav button:hover{background:var(--c-tint)}
.subnav button.on{background:color-mix(in srgb,var(--primary-color) 16%,transparent);color:var(--primary-color);border-color:color-mix(in srgb,var(--primary-color) 45%,transparent)}
button.chip{border:1px solid var(--c-outline);background:transparent;cursor:pointer;font:inherit;font-size:12px;line-height:20px}
button.chip.on{background:color-mix(in srgb,var(--primary-color) 18%,transparent);color:var(--primary-color);border-color:transparent}
.chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.cal{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}.cal-side h3{margin:0 0 4px;font-size:14px;font-weight:500;color:var(--secondary-text-color)}
.chip{display:inline-flex;align-items:center;font-size:12px;font-weight:500;line-height:20px;padding:0 8px;border-radius:10px;background:var(--c-tint);color:var(--secondary-text-color);white-space:nowrap}
.chip.ok{background:color-mix(in srgb,var(--success-color,#43a047) 15%,transparent);color:var(--success-color,#43a047)}
.chip.warn{background:color-mix(in srgb,var(--warning-color,#ffa600) 18%,transparent);color:var(--warning-color,#ffa600)}
.chip.bad{background:color-mix(in srgb,var(--error-color,#db4437) 15%,transparent);color:var(--error-color,#db4437)}
.chip.dry{background:color-mix(in srgb,var(--primary-color) 15%,transparent);color:var(--primary-color)}
.chip.entity{font-family:var(--ha-font-family-code,monospace);font-weight:400}
.chip.conf{background:color-mix(in srgb,var(--error-color,#db4437) 15%,transparent);color:var(--error-color,#db4437)}
ha-alert{display:block;margin-bottom:16px}
.section{margin-top:24px}
.section-head{display:flex;align-items:center;gap:8px;margin:0 4px 8px}
.section-head ha-svg-icon{color:var(--secondary-text-color)}
.section-head h3{margin:0;font-size:var(--ha-font-size-l,18px);font-weight:var(--ha-font-weight-medium,500)}
.section-head p{margin:0 0 0 auto;color:var(--secondary-text-color);font-size:14px}
ha-expansion-panel.step{display:block;margin-bottom:8px;--expansion-panel-summary-padding:0 8px 0 16px;--ha-card-border-radius:var(--c-radius);background:var(--c-surface);border-radius:var(--c-radius)}
.step-body{padding:0 16px 16px}
.nested{margin:12px 0 0;padding:4px 0 0 12px;border-left:2px solid var(--c-outline)}
.nested h4{margin:4px 0 8px;font-size:14px;font-weight:var(--ha-font-weight-medium,500);color:var(--secondary-text-color)}
.step-body ha-form,.step-body ha-service-control{display:block}
.step-body ha-service-control{margin:8px -16px 0}
.hint{color:var(--secondary-text-color);font-size:12px;margin:8px 0 0}
.preview{color:var(--secondary-text-color);font-size:14px;margin:8px 0 0}
.add{margin:4px 0 0}
.empty{padding:32px 16px;text-align:center;color:var(--secondary-text-color)}
.day{color:var(--secondary-text-color);font-size:14px;font-weight:500;padding:16px 16px 4px}
.ev{display:grid;grid-template-columns:72px 1fr;gap:12px;padding:10px 16px;border-top:1px solid var(--divider-color)}
.ev.newrun{border-top:2px solid var(--divider-color)}
.ev time{color:var(--secondary-text-color);font-size:13px;font-variant-numeric:tabular-nums;padding-top:1px}
.ev .txt{overflow-wrap:anywhere;margin-top:4px}
.ev .sub{color:var(--secondary-text-color);font-size:13px;overflow-wrap:anywhere}
.members{padding:0 16px 16px}.members .count{margin:0 0 8px;color:var(--secondary-text-color)}
.rows{display:flex;flex-direction:column;gap:12px;margin-bottom:12px}
.row-box{border:1px solid var(--c-outline);border-radius:var(--c-radius);padding:4px 16px 16px}
.row-head{display:flex;align-items:center;gap:8px;margin-right:-8px}
.row-summary{flex:1;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;min-width:0}
.row-title{font-weight:var(--ha-font-weight-medium,500);overflow-wrap:anywhere}
.row-count{color:var(--secondary-text-color);font-size:14px}
.kv .value{color:var(--secondary-text-color);text-align:end;overflow-wrap:anywhere}
.actions{display:flex;gap:8px;flex-wrap:wrap;padding:8px 16px 16px;border-top:1px solid var(--divider-color)}
.log{background:var(--c-tint);border-radius:8px;margin:0 16px 16px;padding:10px 12px;max-height:60vh;overflow:auto;font:12px/1.55 var(--ha-font-family-code,monospace);white-space:pre-wrap;overflow-wrap:anywhere}
.log .e{color:var(--error-color)}.log .w{color:var(--warning-color)}.log .t{color:var(--primary-color)}
pre.code{background:var(--c-tint);color:var(--primary-text-color);border-radius:8px;padding:12px;overflow:auto;max-height:50vh;font:12px/1.5 var(--ha-font-family-code,monospace);margin:8px 0 16px;white-space:pre}
.filters{padding:16px 16px 0}
`;

class TempoPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._editing = null; // {kind, item, originalId, problems}
    // Dialogs that Back closes, and an address for every page, with Back going one level out, from Rigo.
    this._dialogs = createDialogs({ root: this.shadowRoot, closeIcon: MDI.close, key: "tempo" });
    this._router = createRouter({ route: () => this._route, root: this.shadowRoot, defaultPrefix: "/tempo",
      parent: (path, state) => this._above(path, state), tabs: TABS.map(([t]) => t), dialogs: this._dialogs, key: "tempo" });
    this._router.captureTabs();
    // The calibration pair list and its empty picker share one address: Back between them redraws.
    this._onPop = () => {
      if (this._route?.path === "/lights/calibration" && location.pathname === this._route.prefix + this._route.path) this.route = this._route;
    };
    this._live = new Set(); // elements that need .hass updates
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    for (const e of this._live) if (e.isConnected) e.hass = hass; else this._live.delete(e);
    if (first) this._start();
  }
  get hass() { return this._hass; }
  set narrow(n) { const changed = this._narrow !== n; this._narrow = n; if (changed && this._ready) this._render(); }
  set route(r) {
    this._route = r;
    if (!this._ready) return;
    const path = r?.path || "/";
    // The pair list and the empty picker share a URL.
    const picker = path === "/lights/calibration" && !!history.state?.tempoPicker;
    if (path === this._path && picker === this._picker) return; // same URL when a dialog closes
    this._dismissModal();
    this._path = path;
    this._picker = picker;
    this._leaveCalibration();
    this._editing = this._pendingItem = null;
    const [tab, kind, key, other] = path.split("/").filter(Boolean);
    this._tab = TABS.some(([t]) => t === tab) ? tab : "lights";
    this._lightsSub = kind === "effect" ? "effects" : ["effects", "settings", "calibration"].includes(kind) ? kind : "lights";
    try {
      if (tab === "lights" && kind === "calibration" && (picker || (key && other))) {
        const a = picker ? history.state.tempoPicker.a : decodeURIComponent(key);
        const b = picker ? history.state.tempoPicker.b : decodeURIComponent(other);
        this._editing = { kind: "calibrate", originalId: null, problems: [], item: {}, a, b, step: "color", i: 0, pair: { color: [], bright: [], white: [] }, A: null, B: null };
        if (!picker) this._pendingItem = { kind: "calibrate" };
      } else if (key && EDITOR_TABS[kind] === tab) {
        if (key === "new") this._editing = { kind, originalId: null, problems: [], item: this._draft || this._blank(kind) };
        else this._pendingItem = { kind, id: decodeURIComponent(key) };
      }
    } catch (e) {
      if (e instanceof URIError) return this._navigate("/" + this._tab, true);
      throw e;
    }
    this._draft = null;
    this._render();
  }
  set panel(p) { this._panel = p; }

  _navigate(path, replace = false, picker = false) {
    this._router.navigate(path, { replace, state: { tempoPicker: picker } });
    // HA may skip its route callback when only history state changed.
    if (path === this._route?.path && !!picker !== this._picker) this.route = this._route;
  }

  // The page one level out: an item's list. Tabs and lists are top pages.
  _above(path, state) {
    const [tab, kind, key] = path.split("/").filter(Boolean);
    if (tab !== "lights") return null;
    if (kind === "calibration") return key || state.tempoPicker ? "/lights/calibration" : null;
    return key ? (kind === "effect" ? "/lights/effects" : "/lights/lights") : null;
  }
  _close() { this._router.back(); }

  _itemPath(kind, id) {
    // Keep an actual id of "new" distinct from an unsaved item.
    return "/" + EDITOR_TABS[kind] + "/" + kind + "/" + (id === "new" ? "%6Eew" : encodeURIComponent(id));
  }
  _open(kind, id) { this._navigate(this._itemPath(kind, id)); }
  _new(kind, draft) {
    this._draft = draft;
    this._navigate("/" + EDITOR_TABS[kind] + "/" + kind + "/new");
  }
  _saved(ed, id) {
    if (this._editing !== ed || ed.originalId === id) return;
    // Keep the live editor (including scroll and expanded steps) on a save.
    this._path = this._itemPath(ed.kind, id);
    this._navigate(this._path, true);
  }

  async _start() {
    this.shadowRoot.append(el("style", { text: RIGO_STYLE + STYLE }));
    this._root = el("div", { style: "height:100%" });
    this.shadowRoot.append(this._root);
    try { await loadHaElements(); } catch (e) { console.warn("Tempo: could not preload Home Assistant controls", e); }
    this._ready = true;
    this.route = this._route;
    try {
      this._unsubBonds = await this._hass.connection.subscribeEvents(() => this._bondsUpdated(), "tempo_bonds_updated");
    } catch { /* older Home Assistant: the Bonds tab refreshes when opened */ }
  }
  disconnectedCallback() {
    clearTimeout(this._albumTimer);
    window.removeEventListener("popstate", this._onPop);
    this._dialogs.disconnect();
    this._router.disconnect();
  }
  connectedCallback() {
    this._dialogs.connect();
    this._router.connect();
    window.addEventListener("popstate", this._onPop);
    if (this._waiting) this._waitForHa();
    if (this._tab === "album") this._renderBody();
  }

  // Home Assistant rejects with plain objects, {code, message} or (connection lost) {error: {code, message}}:
  // turned into real errors here, so every message shown has its text.
  async ws(msg) {
    try { return await this._hass.callWS(msg); } catch (e) {
      const x = e?.error || e;
      throw Object.assign(new Error(x?.message || (typeof x === "string" ? x : `Home Assistant did not answer (${x?.code ?? "no reason given"}).`)), { code: x?.code });
    }
  }
  // Home Assistant is restarting: the connection is gone (3), or Tempo is not loaded yet (unknown_command).
  _haRestarting(e) {
    return this._hass.connected === false || e?.code === 3 || e?.code === "unknown_command" || !["RUNNING", undefined].includes(this._hass.config?.state);
  }
  _waitForHa() {
    clearTimeout(this._retry);
    this._waiting = true;
    this._retry = setTimeout(async () => {
      if (!this.isConnected) return; // connectedCallback continues
      try { await this.ws({ type: "tempo/lights" }); } catch { if (this._waiting) this._waitForHa(); return; }
      if (this._waiting) this._renderBody();
    }, 2000);
  }
  _live_(e) { this._live.add(e); return e; }
  _toast(message) { toast(this, message); }

  // ---------------------------------------------------------------- page frame (HA's own tabbed page)
  _render() {
    const ed = this._editing;
    const prefix = this._route?.prefix || "/tempo";
    const page = this._live_(el("hass-tabs-subpage", {
      ".hass": this._hass, ".narrow": !!this._narrow, ".route": this._route || { prefix, path: "/" + this._tab },
      ".tabs": TABS.map(([path, name, iconPath]) => ({ path: `${prefix}/${path}`, name, iconPath })),
      ".mainPage": !ed, ".backCallback": ed ? () => this._close() : undefined,
    }));
    this._toolbarEl = el("div", { slot: "toolbar-icon", class: "toolbar-icons" }, this._toolbarIcons());
    page.append(this._toolbarEl);
    this._body = el("div", { class: "content" });
    page.append(this._body);
    const fab = this._fab();
    if (fab) page.append(fab);
    this._root.replaceChildren(page);
    this._renderBody();
  }

  _toolbarIcons() {
    const icon = (path, label, onclick) => el("ha-icon-button", { ".path": path, ".label": label, title: label, onclick });
    const ed = this._editing;
    if (ed?.kind === "bond" && ed.originalId) return [icon(MDI.delete, "Unbond all", () => this._delete("bond", ed.originalId, "this bond"))];
    if (ed?.kind === "effect") return ed.originalId ? [icon(MDI.delete, "Delete", () => this._delete("effect", ed.originalId, ed.item.name))] : [];
    return [];
  }

  _fab() {
    if (this._editing && ["bond", "calibrate"].includes(this._editing.kind)) return null;  // these change right away
    if (this._editing) return fab("Save", MDI.save, () => this._save().catch((e) => this._toast(this._haRestarting(e) ? "Not saved: Home Assistant is restarting. Your changes are still here; save again in a moment." : `Not saved: ${e.message}`)));
    if (this._tab === "lights") {
      const sub = this._lightsSub || "lights";
      if (sub === "effects") return fab("New effect", MDI.plus, () => this._newEffect());
      if (sub === "calibration") return fab("Calibrate", MDI.plus, () => this._openCalibration());
      if (sub === "settings") return null;
      return fab("Bond", MDI.plus, () => this._newBondDialog());
    }
    return null;
  }

  async _renderBody() {
    const body = this._body;
    clearTimeout(this._albumTimer);
    clearTimeout(this._retry);
    this._waiting = false;
    this._bannerBox = el("div");
    const view = this._view = el("div");
    body.replaceChildren(view);
    try {
      if (this._pendingItem) return await this._loadItem(view);
      if (this._editing?.kind === "bond") await this._bondEditor(view);
      else if (this._editing?.kind === "effect") this._effectEditor(view);
      else if (this._editing?.kind === "calibrate") this._calibrationEditor(view);
      else if (this._tab === "album") await this._albumPage(view);
      else await this._lightsPage(view);
    } catch (e) {
      if (this._view !== view) return; // a newer draw has replaced this one
      if (this._pendingItem && e.code === "not_found") return this._navigate("/" + this._tab, true);
      if (this._haRestarting(e)) {
        view.replaceChildren(this._alert("info", "Home Assistant is restarting. This page comes back by itself."));
        this._waitForHa();
      } else view.replaceChildren(this._alert("error", `Something went wrong: ${e.message || e}`));
    }
  }

  _alert(type, text, action) {
    // The button goes under the text: in the alert's narrow action slot a longer label wraps badly.
    return el("ha-alert", { "alert-type": type }, text, action ? el("div", { class: "alert-action" }, el("ha-button", { size: "small", onclick: action[1] }, action[0])) : null);
  }

  _form(schema, data, onChange, opts = {}) {
    const f = this._live_(el("ha-form", {
      ".hass": this._hass, ".data": data, ".schema": schema,
      ".computeLabel": (s) => s.label ?? s.name, ".computeHelper": (s) => s.helper,
    }));
    f.addEventListener("value-changed", (ev) => { ev.stopPropagation(); f.data = ev.detail.value; onChange(ev.detail.value); });
    return f;
  }
  // A clickable list row in the style of Home Assistant's lists (drawn here: HA renames its list elements).
  _item({ icon, head, sub, end, onclick }) {
    return el("div", { class: "item", role: "button", tabindex: 0, onclick, onkeydown: (e) => { if (e.key === "Enter" && e.target === e.currentTarget) onclick(); } },
      el("ha-svg-icon", { class: "item-icon", ".path": icon }),
      el("div", { class: "item-text" }, el("div", { class: "item-head", text: head }), el("div", { class: "item-sub" }, sub)),
      end ? el("div", { class: "item-end", onclick: (e) => e.stopPropagation() }, end) : null);
  }
  _name(id) {
    const w = id?.startsWith("light.") ? Object.values(this._hass.states).find((s) => s.attributes?.original === id) : null;
    return String((w || this._hass.states[id])?.attributes?.friendly_name || id).trim();
  }
  _blank(kind) {
    if (kind === "effect") return { name: "", id: "", speed: 1, order: "random", smooth: true, frames: [{ hue: [0, 40], saturation: 100, brightness: [40, 100], time: [0.5, 1.5] }] };
    return {};
  }
  _newEffect() { this._new("effect"); }
  _reloadItem() {
    this._pendingItem = { kind: this._editing.kind, id: this._editing.originalId };
    this._renderBody();
  }
  async _loadItem(view) {
    const { kind, id } = this._pendingItem;
    let item, problems;
    if (kind === "calibrate") {
      const ed = this._editing;
      const r = await this.ws({ type: "tempo/calibration/pair", a: ed.a, b: ed.b });
      if (view !== this._view) return;
      ed.pair = r.pair || ed.pair;
    } else {
      if (kind === "bond" || kind === "effect") {
        const info = await this.ws({ type: "tempo/lights" });
        const found = (kind === "bond" ? info.bonds : info.effects).find((x) => x.id === id);
        if (found?.album) return this._navigate("/lights/effects", true);
        if (found) item = kind === "effect" ? clone(found) : { name: found.name };
      }
      if (view !== this._view) return; // Back while the request was in flight
      if (!item) return this._navigate("/" + this._tab, true);
      this._editing = { kind, originalId: id, problems: problems || [], item };
    }
    this._pendingItem = null;
    this._render();
  }
  async _save() {
    const ed = this._editing;
    if (ed.kind === "effect") {
      const r = await this.ws({ type: "tempo/effects/save", effect: ed.item, original_id: ed.originalId });
      if (!r.ok) { ed.problems = r.problems; this._renderBody(); return; }
      const wasNew = !ed.originalId;
      this._saved(ed, r.effect.id);
      ed.originalId = r.effect.id; ed.item = r.effect; ed.problems = [];
      if (wasNew) { this._toolbarEl?.replaceChildren(...this._toolbarIcons()); this._renderBody(); }
      if (ed.titleEl) ed.titleEl.textContent = r.effect.name;
      this._toast(`Saved “${r.effect.name}”. Effects work right away: nothing to apply.`);
      return;
    }
  }
  _leaveCalibration() { if (this._editing?.kind === "calibrate") this.ws({ type: "tempo/calibration/done" }).catch(() => {}); }
  _delete(kind, id, name) {
    this._modal(kind === "bond" ? "Unbond all?" : `Delete ${kind}?`, el("p", { text: kind === "bond" ? "Every member leaves and goes back to how it was before it joined." : kind === "effect" ? `“${name}” will be deleted. Lights playing it stop.` : `“${name}” will be deleted. Export it first if you may want it back.` }),
      el("div", { class: "buttons" },
        el("ha-button", { appearance: "plain", onclick: () => this._closeModal() }, "Cancel"),
        el("ha-button", { variant: "danger", onclick: async () => {
          let r;
          if (kind === "bond") r = await this.ws({ type: "tempo/bonds/leave", entity_ids: (await this.ws({ type: "tempo/lights" })).bonds.find((x) => x.id === id)?.members || [] });
          else if (kind === "effect") r = await this.ws({ type: "tempo/effects/delete", effect_id: id });
          if (!r.ok) { this._closeModal(); this._toast((r.problems || []).join(" ")); return; }
          this._toast(kind === "bond" ? "Unbonded." : `Deleted “${name}”.`);
          this._closeModal(() => this._close());
        } }, "Delete")));
  }

  _modal(title, ...content) { this._dialogs.open(title, ...content); }
  get _modalEl() { return this._dialogs.current; }
  _ownsDialog() { return this._dialogs.owns(); }
  _dismissModal() { this._dialogs.dismiss(); }
  _closeModal(after) {
    this._dialogs.close(after);
  }
  _bondsUpdated() {
    clearTimeout(this._bondTimer);
    this._bondTimer = setTimeout(() => {
      if (this._modalEl) return;
      if (!this._editing && this._tab === "lights") this._renderBody();
      else if (this._editing?.kind === "bond") this._drawBondLive?.();
    }, 300);
  }

  _questionAlerts(bonds) {
    return bonds.flatMap((b) => (b.questions || []).map((q) => el("ha-alert", { "alert-type": "warning", title: `${q.name} was changed by hand` },
      `It is bonded with ${b.members.filter((m) => m !== q.entity).map((m) => this._name(m)).join(", ")}. What should happen?`,
      el("div", { class: "alert-action chips" }, BOND_CHOICES.map(([choice, label]) => el("ha-button", { size: "small", appearance: choice === "apply" ? "filled" : "plain",
        onclick: async () => { await this.ws({ type: "tempo/bonds/answer", token: q.token, choice }); this._toast(`${q.name}: ${label.toLowerCase()}.`); } }, label))))));
  }

  _bondLookText(b) {
    if (!b.look?.on) return "off";
    const fx = b.effect || b.look.effect;
    const pct = b.look.brightness != null ? ` ${Math.round(b.look.brightness / 2.55)}%` : "";
    return `on${pct}${fx ? ` · ${fx}` : ""}`;
  }
  _tempoOf(info, entityId) { return info.lights.find((l) => l.entity_id === entityId)?.tempo || entityId; }

  async _albumPage(view) {
    try {
      const items = await this.ws({ type: "tempo/album/inspect" });
      if (view !== this._view) return;
      const snapshot = JSON.stringify(items);
      if (snapshot !== view.albumSnapshot) {
        view.replaceChildren(...(items.length ? items.map((item) => this._albumCard(item))
          : [this._alert("info", "No lights are playing Album colors.")]));
        view.albumSnapshot = snapshot;
      }
    } catch (e) {
      view.albumSnapshot = null;
      view.replaceChildren(this._alert("error", e.message));
    } finally {
      if (this.isConnected && this._view === view) this._albumTimer = setTimeout(() => this._albumPage(view), 2000);
    }
  }

  _albumCard(item) {
    const { cover, palette, current, targets } = item;
    const markers = palette.map(({ x, y, hex }, i) => {
      const [r, g, b] = hex.slice(1).match(/../g).map((v) => parseInt(v, 16));
      const ink = r * .299 + g * .587 + b * .114 > 145 ? "black" : "white";
      return el("span", { class: "marker", style: `left:${x*100}%;top:${y*100}%;background:${hex};color:${ink}`, text: i + 1 });
    });
    const rows = palette.map(({ hex, lights, share, slots, kind }, i) => {
      const active = Object.values(current).includes(i);
      return el("div", { class: active ? "album-row active" : "album-row" },
        el("div", { class: "album-line" }, el("b", { text: i + 1 }), el("span", { class: "sample", style: "background:" + hex }), hex,
          share != null ? el("span", { class: "item-sub", text: `${kind === "dark" ? "black, played dim · " : kind === "white" ? "white · " : kind === "grey" ? "grey, played as a dimmer white · " : ""}${Math.round(share)} % of the cover · ${slots} of 8 turns` }) : null),
        Object.entries(lights).map(([id, value]) => this._albumLight(id, value, current[id] === i)));
    });
    return el("ha-card", { class: "album" },
      el("div", { class: "card-header" }, el("h2", { text: [item.title, item.artist].filter(Boolean).join(" · ") || "Album colors" })),
      el("p", { class: "intro", text: [item.source, ...targets].filter(Boolean).map((id) => this._name(id)).join(" · ") }),
      el("div", { class: "card-content album-grid" },
        cover ? el("div", { class: "cover" }, el("img", { src: cover, alt: "Album cover" }), markers) : "No cover available.",
        el("div", {}, rows.length ? rows : "Waiting for album colours.")));
  }

  _albumLight(id, { hs_color: [h, s], xy_color, brightness, brightness_pct }, active) {
    // Convert HSV to CSS HSL at the light's brightness.
    const v = (brightness ?? 255) / 255, l = v * (1 - s / 200);
    const saturation = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
    const color = `hsl(${h},${saturation*100}%,${l*100}%)`;
    const parts = [`hs ${Math.round(h)}°, ${Math.round(s)}%`];
    if (xy_color) parts.push("xy " + xy_color.map((x) => x.toFixed(3)).join(", "));
    if (brightness_pct != null) parts.push(`${brightness_pct} %`);
    return el("div", { class: "album-line" }, el("span", { class: "sample", style: "background:" + color }),
      el("div", { class: "item-text" }, this._name(id), el("div", { class: "item-sub", text: parts.join(" · ") })),
      active ? el("strong", { text: "Now" }) : null);
  }

  async _lightsPage(view) {
    const info = await this.ws({ type: "tempo/lights" });
    this._lightsInfo = info;
    const sub = this._lightsSub || "lights";
    const subTabs = [
      ["lights", `Lights & Bonds${info.bonds.length ? ` (${info.bonds.length})` : ""}`],
      ["effects", `Effects (${info.effects.length})`],
      ["calibration", `Calibration (${info.pairs.length})`],
      ["settings", "Settings"],
    ];
    const nav = el("div", { class: "subnav" }, ...subTabs.map(([id, label]) =>
      el("button", { class: sub === id ? "on" : "", onclick: () => this._navigate("/lights/" + id) }, label)));
    const card = (title, intro, items, empty, button) => el("ha-card", {},
      el("div", { class: "card-header" }, el("h2", { text: title }), button || null),
      intro ? el("p", { class: "intro", text: intro }) : null,
      items.length ? el("div", { class: "list" }, items) : el("div", { class: "empty", text: empty }));
    const btn = (label, onclick) => el("ha-button", { appearance: "plain", onclick }, el("ha-svg-icon", { slot: "start", ".path": MDI.plus }), label);

    const cards = [];
    if (sub === "lights") {
      const bonds = info.bonds.map((b) => this._item({ icon: MDI.bond, head: b.name, onclick: () => this._open("bond", b.id),
        sub: `${b.members.length} ${b.kind === "light" ? "lights" : `${b.kind} entities`} · ${BOND_MODES.find(([m]) => m === b.settings.mode)?.[1].split(":")[0]}${b.kind === "light" ? ` · calibration ${b.settings.calibration}` : ""} · ${this._bondLookText(b)}` }));
      const lights = (info.lights || []).map((l) => {
        const cid = l.tempo || l.entity_id;
        const st = this._hass.states[cid] || this._hass.states[l.entity_id];
        const bonded = st?.attributes?.bonded_with?.length;
        const leftOut = [["no_bonds", "bonds"], ["no_effects", "effects"]].filter(([k]) => info.settings[k]?.includes(l.entity_id)).map(([, x]) => x);
        const mode = this._modeText(l.entity_id);
        const stateText = st?.state === "unavailable" ? "unavailable" : mode;
        const spd = bonded ? (st?.attributes?.effect_speed ?? 1) : (l.speed ?? 1);
        const dir = bonded ? (st?.attributes?.effect_direction || "forward") : (l.direction || "forward");
        const fxMeta = [spd !== 1 ? `${spd}×` : "", dir !== "forward" ? dir : ""].filter(Boolean).join(" · ");
        return this._item({
          icon: MDI.bulb,
          head: this._name(l.entity_id),
          sub: `${stateText}${fxMeta ? ` · ${fxMeta}` : ""}${bonded ? ` · bonded (${st.attributes.bond_mode || "mirror"})` : ""}${leftOut.length ? ` · left out of ${leftOut.join(" and ")}` : ""}`,
          onclick: () => this._moreInfo(cid),
          end: [
            bonded ? el("span", { class: "chip dry", text: "Bonded" }) : null,
            el("ha-icon-button", {
              ".path": MDI.calibrate,
              ".label": "Effect settings",
              title: "Effect settings",
              onclick: (e) => {
                e.stopPropagation();
                if (bonded && st?.attributes?.bond_id) this._open("bond", st.attributes.bond_id);
                else this._lightEffectSettingsModal(l);
              },
            }),
          ],
        });
      });
      cards.push(
        card("Bonds", "Entities that change together in sync, wave, or random order.", bonds, "Nothing is bonded yet.", btn("Bond", () => this._newBondDialog())),
        card("Tempo lights", "Click any light to control its brightness, colour, or mode.", lights, "No lights found yet."));
    } else if (sub === "effects") {
      const effects = info.effects.map((e) => this._item({ icon: MDI.effect, head: e.name, onclick: e.album ? () => this._navigate("/lights/lights") : () => this._open("effect", e.id),
        sub: e.album ? "Choose a media player in light or bond settings, then select Album colors on the light." : `${e.frames.length} frame${e.frames.length === 1 ? "" : "s"} · ${e.order === "sequence" ? "in order" : "at random"} · speed ${e.speed}×${e.smooth ? " · smooth" : ""}${info.plays ? ` · ${this._playsText(info, e.id)}` : ""}` }));
      cards.push(card("Effects", "Editable light effects. Each is offered to the lights that can play it; in a bond, the others keep a steady light.", effects, "No effects.", btn("New effect", () => this._newEffect())));
    } else if (sub === "calibration") {
      const pairs = info.pairs.map((p) => this._item({ icon: MDI.calibrate, head: `${this._name(p.a)} ↔ ${this._name(p.b)}`, onclick: () => this._openCalibration(p.a, p.b),
        sub: [p.color && `${p.color} colour point${p.color === 1 ? "" : "s"}`, p.white && `${p.white} white`, p.bright && `${p.bright} brightness`].filter(Boolean).join(" · ") || "no points" }));
      cards.push(card("Calibration", "Match two bulbs by eye so bonds render colours and brightness alike.", pairs, "No lights calibrated yet.", btn("Calibrate two lights", () => this._openCalibration())));
    } else if (sub === "settings") {
      const saveSettings = async (v) => {
        const merged = { ...this._lightsInfo.settings, ...v };
        this._lightsInfo.settings = merged;
        await this.ws({ type: "tempo/lights/settings", settings: merged });
      };
      // Each form saves only its own settings: what it knows of the others may be old.
      const mine = (...keys) => Object.fromEntries(keys.map((k) => [k, info.settings[k]]));
      const lightSettings = this._form([
        { name: "pace", label: "Pace (seconds)", helper: "At most one command per light this often; newer commands replace waiting ones.", selector: { number: { mode: "slider", min: 0.1, max: 3, step: 0.1 } } },
        { name: "hide_originals", label: "Hide the original lights", helper: "Hide originals so dashboards and voice use Tempo lights.", selector: { boolean: {} } },
        { name: "original_suffix", label: "Original light suffix", helper: "Added to original lights so you can tell them apart (for example “(base)”). Leave empty for none.", selector: { text: {} } },
      ], mine("pace", "hide_originals", "original_suffix"), async (v) => { lightSettings.data = v; await saveSettings(v); });
      const bondSettings = this._form([
        { name: "bond_keep", label: "When bonding, the bond keeps", required: true, helper: "Joining a bond: “the newest” is the light joining, “the group” is the bond.", selector: { select: { mode: "dropdown", options: KEEP_RULES.map(([value, label]) => ({ value, label })) } } },
        { name: "bond_mode", label: "New bonds: how they follow", required: true, selector: { select: { mode: "dropdown", options: BOND_MODES.map(([value, label]) => ({ value, label })) } } },
        { name: "bond_calibration", label: "New bonds: calibration", required: true, selector: { select: { mode: "dropdown", options: CALIBRATIONS.map(([value, label]) => ({ value, label })) } } },
        { name: "bond_manual", label: "New bonds: when one is changed by hand", required: true, selector: { select: { mode: "dropdown", options: BOND_MANUAL.map(([value, label]) => ({ value, label })) } } },
      ], mine("bond_keep", "bond_mode", "bond_calibration", "bond_manual"), async (v) => { bondSettings.data = v; await saveSettings(v); });
      // Shown and picked as Tempo lights (the originals are usually hidden), kept as the originals.
      const shown = (list) => (list || []).map((e) => this._tempoOf(info, e));
      const real = (list) => (list || []).map((e) => info.lights.find((l) => l.tempo === e)?.entity_id || e);
      const pickLights = { entity: { multiple: true, include_entities: info.lights.map((l) => l.tempo || l.entity_id) } };
      const leftOut = this._form([
        { name: "no_bonds", label: "Ignored by bonds", helper: "They can't be bonded. One that is in a bond now leaves it.", selector: pickLights },
        { name: "no_effects", label: "Ignored by effects", helper: "They play no Tempo effects. In a bond they keep a steady light while the others play.", selector: pickLights },
      ], { no_bonds: shown(info.settings.no_bonds), no_effects: shown(info.settings.no_effects) }, async (v) => {
        leftOut.data = v;
        await saveSettings({ no_bonds: real(v.no_bonds), no_effects: real(v.no_effects) });
      });
      cards.push(
        el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Lights left out" })), el("div", { class: "card-content" }, leftOut)),
        el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Lights & Identity" })), el("div", { class: "card-content" }, lightSettings)),
        el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Bonding Defaults" })), el("div", { class: "card-content" }, bondSettings)));
      if (info.archive?.length) cards.push(this._removedLights(info));
    }
    view.replaceChildren(...this._questionAlerts(info.bonds), nav, ...cards);
  }

  _removedLights(info) {
    const rows = info.archive.map((a) => {
      const details = [a.entity_id, `Removed ${new Date(a.removed).toLocaleString()}`];
      if (a.bonded.length) details.push(`Bonded with ${a.bonded.join(", ")}`);
      if (a.calibrated.length) details.push(`Calibrated with ${a.calibrated.join(", ")}`);
      if (a.left_out.length) details.push(`Left out of ${a.left_out.map((k) => k === "no_bonds" ? "bonds" : "effects").join(" and ")}`);
      if (a.speed !== 1 || a.direction !== "forward") details.push(`Effects at ${a.speed}×, ${a.direction}`);
      if (a.modes) details.push(`Saved colours for ${a.modes} ${a.modes === 1 ? "mode" : "modes"}`);
      const open = () => this._archiveDialog(a, info.lights);
      return this._item({ icon: MDI.bulb, head: a.name, sub: details.join(" · "), onclick: open,
        end: el("div", { class: "buttons" },
          el("ha-button", { appearance: "plain", onclick: open }, "Import into…"),
          el("ha-button", { appearance: "plain", variant: "danger", onclick: () => this._archiveDialog(a, null) }, "Delete")) });
    });
    return el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Removed lights" })), el("div", { class: "list" }, rows));
  }

  _archiveDialog(a, lights) {
    let target = a.match;
    const options = lights?.map(({ entity_id }) => ({ value: entity_id, label: `${this._name(entity_id)} (${entity_id})` }));
    const form = lights?.length ? this._form([
      { name: "entity_id", label: "Light", required: true, selector: { select: { mode: "dropdown", options } } },
    ], { entity_id: target }, (v) => { target = v.entity_id; form.data = v; }) : null;
    this._modal(lights ? `Import “${a.name}” into…` : "Delete removed light?",
      el("p", { text: !lights ? `Delete “${a.name}” and its saved settings and calibration?` : !form ? "Set up a light first." :
        "This replaces the light’s settings and matching calibration pairs. It keeps its current bond or rejoins the old one if possible." }),
      form, el("div", { class: "buttons" },
        el("ha-button", { appearance: "plain", onclick: () => this._closeModal() }, "Cancel"),
        !lights || form ? el("ha-button", { variant: lights ? "brand" : "danger", onclick: async () => {
          if (lights && !target) { this._toast("Choose a light."); return; }
          const r = await this.ws(lights ? { type: "tempo/archive/import", key: a.key, entity_id: target }
            : { type: "tempo/archive/delete", key: a.key });
          this._closeModal();
          if (!r.ok) this._toast((r.problems || []).join(" "));
          this._renderBody();
        } }, lights ? "Import" : "Delete") : null));
  }

  // Which lights an effect is offered to: "all lights", "no light", or their names.
  _playsText(info, effectId) {
    const on = info.plays?.[effectId] || [];
    if (!on.length) return "no light can play it";
    return on.length >= info.lights.length ? "all lights" : on.map((e) => this._name(e)).join(", ");
  }

  _lightEffectSettingsModal(l) {
    let data = { media_player: l.media_player || undefined, speed: l.speed ?? 1.0, direction: l.direction || "forward" };
    const form = this._form([
      { name: "speed", label: "Effect speed", selector: { number: { mode: "slider", min: 0.1, max: 5, step: 0.1 } } },
      { name: "media_player", label: "Album colors · media player", selector: { entity: { domain: "media_player" } } },
      { name: "direction", label: "Effect direction", required: true, selector: { select: { mode: "dropdown", options: [
        { value: "forward", label: "Forward" },
        { value: "reverse", label: "Reverse" },
        { value: "shuffle", label: "Shuffle (Album colors: a new order each round)" },
      ] } } },
    ], data, (v) => { data = v; form.data = v; });
    this._modal(this._name(l.entity_id), form, el("div", { class: "buttons" },
      el("ha-button", { appearance: "plain", onclick: () => this._closeModal() }, "Cancel"),
      el("ha-button", { onclick: async () => {
        await this.ws({ type: "tempo/lights/effect_settings", entity_id: l.entity_id, speed: data.speed, direction: data.direction, media_player: data.media_player || "" });
        this._closeModal();
        this._renderBody();
      } }, "Save")));
  }

  // What a light (or its bond) is doing, from its Tempo light: its effect, "on, no effect" or "off".
  _modeText(entityId) {
    const w = Object.values(this._hass.states).find((s) => s.attributes.original === entityId);
    const s = w || this._hass.states[entityId];
    if (!s || s.state !== "on") return "off";
    return s.attributes.effect && s.attributes.effect !== "None" ? s.attributes.effect : "on, no effect";
  }
  _keepRule() { return this._lightsInfo?.settings?.bond_keep || "ask"; }

  // Lights bonds ignore (Settings), as originals and as Tempo lights.
  _leftOutOfBonds(info) { return (info?.settings?.no_bonds || []).flatMap((e) => [e, this._tempoOf(info, e)]); }

  _newBondDialog(view) {
    let picked = [], keep = "";
    const ask = this._keepRule() === "ask";
    const keepForm = () => this._form([{ name: "keep", label: "The bond keeps the mode of", selector: { select: { mode: "dropdown", options: picked.map((e) => ({ value: e, label: `${this._name(e)}: ${this._modeText(e)}` })) } } }],
      { keep: keep || picked[0] || "" }, (v) => { keep = v.keep; });
    const keepBox = el("div");
    const form = this._form([{ name: "entities", label: "Bond these", helper: `Two or more of one kind (lights with lights). Ones already bonded bring their bond along.${ask ? "" : ` The bond keeps ${this._keepRule() === "newest" ? "the last one's" : "the first one's"} mode (Settings).`}`, selector: { entity: { multiple: true, exclude_entities: this._leftOutOfBonds(this._lightsInfo), domain: ["light", "switch", "input_boolean", "fan", "siren", "humidifier", "number", "input_number", "select", "input_select", "cover"] } } }],
      { entities: [] }, (v) => { picked = v.entities || []; if (!picked.includes(keep)) keep = picked[0] || ""; if (ask) keepBox.replaceChildren(...(picked.length > 1 ? [keepForm()] : [])); });
    const buttons = el("div", { class: "buttons" },
      el("ha-button", { appearance: "plain", onclick: () => view ? this._close() : this._closeModal() }, "Cancel"),
      el("ha-button", { onclick: async () => {
        const rule = this._keepRule();
        const chosen = ask ? keep || picked[0] : picked.length > 1 ? (rule === "newest" ? picked[picked.length - 1] : picked[0]) : null;
        const r = await this.ws({ type: "tempo/bonds/create", entity_ids: picked, keep: chosen });
        if (!r.ok) { this._toast(r.problems.join(" ")); return; }
        this._navigate(this._itemPath("bond", r.bond.id), !!view);
      } }, "Bond"));
    if (view) view.replaceChildren(el("ha-card", { header: "Bond" }, form, keepBox, buttons));
    else this._modal("Bond", form, keepBox, buttons);
  }

  async _bondEditor(view) {
    const ed = this._editing;
    const info = this._lightsInfo = await this.ws({ type: "tempo/lights" });
    if (view !== this._view) return;
    if (!ed.originalId) return this._newBondDialog(view);
    const b = info.bonds.find((x) => x.id === ed.originalId);
    if (!b) return this._navigate("/lights", true);
    const s = { ...b.settings };
    const save = async (change) => { try { await this.ws({ type: "tempo/bonds/settings", bond_id: b.id, settings: change }); } catch (e) { this._toast(e.message); } };
    const notifyOptions = Object.keys(this._hass.services?.notify || {}).filter((n) => n !== "send_message" && n !== "persistent_notification").sort().map((n) => ({ value: `notify.${n}`, label: n.replace(/^mobile_app_/, "Phone: ").replace(/_/g, " ") }));
    const follow = this._form([
      { name: "mode", label: "How they follow a change", required: true, selector: { select: { mode: "dropdown", options: BOND_MODES.map(([value, label]) => ({ value, label })) } } },
      { name: "delay", label: "Delay (seconds)", helper: "Wave: between one member and the next. Random: the longest a member waits.", selector: { number: { mode: "box", min: 0, max: 30, step: 0.1 } } },
      ...(b.kind === "light" ? [
        { name: "calibration", label: "Calibration", required: true, helper: "The bond's colours and brightness, from its members only. Ceiling: as vivid and bright as the best member can be (weaker ones do their most). Floor: as the weakest (better ones are held back, so all match). Average: in between. None: the same values to all.", selector: { select: { mode: "dropdown", options: CALIBRATIONS.map(([value, label]) => ({ value, label })) } } },
        { name: "effect_speed", label: "Effect speed", selector: { number: { mode: "slider", min: 0.1, max: 5, step: 0.1 } } },
        { name: "media_player", label: "Album colors · media player", selector: { entity: { domain: "media_player" } } },
        { name: "effect_direction", label: "Effect direction", required: true, selector: { select: { mode: "dropdown", options: [
          { value: "forward", label: "Forward" },
          { value: "reverse", label: "Reverse" },
          { value: "alternate", label: "Alternate (opposite per light in independent mode)" },
          { value: "shuffle", label: "Shuffle (Album colors: a new order each round)" },
        ] } } },
        { name: "effect_spread", label: "Spread: each light at its own colour", helper: "In independent mode; Album colors also spreads in wave and random delay. Mirror always keeps all lights the same.", selector: { boolean: {} } },
      ] : []),
    ], { mode: s.mode, delay: s.delay, calibration: s.calibration, media_player: s.media_player || undefined, effect_speed: s.effect_speed ?? 1.0, effect_direction: s.effect_direction || "forward", effect_spread: s.effect_spread !== false }, (v) => {
      follow.data = v;
      save({
        mode: v.mode,
        delay: v.delay,
        ...(v.calibration ? { calibration: v.calibration } : {}),
        ...(b.kind === "light" ? { media_player: v.media_player || "", effect_speed: v.effect_speed, effect_direction: v.effect_direction, effect_spread: v.effect_spread } : {}),
      });
    });
    const manual = this._form([
      { name: "manual", label: "When one of them is changed by hand", required: true, selector: { select: { mode: "dropdown", options: BOND_MANUAL.map(([value, label]) => ({ value, label })) } } },
      ...(s.manual === "ask" ? [
        { name: "notify", label: "Ask on these phones", helper: notifyOptions.length ? "The notification has buttons: Apply to all, Leave the bond, Undo." : "No notify actions found; Tempo asks here only.", selector: { select: { multiple: true, mode: "dropdown", options: notifyOptions } } },
        { type: "grid", name: "", schema: [
          { name: "timeout", label: "Answer within (seconds)", selector: { number: { mode: "box", min: 10, max: 3600 } } },
          { name: "default", label: "Otherwise", required: true, selector: { select: { mode: "dropdown", options: BOND_CHOICES.map(([value, label]) => ({ value, label })) } } }] }] : []),
    ], { manual: s.manual, notify: s.notify, timeout: s.timeout, default: s.default }, async (v) => {
      manual.data = v;
      await save({ manual: v.manual, notify: v.notify || [], timeout: v.timeout, default: v.default });
      if (v.manual !== s.manual) this._renderBody();
    });
    const add = this._form([{ name: "add", label: "Add to the bond", selector: { entity: { domain: [b.kind], exclude_entities: [...b.members, ...this._leftOutOfBonds(info)] } } }], {}, async (v) => {
      if (!v.add) return;
      const join = async (keep) => {
        const r = await this.ws({ type: "tempo/bonds/create", entity_ids: [b.members[0], v.add], keep });
        if (!r.ok) this._toast(r.problems.join(" ")); else this._renderBody();
      };
      const rule = this._keepRule();
      if (rule !== "ask") { join(rule === "newest" ? v.add : b.members[0]); return; }
      this._modal("Which mode should the bond keep?",
        el("div", { class: "list" },
          this._item({ icon: MDI.bond, head: `The bond's: ${this._modeText(b.members[0])}`, sub: b.name, onclick: () => { this._closeModal(); join(b.members[0]); } }),
          this._item({ icon: MDI.bulb, head: `${this._name(v.add)}'s: ${this._modeText(v.add)}`, sub: "the light joining", onclick: () => { this._closeModal(); join(v.add); } })),
        el("div", { class: "buttons" }, el("ha-button", { appearance: "plain", onclick: () => { this._closeModal(); this._renderBody(); } }, "Cancel")));
    });
    const members = b.members.map((m) => this._item({ icon: MDI.bulb, head: this._name(m), onclick: () => this._moreInfo(this._tempoOf(info, m)),
      sub: b.kind !== "light" || b.settings.calibration === "none" ? m : b.calibrated[m] ? "calibrated" : "not calibrated with the others",
      end: el("ha-button", { appearance: "plain", size: "small", onclick: async () => { await this.ws({ type: "tempo/bonds/leave", entity_ids: [m] }); this._renderBody(); } }, "Leave") }));
    const hints = (b.suggest || []).map(([x, y]) => el("ha-alert", { "alert-type": "info" }, `${this._name(x)} and ${this._name(y)} are only matched through other lights. Calibrate them directly for more precision.`,
      el("ha-button", { slot: "action", size: "small", appearance: "plain", onclick: () => this._openCalibration(x, y) }, "Calibrate")));
    const live = el("div");
    this._drawBondLive = async () => {
      const now = (await this.ws({ type: "tempo/lights" })).bonds.find((x) => x.id === b.id);
      if (view !== this._view) return;
      if (!now) return this._navigate("/lights", true);
      // Any member controls the bond, but Home Assistant sends nothing to one that is unavailable.
      const first = this._tempoOf(info, now.members.find((m) => !["unavailable", undefined].includes(this._hass.states[m]?.state)) || now.members[0]);
      const effects = now.kind === "light" ? ["None", ...info.effects.filter((e) => !info.plays || info.plays[e.id]?.some((x) => now.members.includes(x))).map((e) => e.name)] : [];
      const current = now.effect || "None";
      live.replaceChildren(...this._questionAlerts([now]), el("ha-card", {},
        el("div", { class: "card-header" }, el("h2", { text: "Right now" })),
        el("p", { class: "intro", text: `${now.members.length} members · ${this._bondLookText(now)}${now.steady?.length ? ` · steady: ${now.steady.map((m) => this._name(m)).join(", ")}` : ""}` }),
        el("div", { class: "card-content" },
          effects.length ? el("div", { class: "chips" }, effects.map((fx) => el("button", { class: `chip${fx === current ? " on" : ""}`, onclick: () => this._hass.callService("light", "turn_on", { entity_id: first, effect: fx }) }, fx))) : null,
          el("div", { class: "actions", style: "padding:12px 0 0;border:none" },
            el("ha-button", { onclick: () => this._hass.callService("homeassistant", now.look?.on ? "turn_off" : "turn_on", { entity_id: first }) }, now.look?.on ? "Turn off" : "Turn on"),
            el("ha-button", { appearance: "plain", onclick: () => this._moreInfo(first) }, "Brightness and colour…")))));
    };
    await this._drawBondLive();
    ed.titleEl && (ed.titleEl.textContent = b.name);
    view.replaceChildren(live, ...hints,
      el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Members" })),
        el("p", { class: "intro", text: "Changing any of them (or its Tempo light) changes the bond. One that leaves goes back to how it was; with one member left the bond is gone." }),
        el("div", { class: "list" }, members), el("div", { class: "card-content" }, add)),
      el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Following" })), el("div", { class: "card-content" }, follow)),
      el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Changes by hand" })),
        el("p", { class: "intro", text: "Tempo tells its own changes apart from changes made with a switch, an app, voice or another automation." }),
        el("div", { class: "card-content" }, manual)));
  }
  _moreInfo(entityId) { this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true })); }

  // ---- effects
  _effectEditor(view) {
    const ed = this._editing, e = ed.item;
    const details = this._form([
      { name: "name", label: "Name", required: true, selector: { text: {} } },
      { name: "id", label: "Id", selector: { text: {} } },
      { type: "grid", name: "", schema: [
        { name: "speed", label: "Speed", helper: "2 = twice as fast, 0.5 = half.", selector: { number: { mode: "box", min: 0.1, max: 10, step: 0.1 } } },
        { name: "order", label: "Frames play", required: true, selector: { select: { mode: "dropdown", options: [{ value: "random", label: "At random" }, { value: "sequence", label: "In order" }] } } }] },
      { name: "smooth", label: "Fade between frames", selector: { boolean: {} } },
      { name: "lights", label: "Lights that get it", required: true, helper: "In a bond, lights that don't get it keep a steady light.", selector: { select: { mode: "dropdown", options: EFFECT_LIGHTS.map(([value, label]) => ({ value, label })) } } },
    ], { name: e.name, id: e.id, speed: e.speed, order: e.order, smooth: e.smooth, lights: e.lights || "auto" }, (v) => {
      if (!ed.originalId && v.name !== e.name && (!e.id || e.id === slug(e.name))) v = { ...v, id: slug(v.name) };
      Object.assign(e, v); details.data = v;
    });
    const frames = this._form([{ name: "frames", label: "Frames", selector: { object: {} } }], { frames: e.frames }, (v) => { e.frames = Array.isArray(v.frames) ? v.frames : []; });
    let tryOn = this._tryLight || "";
    const tryForm = this._form([{ name: "light", label: "Light (or a bonded one: its whole bond)", selector: { entity: { domain: ["light"] } } }], { light: tryOn }, (v) => { tryOn = this._tryLight = v.light || ""; });
    const run = async (id) => { if (!tryOn) { this._toast("Pick a light first."); return; } const r = await this.ws({ type: "tempo/effects/try", entity_id: tryOn, effect_id: id }); if (r?.ok === false) this._toast(r.problems.join(" ")); };
    view.replaceChildren(
      ...ed.problems.map((x) => this._alert("error", x)),
      el("ha-card", {}, el("div", { class: "card-header" }, ed.titleEl = el("h2", { text: ed.originalId ? e.name || "Effect" : "New effect" })), el("div", { class: "card-content" }, details)),
      el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Frames" })),
        el("p", { class: "intro", text: "Each frame: hue (0–360) or hue_step (added to the last hue, for loops), saturation (0–100), or kelvin for white; brightness in % of the light's brightness; time in seconds. Each can be a number or [min, max] for a random value. Leave out hue and kelvin to keep the light's own colour. Lights get at most one command per pace (Settings), so very short frames are stretched." }),
        el("div", { class: "card-content" }, frames)),
      el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Try it" })),
        el("p", { class: "intro", text: "Save first: this plays the saved version." }),
        el("div", { class: "card-content" }, tryForm,
          el("div", { class: "actions", style: "padding:12px 0 0;border:none" },
            el("ha-button", { onclick: () => ed.originalId ? run(ed.originalId) : this._toast("Save the effect first.") }, "Play"),
            el("ha-button", { appearance: "plain", onclick: () => run(null) }, "Stop")))));
  }

  // ---- calibration
  _openCalibration(a, b) {
    const pair = a && b && a !== b ? "/" + encodeURIComponent(a) + "/" + encodeURIComponent(b) : "";
    this._navigate("/lights/calibration" + pair, false, pair ? false : { a: a || "", b: b || "" });
  }

  // A saved point belongs to the slot (and step) it was saved in. Points saved before 3.0.1 have no slot:
  // they go to the nearest one, and to "pale" when both lights were below 95 % saturation.
  _calPoints(step) {
    const p = this._editing.pair, near = (list, v) => list.reduce((best, x) => (step === "color" || step === "curve" ? Math.min(Math.abs(x - v), 360 - Math.abs(x - v)) < Math.min(Math.abs(best - v), 360 - Math.abs(best - v)) : Math.abs(x - v) < Math.abs(best - v)) ? x : best, list[0]);
    if (step === "color" || step === "curve") {
      const kind = step === "color" ? "full" : "pale";
      return (p.color || []).map((c, i) => ({ c, i, slot: c.slot ?? near(CAL_HUES, c.a[0]), kind: c.kind || (Math.max(c.a[1], c.b[1]) >= 95 ? "full" : "pale") })).filter((x) => x.kind === kind);
    }
    const key = step === "white" ? "white" : "bright", slots = step === "white" ? CAL_WHITES : CAL_LEVELS;
    return (p[key] || []).map((c, i) => ({ c, i, slot: c.slot ?? near(slots, c.a) }));
  }

  _calibrationTargets() {
    const ed = this._editing;
    const slots = ed.step === "white" ? CAL_WHITES : ed.step === "bright" ? CAL_LEVELS : CAL_HUES;
    const slot = slots[((ed.i % slots.length) + slots.length) % slots.length];
    const hits = this._calPoints(ed.step).filter((x) => x.slot === slot);
    const hit = hits[hits.length - 1]?.c;
    const base = { slot, saved: hits.length, count: slots.length };
    if (ed.step === "color" || ed.step === "curve") {
      const s = ed.step === "color" ? 100 : 50;
      return { ...base, label: `Hue ${slot}°`, A: { hs: [slot, hit ? hit.a[1] : s] }, B: { hs: hit ? [...hit.b] : [slot, s] } };
    }
    if (ed.step === "white") return { ...base, label: `${slot} K`, A: { k: slot }, B: { k: hit ? hit.b : slot } };
    return { ...base, label: `${Math.round(slot / 2.55)} %`, A: { bri: hit ? hit.a : slot }, B: { bri: hit ? hit.b : slot } };
  }

  _calibrationEditor(view) {
    const ed = this._editing;
    const pick = this._form([{ type: "grid", name: "", schema: [
      { name: "a", label: "Light A", selector: { entity: { domain: ["light"] } } },
      { name: "b", label: "Light B", selector: { entity: { domain: ["light"] } } }] }],
    { a: ed.a, b: ed.b }, (v) => {
      if (v.a === ed.a && v.b === ed.b) return;
      if ((v.a && v.b && v.a !== v.b) || !this._picker) return this._openCalibration(v.a, v.b);
      ed.a = v.a || ""; ed.b = v.b || ""; pick.data = v;
    });
    const head = el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: "Calibrate two lights" })),
      el("p", { class: "intro", text: "Pick two lights you can see at once. While here, their bonds and effects leave them alone." }), el("div", { class: "card-content" }, pick));
    if (!ed.a || !ed.b || ed.a === ed.b) { view.replaceChildren(head); return; }
    const t = this._calibrationTargets();
    ed.A = ed.A || t.A; ed.B = ed.B || t.B;
    const look = (x) => x.hs ? { hs_color: x.hs, brightness: 200 } : x.k ? { color_temp_kelvin: x.k, brightness: 200 } : { brightness: x.bri, color_temp_kelvin: 4000 };
    const show = (which) => this.ws({ type: "tempo/calibration/show", entity_id: which === "A" ? ed.a : ed.b, look: look(ed[which]) });
    const sliders = (which) => {
      const x = ed[which];
      const locked = which === "A";  // A stays on the slot; only its saturation or brightness can go down
      const schema = x.hs ? [
        ...(locked ? [] : [{ name: "h", label: "Hue", selector: { number: { mode: "slider", min: 0, max: 359, step: 1 } } }]),
        { name: "s", label: "Saturation", selector: { number: { mode: "slider", min: 1, max: 100, step: 1 } } }]
        : x.k ? (locked ? [] : [{ name: "k", label: "White (kelvin)", selector: { number: { mode: "slider", min: 1800, max: 6800, step: 50 } } }])
        : [{ name: "bri", label: "Brightness", selector: { number: { mode: "slider", min: 1, max: 255, step: 1 } } }];
      const data = x.hs ? { h: x.hs[0], s: x.hs[1] } : x.k ? { k: x.k } : { bri: x.bri };
      const f = this._form(schema, data, (v) => { f.data = v; ed[which] = x.hs ? { hs: [locked ? x.hs[0] : v.h, v.s] } : x.k ? { k: locked ? x.k : v.k } : { bri: v.bri }; show(which); });
      const note = locked ? el("p", { class: "hint", text: x.hs ? `Hue fixed at ${x.hs[0]}°. Lower its saturation only if A is the more vivid one.` : x.k ? `Fixed at ${x.k} K.` : "Lower it only if A is the brighter one." }) : null;
      return el("div", { class: "cal-side" }, el("h3", { text: `${which}: ${this._name(which === "A" ? ed.a : ed.b)}` }), note, schema.length ? f : null);
    };
    const steps = [["color", "Colours"], ["curve", "Pale colours"], ["white", "Whites"], ["bright", "Brightness"]];
    const store = async () => {
      const p = ed.pair;
      await this.ws({ type: "tempo/calibration/save", pair: { a: ed.a, b: ed.b, color: p.color || [], bright: p.bright || [], white: p.white || [] } });
    };
    const save = async () => {
      const p = ed.pair, mine = new Set(this._calPoints(ed.step).filter((x) => x.slot === t.slot).map((x) => x.i));
      if (ed.step === "color" || ed.step === "curve") {
        p.color = (p.color || []).filter((_, i) => !mine.has(i));
        p.color.push({ a: [...ed.A.hs], b: [...ed.B.hs], slot: t.slot, kind: ed.step === "color" ? "full" : "pale" });
      } else {
        const key = ed.step === "white" ? "white" : "bright";
        p[key] = (p[key] || []).filter((_, i) => !mine.has(i));
        p[key].push(ed.step === "white" ? { a: ed.A.k, b: ed.B.k, slot: t.slot } : { a: ed.A.bri, b: ed.B.bri, slot: t.slot });
      }
      await store();
      this._toast(`Saved ${t.label}.`);
      ed.i += 1; ed.A = ed.B = null; this._renderBody();
    };
    const remove = async (step, i) => {
      const key = step === "white" ? "white" : step === "bright" ? "bright" : "color";
      ed.pair[key] = (ed.pair[key] || []).filter((_, j) => j !== i);
      await store(); ed.A = ed.B = null; this._renderBody();
    };
    const fmt = (step, x) => step === "white" ? `${x.slot} K: A ${x.c.a} K = B ${x.c.b} K` : step === "bright" ? `${Math.round(x.slot / 2.55)} %: A ${x.c.a} = B ${x.c.b}`
      : `${x.slot}°: A ${x.c.a[0]}° ${x.c.a[1]} % = B ${x.c.b[0]}° ${x.c.b[1]} %`;
    const points = this._calPoints(ed.step).sort((x, y) => x.slot - y.slot);
    const dupes = new Set(points.map((x) => x.slot).filter((v, i, all) => all.indexOf(v) !== i));
    const list = el("ha-card", {}, el("div", { class: "card-header" }, el("h2", { text: `Saved points (${new Set(points.map((x) => x.slot)).size} of ${t.count})` })),
      dupes.size ? el("p", { class: "intro", text: "Some slots have more than one point (saved before 3.0.1, when A's hue could move). Saving that slot again keeps only the new one; or delete the wrong one here." }) : null,
      points.length ? el("div", { class: "list" }, points.map((x) => this._item({ icon: MDI.calibrate, head: fmt(ed.step, x), sub: dupes.has(x.slot) ? "same slot as another point" : "", onclick: () => go(ed.step, (ed.step === "white" ? CAL_WHITES : ed.step === "bright" ? CAL_LEVELS : CAL_HUES).indexOf(x.slot)),
        end: el("ha-icon-button", { ".path": MDI.delete, ".label": "Delete", title: "Delete", onclick: () => remove(ed.step, x.i) }) }))) : el("div", { class: "empty", text: "None in this step yet." }));
    const go = (step, i) => { ed.step = step; ed.i = i; ed.A = ed.B = null; this._renderBody(); };
    const help = {
      color: "Both show this colour at full saturation. Turn B's hue until the colours match. Then lower the saturation of the more vivid one (B, or A if A is stronger) until both look equally strong. One direction is enough: Tempo uses it both ways.",
      curve: "Both at half saturation (do a few hues). Move B's saturation until it looks as pale as A. Bulbs that only get colourful near the top need this.",
      white: "Move B's white until it matches A's tone.",
      bright: "Move B's brightness until it looks as bright as A.",
    }[ed.step];
    const card = el("ha-card", {},
      el("div", { class: "card-header" }, el("h2", { text: `${steps.find(([s]) => s === ed.step)[1]}: ${t.label}${t.saved ? " (saved)" : ""}` })),
      el("div", { class: "chips", style: "padding:0 16px 8px" }, steps.map(([s, label]) => el("button", { class: `chip${s === ed.step ? " on" : ""}`, onclick: () => go(s, 0) }, label))),
      el("p", { class: "intro", text: help }),
      el("div", { class: "card-content cal" }, sliders("A"), sliders("B")),
      el("div", { class: "actions" },
        el("ha-button", { appearance: "plain", onclick: () => go(ed.step, (ed.i + t.count - 1) % t.count) }, "Previous"),
        el("ha-button", { appearance: "plain", onclick: () => go(ed.step, ed.i + 1) }, "Skip"),
        el("ha-button", { onclick: save }, "They match: save")));
    show("A"); show("B");
    view.replaceChildren(head, card, list);
  }
}
defineOnce("tempo-panel", TempoPanel, "tempo-reloaded");
