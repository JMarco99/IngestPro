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
const KEEP = 25, ASK = 30;   // ask for 30, keep the newest 25 (the widget's tree has room for 25 rows)
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const str = v => (typeof v === "string" ? v : "");
const num = v => (typeof v === "number" && isFinite(v) ? v : 0);
const photos = (n, locale) => (n >= 10000 ? (Math.round(n / 100) / 10) + "K" : new Intl.NumberFormat(locale).format(n));
const first = n => n.trim().split(/\s+/)[0] || n;
// Issues: failed photos, or a status that names a failure ("complete_with_failures", "stalled").
// "failed_to_poll" means the server count was not checked afterwards: the upload itself went through.
const OK_STATUS = /^(failed_to_poll|complete|completed|done|success|succeeded|uploaded|finished)$/i;
const BROKEN = /fail|error|stall|abort|cancel|incomplete|partial|timeout|timed_out/i;
const SHORT = { complete_with_failures: "Had failures", stalled: "Stalled" };
const tone = u => (u.bad ? ERR : OK);
const glyph = u => (u.bad ? "x-circle" : "check-circle");

// The range filter: rolling windows back from now (past hour, past 24 hours, past 30 days).
const HOUR = 3600000;
const SPANS = { hour: { ms: HOUR, word: "hour", short: "1h" }, day: { ms: 24 * HOUR, word: "day", short: "24h" }, month: { ms: 30 * 24 * HOUR, word: "month", short: "30d" } };
const ORDER = ["hour", "day", "month"];
const view = ctx => {
  const s = ctx.state, all = s.uploads ?? [], key = SPANS[s.span] ? s.span : "day", span = SPANS[key];
  const shown = all.filter(u => u.at && ctx.now - u.at < span.ms);
  // The oldest kept upload is inside the span and more were left out: the true count may be higher
  const plus = s.extra && shown.length > 0 && shown.length === all.length ? "+" : "";
  const bad = shown.filter(u => u.bad).length;
  return { all, key, span, shown, bad, n: shown.length + plus };
};

const read = async (ctx, tool, input) => { const s = ctx.state; if (s.byTap && !ctx.isTap) return null; if (s.tapUntil > ctx.now) input = s.tapInput; try { const r = await connector.call(tool, input); if (s.tapInput && !s.tapUntil) s.byTap = s.tapInput = null; s.tapUntil = 0; return s.byTap && !r.text && !r.data ? null : r; } catch (e) { if (e.confirm) { s.tapUntil = ctx.now + 20000; s.tapInput = input; } else if (!e.message.endsWith("only in an action, after a tap")) throw e; s.byTap = true; return null; } };

const rowsOf = r => {
  const d = r.data;
  if (d === null && r.text) throw new Error("recent_uploads gave text, not JSON");
  const all = d && JSON.stringify(d) === "{}" ? [] : d && d.uploads;
  if (!Array.isArray(all)) throw new Error("recent_uploads gave another shape");
  return all.filter(u => u && u.session_id).map(u => {
    const n = num(u.photos_total), lost = num(u.photos_failed), url = str(u.upload_url), log = str(u.log_url), st = str(u.status);
    const broken = !OK_STATUS.test(st) && BROKEN.test(st), bad = broken || lost > 0;
    return { id: String(u.session_id), num: str(u.eios_event_number), who: str(u.photographer) || "Unknown", ev: str(u.event) || ("Event " + str(u.eios_event_number)),
      n, st: lost > 0 ? lost + " failed" : broken ? (SHORT[st.toLowerCase()] || str(u.status_label) || "Failed") : "Uploaded", bad,
      at: Date.parse(str(u.finished_at) || str(u.started_at)) || 0,
      url: url.startsWith(HOST) ? url : "", log: log.startsWith(HOST) ? log : "" };
  }).sort((a, b) => b.at - a.at);
};

widget = {
  layout: 2,
  initialState: { uploads: [], extra: false, span: "day", loadedAt: 0, byTap: null, tapUntil: 0, tapInput: null },
  refreshMinutes: EVERY,
  async load(ctx) {
    const r = await read(ctx, "recent_uploads", { limit: ASK });
    if (!r) return;
    const rows = rowsOf(r);
    ctx.state.uploads = rows.slice(0, KEEP);
    ctx.state.extra = rows.length > KEEP;
    ctx.state.loadedAt = ctx.now;
  },
  // A row leaves the span when it gets too old: a picture at each such moment, the next few
  timeline(ctx) {
    const s = ctx.state, v = view(ctx), out = [];
    if (s.tapUntil > ctx.now) out.push({ at: s.tapUntil, state: {} });
    for (const u of v.shown) { const end = u.at + v.span.ms + 1000; if (end > ctx.now && end - ctx.now < 24 * HOUR) out.push({ at: end, state: {} }); }
    return out.sort((a, b) => a.at - b.at).slice(0, 8);
  },
  leftOut: { small: ["refresh", "setSpan"] },
  actions: {
    async refresh(ctx) { ctx.isTap = true; return widget.load(ctx); },
    async setSpan(ctx, a) { if (SPANS[a?.to]) ctx.state.span = a.to; },
  },
  render(ctx) {
    const f = ctx.family, s = ctx.state, small = f === "small", wide = f === "extraWide", large = f === "large";
    // Small has no room for the filter: it pages through all recent uploads
    const v = view(ctx), list = small ? v.all : v.shown, total = list.reduce((a, u) => a + u.n, 0);
    const stale = !!s.loadedAt && (s.byTap || ctx.now - s.loadedAt > 2 * EVERY * 60000);
    const failed = !!ctx.loadError && ctx.now - s.loadedAt > EVERY * 60000;
    const tapping = s.tapUntil > ctx.now;
    const again = s.byTap
      ? (tapping ? main("Tap again", "refresh", null, { height: 32, width: 92, padding: 0, font: 13 }) : quiet("Load", "refresh", null, { icon: "arrow-clockwise", height: 32, width: 92, padding: 0, font: 13 }))
      : round("arrow-clockwise", "Refresh", "refresh", null, { frameAlign: "trailing" });
    const room = s.byTap ? 96 : 36;

    // Nothing loaded at all: not loaded, failed, nothing there
    if (!v.all.length) {
      const [big, note, icon] = failed ? ["No uploads now", "Not loaded", "cloud-slash"] : s.byTap && !s.loadedAt ? ["Uploads", "Not loaded yet", "upload-simple"] : !s.loadedAt ? ["Opening", "One moment", "upload-simple"] : ["No uploads", "None yet", "check-circle"];
      return VStack({ ...root, align: "leading", spacing: 8 },
        s.byTap ? null : HStack({ ...LEFT }, Icon(icon, { font: small ? 28 : 34, style: "duotone", color: TEAL, fill: LINE, label: note }), Spacer(), small ? null : again),
        Spacer({ minLength: 0 }),
        hero(note, big, small ? 17 : 28, { lineLimit: 2 }),
        s.byTap ? (tapping ? main("Tap again", "refresh", null, { height: 36 }) : main("Load", "refresh", null, { height: 36, icon: "arrow-clockwise" })) : null);
    }

    // The range filter: 3 segments in a fixed place, the chosen one filled in teal
    // Small and medium have short names (1h, 24h, 30d); the larger sizes spell them out
    const shortNames = small || f === "medium";
    const NAMES = shortNames ? { hour: "1h", day: "24h", month: "30d" } : { hour: "Hour", day: "Day", month: "Month" };
    const SAY = { hour: ["Past hour", "Past hour, selected"], day: ["Past day", "Past day, selected"], month: ["Past month", "Past month, selected"] };
    const seg = k => { const on = k === v.key;
      return Button({ action: "setSpan", args: { to: k }, label: SAY[k][on ? 1 : 0] }, t(NAMES[k], 13, on ? "bold" : "semibold", { color: on ? GROUND : TEAL, width: shortNames ? 44 : 64, height: 32, textAlign: "center", background: on ? TEAL : CARD, border: { color: on ? TEAL : LINE, width: 1 }, cornerRadius: 8 })); };
    const segs = HStack({ spacing: 4, height: 32, ...LEFT }, ORDER.map(seg));
    const age = Text({ date: s.loadedAt, style: "relative" }, { font: 13, color: MUTED, lineLimit: 1, fixedSize: true });
    const corner = HStack({ height: 32 }, again);
    const withCorner = (node, h) => small ? node : ZStack({ align: "topTrailing", height: h, ...LEFT }, node, corner);
    const tally = (v.bad ? v.bad + " failed of " + v.n : count(v.n, "upload")) + " in the past " + v.span.word;
    const sumText = t(tally, 17, "bold", { contentTransition: "numericText", minScale: 0.8, height: 28, ...LEFT });
    const sum = stale ? HStack({ spacing: 8, height: 28, ...LEFT }, sumText, age) : sumText;
    const segLine = h => HStack({ spacing: 8, height: 32, ...LEFT }, segs, Spacer({ minLength: 0 }), h ? again : null);

    const mark = u => Icon(glyph(u), { font: 17, style: "fill", color: tone(u), label: u.bad ? "Failed" : "Uploaded" });
    const chip = u => t(photos(u.n, ctx.locale), 13, "bold", { color: TEAL, monospacedDigit: true, background: CARD, border: { color: LINE, width: 1 }, clip: "capsule", width: 60, height: 24, textAlign: "center" });
    const logKey = () => HStack({ spacing: 4, height: 32 }, Icon("file-text", { font: 17, weight: "semibold", color: TEAL }), t("Log", 13, "semibold", { color: TEAL }));
    // Right column: the photo count, and under it a Log link that opens the upload's log report
    const side = u => {
      const col = VStack({ align: "trailing", spacing: 2, width: 72, frameAlign: "trailing" }, chip(u), u.log ? logKey() : null);
      return u.log ? Link(u.log, col) : col;
    };
    const row = (u, rh) => {
      const title = t(!small && u.num ? "#" + u.num + " · " + u.ev : u.ev, 13, small ? "regular" : "semibold", { lineLimit: 2, textAlign: "leading", frameAlign: "topLeading", maxWidth: "infinity" });
      if (small && s.byTap) return HStack({ spacing: 6, align: "top", height: rh, frameAlign: "topLeading", ...LEFT }, mark(u), title);
      if (small) return VStack({ align: "leading", spacing: 4, height: rh, frameAlign: "topLeading", ...LEFT }, title,
        HStack({ spacing: 6, align: "top", ...LEFT }, mark(u), t(u.st, 13, "semibold", { color: tone(u), lineLimit: 2, textAlign: "leading", ...LEFT })));
      const state = HStack({ spacing: 6, ...LEFT }, mark(u), t(u.st, 13, "semibold", { color: tone(u), fixedSize: true }), second("· " + first(u.who), 13, { privacy: true, ...LEFT }));
      const body = VStack({ align: "leading", spacing: 4, height: rh, ...LEFT }, title, state);
      return HStack({ spacing: 10, height: rh, ...LEFT }, u.url ? Link(u.url, body) : body, side(u));
    };

    // Loaded, but nothing in this span: the segments in their place, and the latest upload before it
    if (!small && !list.length) {
      const note = second("No uploads in the past " + v.span.word, 13, { lineLimit: 2, textAlign: "leading", ...LEFT });
      if (f === "medium") return VStack({ ...root, align: "leading", spacing: 12 }, segLine(true), Spacer({ minLength: 0 }),
        HStack({ spacing: 12, ...LEFT }, Icon("calendar-blank", { font: 28, style: "duotone", color: TEAL, fill: LINE }), note), Spacer({ minLength: 0 }));
      // The newest uploads before the span, as many as fit, so the room is not empty
      const latest = k => VStack({ align: "leading", spacing: 0, ...LEFT }, t("Latest uploads", 15, "semibold", { color: GRAY, height: 32, ...LEFT }), v.all.slice(0, k).map(u => row(u, 60)));
      if (large) return VStack({ ...root, align: "leading", spacing: 8 }, sum, note, latest(3), Spacer({ minLength: 0 }), segLine(false));
      if (wide) return HStack({ ...root, spacing: 32, align: "top" },
        VStack({ align: "leading", spacing: 8, ...LEFT, maxHeight: "infinity" }, segLine(false), sum, note, Spacer({ minLength: 0 }), Icon("calendar-blank", { font: 48, style: "duotone", color: TEAL, fill: LINE })),
        withCorner(VStack({ spacing: 0, ...LEFT, maxHeight: "infinity" }, latest(4), Spacer({ minLength: 0 })), 318));
      return VStack({ ...root, align: "leading", spacing: 12 }, withCorner(segLine(false), 32), sum, note, latest(6), Spacer({ minLength: 0 }));
    }
    // Small: the count leads; medium and large: the segments lead the List's header line; the 2 largest: the segments on top
    const allBad = v.all.filter(u => u.bad).length;
    const smallHead = t(allBad ? allBad + " failed" : "Uploads", 15, "bold", { minScale: 0.8, contentTransition: "numericText", ...LEFT });
    const headOf = node => Header({ height: 32, padding: { trailing: small ? 0 : room } }, node);
    const ageHead = Text({ date: s.loadedAt, style: "relative" }, { font: 13, color: MUTED, lineLimit: 1, ...LEFT });
    const countHead = t(v.bad ? v.bad + " failed of " + v.n : count(v.n, "upload"), 17, "bold", { minScale: 0.8, contentTransition: "numericText", ...LEFT });
    const listOf = (h, rowMin, top, pad = true) => {
      const n = Math.max(1, Math.floor((h - 32) / rowMin)), rh = Math.floor((h - 32) / n);
      // A short span in the large sizes: its rows, then the newest uploads before it, so the room is not empty
      if ((large || wide || f === "extraLarge") && list.length < n) {
        const older = v.all.filter(u => !list.includes(u)), k = Math.max(0, Math.floor((h - 32 - list.length * rowMin - 24) / 60));
        return VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" },
          HStack({ height: 32, padding: { trailing: pad ? room : 0 }, ...LEFT }, top),
          list.map(u => row(u, rowMin)),
          k && older.length ? t("Earlier", 15, "semibold", { color: GRAY, height: 24, ...LEFT }) : null,
          older.slice(0, k).map(u => row(u, 60)));
      }
      return List({ id: "uploads", spacing: 0 }, Header({ height: 32, padding: { trailing: pad && !small ? room : 0 } }, top), list.map(u => row(u, rh)));
    };

    if (small && s.byTap) return VStack({ ...root, spacing: 8 },
      HStack({ spacing: 8, height: 32, ...LEFT }, tapping ? again : round("arrow-clockwise", "Load", "refresh", null, { frameAlign: "leading" }), tapping ? null : Text({ date: s.loadedAt, style: "relative" }, { font: 13, color: MUTED, lineLimit: 1, ...LEFT })),
      List({ id: "uploads", spacing: 0 }, list.map(u => row(u, 58))));
    if (small) return VStack({ ...root, spacing: 0 }, listOf(122, 90, smallHead));
    // Medium: the segments lead the header line; when the data is old, its age stands there instead
    if (f === "medium") return VStack({ ...root, spacing: 0 }, withCorner(listOf(122, 90, stale ? ageHead : segs), 122));
    // Large: the count leads the header line, the segments stand at the bottom
    if (large) return VStack({ ...root, spacing: 8 }, withCorner(listOf(318 - 40, 70, stale ? ageHead : countHead), 318 - 40), segLine(false));

    // Bars: photos per upload in the span, oldest at the left. No labels under them: the rows name the events
    const chartOf = h => Chart({ type: "bar", data: list.slice(0, 12).reverse().map((u, i) => ({ x: String(i + 1), y: u.n, color: tone(u) })), barRadius: 4, xAxis: false, yAxis: false, height: h, maxWidth: "infinity", privacy: true });
    const caption = second(photos(total, ctx.locale) + " photos", 15, { ...LEFT });

    if (wide) return HStack({ ...root, spacing: 32, align: "top" },
      VStack({ align: "leading", spacing: 8, ...LEFT, maxHeight: "infinity" }, segLine(false), sum, second("Photos per upload, oldest at the left", 13, LEFT), Spacer({ minLength: 0 }), chartOf(200)),
      VStack({ spacing: 0, ...LEFT }, withCorner(listOf(318, 70, caption), 318)));

    return VStack({ ...root, align: "leading", spacing: 12 },
      withCorner(segLine(false), 32), sum,
      chartOf(80),
      listOf(514 - 176, 70, caption, false));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = ctx.state, v = view(ctx);
      return VStack({ spacing: 0 }, Icon(v.bad ? "x-circle" : "upload-simple", { font: 16, label: v.bad ? "Failed uploads" : "Uploads" }), Text(!s.loadedAt ? "–" : String(v.bad ? v.bad : v.n), { font: 20, weight: "bold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const s = ctx.state, v = view(ctx), u = v.shown[0];
      return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
        Text("Uploads, past " + v.span.word, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 }),
        Text(!s.loadedAt ? "Not loaded yet" : v.bad ? v.bad + " failed of " + v.n : v.n ? v.n + " all uploaded" : "None", { font: 15, lineLimit: 1, minScale: 0.6 }),
        u ? Text(first(u.who) + " · " + photos(u.n, ctx.locale) + " photos", { font: 15, color: "secondary", lineLimit: 1, privacy: true }) : null); },
    inline: ctx => { const s = ctx.state, v = view(ctx);
      return Text(!s.loadedAt ? "Uploads" : v.bad ? "Uploads: " + v.bad + " failed" : "Uploads: " + v.n + " / " + v.span.short); },
  },
};
