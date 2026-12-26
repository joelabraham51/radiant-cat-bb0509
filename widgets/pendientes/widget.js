const M = Modifier, P = ColorProvider;
const K = { ground: P("#FFFFFF", "#1C1C1E"), ink: P("#1C1C1E", "#FFFFFF"), soft: P("#636368", "#AEAEB4"), accent: P("#C2410C", "#FF9F0A"), onAccent: P("#FFFFFF", "#2A1600"), box: P("#F2F2F7", "#2C2C2E"), ring: P("#8E8E96", "#85858C") };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const disc = (icon, says, onClick, size = 40, enabled = true) => FilledIconButton(M.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: K.onAccent, contentColor: K.accent }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const tick = (done, says) => Box((done ? M.size(22).background(K.accent, CircleShape) : M.size(22).border(2, K.ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: K.onAccent, bold: true }) : null);
const strip = (counts, d, w, big) => { const c = Math.min(big ? 40 : 28, Math.floor(w / 7) - 4);   // this week, Monday first
  return Row(M.fillMaxWidth().semantics({ contentDescription: weekOf(d, 1).reduce((sum, day) => sum + (counts[day] ?? 0), 0) + " hechos esta semana" }), { horizontalArrangement: Arrangement.SpaceBetween }, weekOf(d, 1).map((day, i) => { const v = counts[day] ?? 0, now = day === d;
    return Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, say("LMXJVSD"[i], 13, now ? FontWeight.Bold : FontWeight.Normal, now ? K.accent : K.soft),
      Box((now && !v ? M.size(c).border(2, K.accent, CircleShape) : M.size(c).background(v ? K.accent : K.box, CircleShape)), { contentAlignment: Alignment.Center }, v && c >= 24 ? say(v > 99 ? "99" : v, 13, FontWeight.Bold, K.onAccent) : null)); })); };
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const isFull = s => s.items.length >= 80 || unescape(encodeURIComponent(JSON.stringify(s))).length > 60000;

widget = {
  initialState: { items: [], next: 1, log: {} },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now, 2); },
  actions: {
    add(ctx, a) {
      const s = ctx.state, text = a.text.trim();
      if (!text || isFull(s)) throw new Error("full");
      s.items = [{ id: s.next++, text, done: false }, ...s.items];
    },
    toggle(ctx, a) {
      const s = ctx.state, it = s.items.find(i => i.id === a.id), d = dayOf(ctx.now, ctx.timeZone);
      if (!it) return;
      const day = it.done ? it.on ?? d : d, log = { ...s.log, [day]: Math.max(0, (s.log[day] ?? 0) + (it.done ? -1 : 1)) };
      s.log = Object.fromEntries(Object.entries(log).filter(([k]) => +k > d - 14));
      s.items = s.items.map(i => i.id === a.id ? { ...i, done: !i.done, on: d } : i);
    },
    clear(ctx) { ctx.state.items = ctx.state.items.filter(i => !i.done); },
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, E = W < 150 || H < 130 ? 16 : 20, B = 12, wide = ctx.size === "wide", flat = H < 160;
    const n = s.items.length, open = s.items.filter(i => !i.done).length, gone = n - open, full = isFull(s), d = dayOf(ctx.now, ctx.timeZone), high = H >= 280, middle = { verticalAlignment: Alignment.CenterVertically };
    const plateW = wide ? Math.max(112, Math.round(W * 0.36)) : W - 2 * B;
    const plate = m => Column(m.background(K.accent, WidgetCornerShape).padding({ start: 12, end: 8, top: 8, bottom: flat ? 6 : 10 }),
      Row(M.fillMaxWidth(), middle, say(open, flat || W < 150 ? 28 : 34, FontWeight.Bold, K.onAccent, M.weight(1)), disc("add", full ? "Lista llena" : "Agregar pendiente", action("add"), flat ? 36 : 40, !full)),
      wide ? Spacer(M.weight(1)) : null, say(open === 1 ? "Pendiente" : "Pendientes", W < 150 || flat ? 13 : 15, FontWeight.SemiBold, K.onAccent), ctx.size === "small" || flat ? null : say((s.log[d] ?? 0) + (s.log[d] === 1 ? " hecho hoy" : " hechos hoy"), 13, FontWeight.Normal, K.onAccent, M.padding({ top: 4 })));

    const inner = wide ? W - plateW - B - 12 - E : W - 2 * E, fs = inner < 130 ? 13 : 15, gap = { ...middle, horizontalArrangement: Arrangement.spacedBy(inner < 130 ? 8 : 12) };
    const two = inner >= 130 && !flat, listH = wide ? H - 24 : H - B - 84 - 16 - (high ? 84 : 0), k = fits(listH, two ? 46 : 38, ctx);
    const row = (x, i) => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).toggleable(i.done, action("toggle", { id: i.id })), gap,
      tick(i.done, (i.done ? "Hecho, " : "Por hacer, ") + (x + 1) + " de " + n), say(i.text, fs, FontWeight.Medium, i.done ? K.soft : K.ink, M.weight(1), { maxLines: two ? 2 : 1, ...(two ? { lineHeight: 19 } : {}) }));
    const foot = Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(action("clear")), gap,
      Box(M.size(22), { contentAlignment: Alignment.Center }, Icon("trash", M.size(20), { tint: K.accent })), say(inner < 150 ? "Borrar " + gone : "Borrar " + gone + (gone === 1 ? " hecho" : " hechos"), fs, FontWeight.Medium, K.accent, M.weight(1), { maxLines: 2 }));
    const list = m => n ? LazyColumn(m, itemsIndexed(s.items, { key: (x, i) => i.id }, row), gone ? item({ key: "foot" }, foot) : null)
      : Column(m.background(K.box, WidgetCornerShape).padding(8), { verticalArrangement: H >= 480 ? Arrangement.SpaceEvenly : Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally },
        flat || H < 200 ? null : [Icon("checkCircleFilled", H >= 280 ? M.size(Math.round(Math.min(120, W * 0.45, (H - 235) * 0.75))) : M.size(32), { tint: K.accent }), H >= 480 ? null : Spacer(M.height(8))], say("Todo al día", H >= 480 ? (W < 200 ? 24 : 28) : fs, FontWeight.SemiBold, K.ink, M, { maxLines: 2, textAlign: TextAlign.Center }));
    const pad = n ? { horizontal: E - B, top: 6 } : { top: 8 };
    return Surface({ color: K.ground, contentColor: K.ink }, wide
      ? Row(M.fillMaxSize().padding(B), plate(M.width(plateW).fillMaxHeight()), Spacer(M.width(12)), list(M.weight(1).fillMaxHeight()), n ? Spacer(M.width(E - B)) : null)
      : Column(M.fillMaxSize().padding(B), plate(M.fillMaxWidth()), high ? Box(M.fillMaxWidth().padding({ horizontal: E - B, top: 12, bottom: 4 }), strip(s.log, d, W - 2 * E)) : null, list(M.weight(1).fillMaxWidth().padding(pad))));
  },
};
