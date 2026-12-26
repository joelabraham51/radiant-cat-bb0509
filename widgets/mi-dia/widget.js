const START = ["Tender la cama", "Desayunar", "Ejercicio", "Trabajo", "Leer", "Plan de mañana"]; // the person changes these on the widget
const M = Modifier, P = ColorProvider;
const K = { ground: P("#FFFFFF", "#1C1C1E"), ink: P("#1C1C1E", "#FFFFFF"), soft: P("#636368", "#AEAEB4"), accent: P("#0A66E0", "#5EA9FF"), onAccent: P("#FFFFFF", "#0B1B30"), track: P("#DCE3EE", "#3E444F"), ring: P("#8E8E96", "#85858C") };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const disc = (icon, says, onClick, size = 40, enabled = true) => FilledIconButton(M.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: K.accent, contentColor: K.onAccent }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const tick = (done, says) => Box((done ? M.size(22).background(K.accent, CircleShape) : M.size(22).border(2, K.ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: K.onAccent, bold: true }) : null);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const MOST = 40, today = ctx => dayOf(ctx.now, ctx.timeZone);
const doneOn = (s, day) => s.items.filter(i => s.log[day]?.[i.id]).length;

widget = {
  initialState: { items: START.map((name, id) => ({ id, name })), next: START.length, log: {}, edit: false },
  refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx, a) {
      const s = ctx.state, name = a.text.trim();
      if (!name || s.items.length >= MOST) throw new Error("full");
      s.items = [...s.items, { id: s.next++, name }];
    },
    toggle(ctx, a) {
      const s = ctx.state, d = today(ctx), marks = { ...s.log[d] };
      if (marks[a.id]) delete marks[a.id]; else marks[a.id] = 1;
      s.log = Object.fromEntries(Object.entries({ ...s.log, [d]: marks }).filter(([k]) => +k > d - 14));
    },
    edit(ctx) { ctx.state.edit = !ctx.state.edit; },
    remove(ctx, a) { ctx.state.items = ctx.state.items.filter(i => i.id !== a.id); },
  },
  render(ctx) {
    const s = ctx.state, W = ctx.width, H = ctx.height, E = W < 150 || H < 130 ? 16 : 20, wide = ctx.size === "wide", flat = H < 160, d = today(ctx);
    const n = s.items.length, got = doneOn(s, d), headW = flat ? 92 : wide ? Math.max(112, Math.round(W * 0.38)) : W, middle = { verticalAlignment: Alignment.CenterVertically };
    const room = headW - (wide ? E + 8 : 2 * E + 48), long = got === n && n ? "Todo listo" : got + " de " + n;
    const value = long.length * 0.56 * 28 <= room * 0.95 / Math.min(ctx.fontScale, 1.2) ? long : got + "/" + n;
    const size = value.length * 0.58 * 28 <= room * 0.95 ? 28 : 20;
    const editing = s.edit && !flat;
    const head = Column(M.weight(1), say("Mi día", 15, FontWeight.SemiBold, K.accent), say(value, size, FontWeight.Bold, K.ink, M.semantics({ contentDescription: got + " de " + n + " hechas" })));
    const add = disc("add", n < MOST ? "Agregar actividad" : "Lista llena", action("add"), 40, n < MOST);
    const barW = headW - (wide ? E + 8 : 2 * E), many = !n || barW / n < 11;
    const bar = Row(M.fillMaxWidth().height(10).clip(CircleShape).background(many ? K.track : Color.Transparent), { horizontalArrangement: Arrangement.spacedBy(many ? 0 : 4) },
      many ? (got ? Box(M.fillMaxWidth(got / n).fillMaxHeight().background(K.accent)) : null)
        : s.items.map((_, i) => Box(M.weight(1).fillMaxHeight().background(i < got ? K.accent : K.track, CircleShape))));

    // this week, one column for each day: only where the cell is high
    const week = !wide && H >= 480, block = week ? Row(M.fillMaxWidth().height(64).padding({ horizontal: E }).semantics({ contentDescription: weekOf(d, 1).filter(day => doneOn(s, day)).length + " días con actividades esta semana" }), { horizontalArrangement: Arrangement.SpaceBetween },
      weekOf(d, 1).map((day, i) => { const part = n ? doneOn(s, day) / n : 0, now = day === d;
        return Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(6) }, say("LMXJVSD"[i], 13, now ? FontWeight.Bold : FontWeight.Normal, now ? K.accent : K.soft),
          Box(M.size(W < 200 ? 10 : 24).clip(CircleShape).background(K.track), { contentAlignment: Alignment.BottomCenter }, part || now ? Box(M.fillMaxWidth().height(Math.max(4, part * (W < 200 ? 10 : 24))).background(K.accent)) : null)); })) : null;

    const inner = flat ? W - headW - E - 64 : wide ? W - headW - E - 8 : W - 2 * E, slim = inner < 200, fs = inner < 130 ? (editing ? 12 : 13) : 15;
    const listH = wide ? H - 24 : H - E - 48 - 22 - (week ? 72 : 0) - 8, k = Math.min(Math.max(n + 1, 1), fits(listH, 38, ctx));
    const row = (x, i) => { const on = !!s.log[d]?.[i.id];
      return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).then(editing ? M : M.toggleable(on, action("toggle", { id: i.id }))), { ...middle, horizontalArrangement: Arrangement.spacedBy(inner < 130 ? (editing ? 2 : 8) : 12) },
        editing ? null : tick(on, (on ? "Hecha, " : "Por hacer, ") + (x + 1) + " de " + n), say(i.name, fs, FontWeight.Medium, on ? K.soft : K.ink, M.weight(1), slim ? { maxLines: 2, lineHeight: fs + 3 } : {}),
        editing ? IconButton(M.size(32), { onClick: action("remove", { id: i.id }) }, Icon("trash", M.size(20), { tint: K.soft, contentDescription: "Quitar " + (x + 1) + " de " + n + ", " + i.name })) : null); };
    const foot = Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).clickable(action("edit")), { ...middle, horizontalArrangement: Arrangement.spacedBy(inner < 130 ? 8 : 12) },
      Box(M.size(22), { contentAlignment: Alignment.Center }, Icon(editing ? "check" : "edit", M.size(20), { tint: K.accent })), say(editing ? "Terminar" : "Editar lista", fs, FontWeight.Medium, K.accent, M.weight(1)));
    const list = m => LazyColumn(m, itemsIndexed(s.items, { key: (x, i) => i.id }, row), flat ? null : item({ key: "foot" }, foot));

    const root = wide
      ? Row(M.fillMaxSize().padding({ start: E, end: E, vertical: 12 }), { ...middle, horizontalArrangement: Arrangement.spacedBy(16) },
        Column(M.width(headW - E - 8).fillMaxHeight(), flat ? Row(M.fillMaxWidth(), middle, head) : Row(M.fillMaxWidth().padding({ top: E - 12 }), head), flat ? null : [Spacer(M.height(12)), bar], Spacer(M.weight(1)), flat ? null : add),
        list(M.weight(1).fillMaxHeight()), flat ? add : null)
      : Column(M.fillMaxSize(), Row(M.fillMaxWidth().padding({ start: E, end: E, top: E - 4 }), middle, head, add),
        Box(M.fillMaxWidth().padding({ horizontal: E, top: 8, bottom: 4 }), bar), list(M.weight(1).padding({ horizontal: E, bottom: 8 })), block);
    return Surface({ color: K.ground, contentColor: K.ink }, root);
  },
};
