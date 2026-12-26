const M = Modifier, P = ColorProvider;
const K = { ground: P("#FFFFFF", "#1C1C1E"), ink: P("#1C1C1E", "#FFFFFF"), soft: P("#636368", "#AEAEB4"), accent: P("#8A6100", "#FFD60A"), tag: P("#FFD60A", "#FFD60A"), onTag: P("#2B2200", "#2B2200"), box: P("#F2F2F7", "#2C2C2E") };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const disc = (icon, says, onClick, enabled = true) => FilledIconButton(M.size(40), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: K.tag, contentColor: K.onTag }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const plain = (icon, says, onClick, size) => IconButton(M.size(size), { onClick }, Icon(icon, M.size(20), { bold: true, tint: K.accent, contentDescription: says }));
const tag = (day, s) => { const p = partsOf(day); return Column(M.size(s).background(K.tag, RoundedCornerShape(s * 0.26)), { verticalArrangement: Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally },
  say(p.n, 15, FontWeight.Bold, K.onTag, M, { lineHeight: 17 }), say(MONTHS[p.month - 1], 12, FontWeight.Medium, K.onTag, M, { lineHeight: 14 })); };
const strip = (counts, d, w, big) => { const c = Math.min(big ? 40 : 28, Math.floor(w / 7) - 4);   // this week, Monday first
  return Row(M.fillMaxWidth().semantics({ contentDescription: weekOf(d, 1).reduce((sum, day) => sum + (counts[day] ?? 0), 0) + " notas esta semana" }), { horizontalArrangement: Arrangement.SpaceBetween }, weekOf(d, 1).map((day, i) => { const v = counts[day] ?? 0, now = day === d;
    return Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) }, say("LMXJVSD"[i], 13, now ? FontWeight.Bold : FontWeight.Normal, now ? K.accent : K.soft),
      Box((now && !v ? M.size(c).border(2, K.accent, CircleShape) : M.size(c).background(v ? K.tag : K.box, CircleShape)), { contentAlignment: Alignment.Center }, v && c >= 24 ? say(v > 99 ? "99" : v, 13, FontWeight.Bold, K.onTag) : null)); })); };
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const isFull = s => s.items.length >= 80 || unescape(encodeURIComponent(JSON.stringify(s))).length > 60000;
const pieces = text => text.match(/[^.!?\n]+[.!?]*\s*/g)?.map(t => t.trim()).filter(Boolean) ?? [text];

widget = {
  initialState: { items: [], next: 1, open: null },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now, 2); },
  actions: {
    add(ctx, a) {
      const s = ctx.state, text = a.text.trim(), kept = s.items.filter(i => !i.gone);
      if (!text || isFull({ ...s, items: kept })) throw new Error("full");
      s.items = [{ id: s.next++, text, day: dayOf(ctx.now, ctx.timeZone), url: text.split(/\s+/).find(w => /^https:\/\//i.test(w)) ?? null }, ...kept];
      s.open = null;
    },
    open(ctx, a) { ctx.state.open = a.id; },
    back(ctx) { ctx.state.open = null; },
    remove(ctx, a) { const s = ctx.state; s.items = s.items.filter(i => !i.gone).map(i => i.id === a.id ? { ...i, gone: true } : i); s.open = null; },
    restore(ctx, a) { ctx.state.items = ctx.state.items.map(i => i.id === a.id ? { ...i, gone: false } : i); },
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, E = W < 150 || H < 130 ? 16 : 20, wide = ctx.size === "wide", flat = H < 160, middle = { verticalAlignment: Alignment.CenterVertically };
    const n = s.items.filter(i => !i.gone).length, note = s.items.find(i => i.id === s.open && !i.gone), full = isFull(s);
    const side = 64, d = dayOf(ctx.now, ctx.timeZone), high = H >= 280, third = wide && W >= 600 ? Math.round(W * 0.36) : 0, inner = W - 2 * E - (wide ? side + 16 + third : 0), narrow = inner < 130, fs = narrow ? 13 : 15, t = narrow ? 32 : 40;
    const add = disc("add", full ? "Notas llenas" : "Nueva nota", action("add"), !full), trash = note && plain("trash", "Borrar nota", action("remove", { id: note.id }), flat ? 36 : 40), back = plain("caretLeft", "Volver a notas", action("back"), flat ? 36 : 40);
    const title = say("Notas", W < 150 ? 15 : 17, FontWeight.Bold, K.ink), total = say(n, 28, FontWeight.Bold, K.accent);

    const leaf = Math.round(Math.max(24, Math.min(inner * 0.45, 120, (H - (high ? 210 : wide ? 90 : 140)) * 0.6 / ctx.fontScale)));
    const few = fits(wide ? H - 24 : H - E - 56 - (high ? 68 : 0), 54, ctx), counts = {};
    s.items.forEach(i => { if (!i.gone) counts[i.day] = (counts[i.day] ?? 0) + 1; });
    const row = (x, i) => Row(M.fillMaxWidth().fillParentMaxHeight(1 / few).clickable(action(i.gone ? "restore" : "open", { id: i.id })).semantics({ contentDescription: "Nota " + (x + 1) + " de " + s.items.length }), { ...middle, horizontalArrangement: Arrangement.spacedBy(narrow ? 8 : 12) },
      i.gone ? Box(M.size(t), { contentAlignment: Alignment.Center }, Icon("arrowBendUpLeft", M.size(20), { tint: K.accent })) : tag(i.day, t),
      say(i.gone ? "Deshacer borrado" : i.text, fs, FontWeight.Medium, i.gone ? K.accent : K.ink, M.weight(1), { maxLines: 2, lineHeight: fs + 4 }));
    const body = m => note
      ? LazyColumn(m, item({ key: "day" }, Box(M.padding({ bottom: 8 }), tag(note.day, 40))), itemsIndexed(pieces(note.text), { key: i => "p" + i }, (i, p) => Text(p, M.fillMaxWidth().padding({ bottom: 6 }), { fontSize: fs, letterSpacing: 0, lineHeight: fs + 5, color: K.ink })),
        note.url ? item({ key: "link" }, Row(M.fillMaxWidth().height(40).clickable(openUrl(note.url)), middle, say("Abrir enlace", fs, FontWeight.SemiBold, K.accent))) : null)
      : s.items.length ? LazyColumn(m, itemsIndexed(s.items, { key: (x, i) => i.id }, row))
        : Column(m.background(K.tag, WidgetCornerShape).padding(8), { verticalArrangement: H >= 480 ? Arrangement.SpaceEvenly : Arrangement.Center, horizontalAlignment: Alignment.CenterHorizontally },
          flat ? null : [say(partsOf(d).n, leaf, FontWeight.Bold, K.onTag, M, { lineHeight: leaf * 1.1 }), !wide && H < 200 ? null : say(MONTHS[partsOf(d).month - 1], H >= 480 ? 28 : 17, FontWeight.Medium, K.onTag), Spacer(M.height(4))], say("Sin notas", fs, FontWeight.SemiBold, K.onTag));

    return Surface({ color: K.ground, contentColor: K.ink }, wide
      ? Row(M.fillMaxSize().padding({ start: E, end: s.items.length || third ? E : 12, vertical: 12 }), { horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.width(side).fillMaxHeight(), note ? back : flat ? title : [title, total], Spacer(M.weight(1)), note ? trash : add), body(M.weight(1).fillMaxHeight()), third ? Column(M.width(third - 16).fillMaxHeight(), { verticalArrangement: Arrangement.Center }, strip(counts, d, third - 16, true)) : null)
      : Column(M.fillMaxSize().padding({ start: E, end: E, top: E - 4, bottom: s.items.length ? 8 : E }),
        Row(M.fillMaxWidth(), middle, note ? [back, Spacer(M.weight(1)), trash] : [Row(M.weight(1), { ...middle, horizontalArrangement: Arrangement.spacedBy(8) }, title, W >= 170 && n ? say(n, 17, FontWeight.Bold, K.accent) : null), add]),
        high && !note ? Box(M.fillMaxWidth().padding({ top: 8, bottom: 12 }), strip(counts, d, W - 2 * E)) : Spacer(M.height(4)), body(M.weight(1).fillMaxWidth())));
  },
};
