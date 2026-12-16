{ const call = connector.call, json = t => { try { const x = typeof t === "string" ? JSON.parse(t) : t; return typeof x === "object" ? x : null; } catch {} }, inner = d => (d && Object.keys(d).join() === "result" ? json(d.result) : null); connector.call = async (tool, input) => { const r = await call(tool, input), d = inner(r.data) ?? json(r.text) ?? (r.text[0] === "{" ? json("[" + r.text.replace(/\}\s*\n\{/g, "},{") + "]") : null) ?? r.data; return { text: r.text, data: d?.result === null && Object.keys(d).length === 1 ? null : inner(d) ?? d }; }; }

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
// IngestPro palette (App.axaml / DesignStyles.axaml): deep teal on warm cream, one burnt-orange accent, flat.
const GROUND = { light: "#F7F4EB", dark: "#021819" }, CARD = { light: "#FFFFFF", dark: "#022022" }, INK = { light: "#021819", dark: "#F7F4EB" };
const GRAY = { light: "#3F4A47", dark: "#B8CCCB" }, MUTED = { light: "#6B6560", dark: "#8FAEAD" }, TEAL = { light: "#075055", dark: "#7FC4C7" };
const LINE = { light: "#E6E0D4", dark: "#0E3A3E" }, CTA = "#C44604";
const OK = { light: "#0B7A57", dark: "#4FC08D" }, ERR = { light: "#C44604", dark: "#F08A5D" };

const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 15, o = {}) => t(s, font, "regular", { color: GRAY, ...o });
const pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
const main = (label, action, args, o = {}) => Button({ action, args }, pill(label, "#FFFFFF", { height: 40, padding: { horizontal: 16 }, background: CTA, cornerRadius: 8, ...o }));
const quiet = (label, action, args, o = {}) => Button({ action, args }, pill(label, TEAL, { height: 32, padding: { horizontal: 12 }, background: CARD, cornerRadius: 8, border: { color: LINE, width: 1 }, ...o }));
const round = (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, weight: "semibold", color: TEAL, width: 32, height: 32, ...o }));
const hero = (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "semibold", { color: GRAY }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o }));
const root = { containerBackground: { linear: [GROUND, GROUND] }, tint: TEAL, color: INK, lineGap: 3, padding: 4, ...FULL };

const HOST = "https://staff.thegradstack.com/", EVERY = 30, LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const str = v => (typeof v === "string" ? v : "");
const num = v => (typeof v === "number" && isFinite(v) ? v : 0);
const photos = (n, locale) => (n >= 10000 ? (Math.round(n / 100) / 10) + "K" : new Intl.NumberFormat(locale).format(n));
const first = n => n.trim().split(/\s+/)[0] || n;
// Only a failed upload or failed photos are issues. "failed_to_poll" means the server count was not checked afterwards: the upload itself went through.
const BROKEN = /^(failed|error|errored|aborted|cancelled|canceled)$/i;
const tone = u => (u.bad ? ERR : OK);
const glyph = u => (u.bad ? "x-circle" : "check-circle");

const read = async (ctx, tool, input) => { const s = ctx.state; if (s.byTap && !ctx.isTap) return null; if (s.tapUntil > ctx.now) input = s.tapInput; try { const r = await connector.call(tool, input); if (s.tapInput && !s.tapUntil) s.byTap = s.tapInput = null; s.tapUntil = 0; return s.byTap && !r.text && !r.data ? null : r; } catch (e) { if (e.confirm) { s.tapUntil = ctx.now + 20000; s.tapInput = input; } else if (!e.message.endsWith("only in an action, after a tap")) throw e; s.byTap = true; return null; } };

const rowsOf = r => {
  const d = r.data;
  if (d === null && r.text) throw new Error("recent_uploads gave text, not JSON");
  const all = d && JSON.stringify(d) === "{}" ? [] : d && d.uploads;
  if (!Array.isArray(all)) throw new Error("recent_uploads gave another shape");
  return all.filter(u => u && u.session_id).map(u => {
    const n = num(u.photos_total), lost = num(u.photos_failed), url = str(u.upload_url), log = str(u.log_url), st = str(u.status);
    const broken = BROKEN.test(st), bad = broken || lost > 0;
    return { id: String(u.session_id), who: str(u.photographer) || "Unknown", ev: str(u.event) || ("Event " + str(u.eios_event_number)), no: str(u.eios_event_number),
      n, st: lost > 0 ? lost + " failed" : broken ? (str(u.status_label) || "Failed") : "Uploaded", bad,
      url: url.startsWith(HOST) ? url : "", log: log.startsWith(HOST) ? log : "" };
  });
};

widget = {
  layout: 2,
  initialState: { rows: [], at: 0, byTap: null, tapUntil: 0, tapInput: null },
  refreshMinutes: EVERY,
  async load(ctx) {
    const r = await read(ctx, "recent_uploads", { limit: 20 });
    if (!r) return;
    ctx.state.rows = rowsOf(r).slice(0, 20);
    ctx.state.at = ctx.now;
  },
  timeline(ctx) {
    const s = ctx.state;
    return s.tapUntil > ctx.now ? [{ at: s.tapUntil, state: {} }] : [];
  },
  leftOut: { small: ["refresh"] },
  actions: {
    async refresh(ctx) { ctx.isTap = true; return widget.load(ctx); },
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, list = s.rows ?? [], small = f === "small", wide = f === "extraWide";
    const bad = list.filter(u => u.bad).length, total = list.reduce((a, u) => a + u.n, 0);
    const stale = !!s.at && (s.byTap || ctx.now - s.at > 2 * EVERY * 60000);
    const failed = !!ctx.loadError && ctx.now - s.at > EVERY * 60000;
    const tapping = s.tapUntil > ctx.now;
    const again = s.byTap
      ? (tapping ? main("Tap again", "refresh", null, { height: 32, width: 92, padding: 0, font: 13 }) : quiet("Load", "refresh", null, { icon: "arrow-clockwise", height: 32, width: 92, padding: 0, font: 13 }))
      : round("arrow-clockwise", "Refresh", "refresh", null, { frameAlign: "trailing" });
    const room = s.byTap ? 96 : 36;

    // Empty states: not loaded, failed, nothing there
    if (!list.length) {
      const [big, note, icon] = failed ? ["No uploads now", "Not loaded", "cloud-slash"] : s.byTap && !s.at ? ["Uploads", "Not loaded yet", "upload-simple"] : !s.at ? ["Opening", "One moment", "upload-simple"] : ["No uploads", "None yet", "check-circle"];
      return VStack({ ...root, align: "leading", spacing: 8 },
        s.byTap ? null : HStack({ ...LEFT }, Icon(icon, { font: small ? 28 : 34, style: "duotone", color: TEAL, fill: LINE, label: note }), Spacer(), small ? null : again),
        Spacer({ minLength: 0 }),
        hero(note, big, small ? 17 : 28, { lineLimit: 2 }),
        s.byTap ? (tapping ? main("Tap again", "refresh", null, { height: 36 }) : main("Load", "refresh", null, { height: 36, icon: "arrow-clockwise" })) : null);
    }

    const mark = u => Icon(glyph(u), { font: 17, style: "fill", color: tone(u), label: u.bad ? "Failed" : "Uploaded" });
    const chip = u => t(photos(u.n, ctx.locale), 13, "bold", { color: TEAL, monospacedDigit: true, background: CARD, border: { color: LINE, width: 1 }, clip: "capsule", width: 60, height: 24, textAlign: "center" });
    const logKey = (o = {}) => HStack({ spacing: 4, height: 32, ...o }, Icon("file-text", { font: 17, weight: "semibold", color: TEAL }), t("Log", 13, "semibold", { color: TEAL }));
    // Right column: the photo count, and under it a Log link that opens the upload's log report
    const side = u => {
      const col = VStack({ align: "trailing", spacing: 2, width: 72, frameAlign: "trailing" }, chip(u), u.log ? logKey() : null);
      return u.log ? Link(u.log, col) : col;
    };
    const row = (u, rh) => {
      const title = t(u.ev, 13, small ? "regular" : "semibold", { lineLimit: 2, textAlign: "leading", minHeight: small ? 32 : 0, frameAlign: "topLeading", maxWidth: "infinity" });
      const word = t(u.st, 13, "semibold", { color: tone(u), lineLimit: small ? 2 : 1, textAlign: "leading", fixedSize: !small });
      if (small && s.byTap) { const line = HStack({ spacing: 6, align: "top", height: rh, frameAlign: "topLeading", ...LEFT }, mark(u), title); return u.url ? Link(u.url, line) : line; }
      if (small) {
        const state = HStack({ spacing: 6, align: "top", ...LEFT }, mark(u), t(u.st, 13, "semibold", { color: tone(u), lineLimit: 2, textAlign: "leading", ...LEFT }));
        return VStack({ align: "leading", spacing: 4, height: rh, frameAlign: "topLeading", ...LEFT }, u.url ? Link(u.url, title) : title, state);
      }
      const state = HStack({ spacing: 6, ...LEFT }, mark(u), word, second("· " + first(u.who), 13, { privacy: true, ...LEFT }));
      const body = VStack({ align: "leading", spacing: 4, height: rh, ...LEFT }, title, state);
      return HStack({ spacing: 10, height: rh, ...LEFT }, u.url ? Link(u.url, body) : body, side(u));
    };
    const headTitle = bad ? bad + " failed" : small ? "Uploads" : count(list.length, "upload");
    const age = Text({ date: s.at, style: "relative" }, { font: 13, color: MUTED, lineLimit: 1, ...LEFT });
    const head = Header({ height: 32, padding: { trailing: small ? 0 : room } }, stale && !small ? age : t(headTitle, small ? 15 : 17, "bold", { contentTransition: "numericText", ...LEFT }));

    const listOf = (h, rowMin) => {
      const n = Math.max(1, Math.floor((h - 32) / rowMin)), rh = Math.floor((h - 32) / n);
      return List({ id: "uploads", spacing: 0 }, head, list.map(u => row(u, rh)));
    };
    const withRefresh = (node, h) => small ? node : ZStack({ align: "topTrailing", height: h, ...LEFT }, node, HStack({ height: 32 }, again));

    if (small && s.byTap) return VStack({ ...root, spacing: 8 },
      HStack({ spacing: 8, height: 32, ...LEFT }, tapping ? again : round("arrow-clockwise", "Load", "refresh", null, { frameAlign: "leading" }), tapping ? null : age),
      List({ id: "uploads", spacing: 0 }, list.map(u => row(u, 58))));
    if (small || f === "medium") return VStack({ ...root, spacing: 0 }, withRefresh(listOf(122, 90), 122));
    if (f === "large") return VStack({ ...root, spacing: 0 }, withRefresh(listOf(318, 70), 318));

    const chartOf = h => Chart({ type: "bar", data: list.slice(0, 10).reverse().map(u => ({ x: u.no || u.id.slice(0, 4), y: u.n, color: tone(u) })), barRadius: 4, axisColor: MUTED, yAxis: false, height: h, maxWidth: "infinity", privacy: true });
    const caption = second(photos(total, ctx.locale) + " photos uploaded", 13);

    if (wide) return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 8, ...LEFT, maxHeight: "infinity" }, t("Photos by event", 17, "bold", { height: 32 }), caption, Spacer({ minLength: 0 }), chartOf(220)),
      VStack({ spacing: 0, ...LEFT }, withRefresh(listOf(318, 70), 318)));

    return VStack({ ...root, align: "leading", spacing: 12 },
      VStack({ align: "leading", spacing: 6, ...LEFT }, caption, chartOf(80)),
      withRefresh(listOf(514 - 102 - 12, 70), 514 - 102 - 12));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = ctx.state, rows = s.rows ?? [], bad = rows.filter(u => u.bad).length;
      return VStack({ spacing: 0 }, Icon(bad ? "x-circle" : "upload-simple", { font: 16, label: bad ? "Failed uploads" : "Uploads" }), Text(!s.at ? "–" : String(bad ? bad : rows.length), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const s = ctx.state, rows = s.rows ?? [], bad = rows.filter(u => u.bad).length, u = rows[0];
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text("Uploads", { font: 15, weight: "semibold" }),
        Text(!s.at ? "Not loaded yet" : bad ? count(bad, "failed", "failed") : "All uploaded", { font: 15, lineLimit: 1, minScale: 0.6 }),
        u ? Text(first(u.who) + " · " + photos(u.n, ctx.locale) + " photos", { font: 15, color: "secondary", lineLimit: 1, privacy: true }) : null); },
    inline: ctx => { const s = ctx.state, rows = s.rows ?? [], bad = rows.filter(u => u.bad).length;
      return Text(!s.at ? "Uploads" : bad ? "Uploads: " + bad + " failed" : "Uploads all through"); },
  },
};
