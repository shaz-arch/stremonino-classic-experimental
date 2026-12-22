package app.stremiolite

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.text.TextPaint
import android.text.TextUtils
import android.view.KeyEvent
import android.view.View

/**
 * Modern's menu and Browse, for a stick too old for Modern: the whole screen is one view that draws
 * itself, with nothing on it but text and pictures already at their size. No blur, no fades, no artwork.
 * Everything it opens is Classic's own screen.
 */
@SuppressLint("ViewConstructor")
class PosterHome(private val app: MainActivity, private val open: (Part) -> Unit) : View(app) {
    enum class Part(val label: String) { BASKET("Basket"), BROWSE("Browse"), INDEX("Index"), SEARCH("Search"), YOU("You") }

    private class Tile(
        val id: String, val name: String, val facts: String, val about: String, val poster: String,
        /** Continue watching: "S02E04 · 25 min left" and how far (0 to 1). */
        val note: String = "", val part: Float = 0f,
        val basket: (() -> Unit)?, val go: () -> Unit,
    ) { var nameLines: List<String>? = null }

    private class Line(val key: String, val name: String, val entry: Folders.Entry?) {
        var tiles: List<Tile> = emptyList()
        var state = 0            // 0 not asked, 1 loading, 2 here, 3 failed
        var failedAt = 0L
        var at = 0L              // when its titles were fetched
        var ids: List<String> = emptyList()
        var refreshing = false
        var x = -1f              // where the row has slid to
    }

    companion object {
        fun on(c: Context) = Profiles.prefsFor(c, "settings").getBoolean("posterHome", false) && onTv(c)
        /** It's drawn for a remote; a phone has Modern. */
        fun onTv(c: Context) = c.packageManager.run { hasSystemFeature("android.software.leanback") || !hasSystemFeature("android.hardware.touchscreen") }
        fun set(c: Context, on: Boolean) = Profiles.prefsFor(c, "settings").edit().putBoolean("posterHome", on).apply()
        fun slides(c: Context) = Profiles.prefsFor(c, "settings").getBoolean("posterSlide", false)
        fun setSlides(c: Context, on: Boolean) = Profiles.prefsFor(c, "settings").edit().putBoolean("posterSlide", on).apply()

        /** Modern's colours, for Classic's own screens too while this look is on. */
        val THEME = Look.Theme("Modern", Color.rgb(14, 11, 7), Color.rgb(244, 235, 221), Color.rgb(179, 165, 142),
            Color.rgb(242, 181, 63), Color.rgb(242, 181, 63), Color.rgb(26, 18, 6))
        private val RAISED = Color.rgb(26, 21, 14)
        private val BAR = Color.rgb(18, 14, 9)
        private val LINE = Color.rgb(46, 38, 26)
        private const val MOST = 30      // posters in a row; "See all" opens the rest

        private var latest: java.lang.ref.WeakReference<PosterHome>? = null
        /** The player is about to open: give it the pictures' memory. */
        fun rest() { latest?.get()?.posters?.rest() }

        fun speed(app: MainActivity): Screen {
            val h = latest?.get()
            val s = Screen("Poster speed", emptyList())
            fun kb(b: Long) = if (b > 1_048_576) "%.1f MB".format(b / 1_048_576.0) else "${b / 1024} KB"
            fun build(): List<Row> {
                if (h == null) return listOf(Row("Move around Browse first, then come back here."))
                val m = h.smooth
                val p = h.posters
                val rt = Runtime.getRuntime()
                val mem = android.app.ActivityManager.MemoryInfo().also { (app.getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager).getMemoryInfo(it) }
                return listOf(
                    Row(info("Verdict", when {
                        m.frames < 100 && m.presses < 20 -> "move around Browse a bit more first"
                        m.frames < 100 -> if (m.averagePress <= 60) "quick" else if (m.averagePress <= 120) "fine" else "slow here"
                        m.evenPercent >= 90 && m.averagePress <= 60 -> "smooth"
                        m.evenPercent >= 70 && m.averagePress <= 120 -> "fine, a little uneven"
                        else -> "slow here: try Sliding off"
                    })),
                    Row(info("Frames on time", "${m.evenPercent}% of ${m.frames}")),
                    Row(info("Late · very late", "${m.late} · ${m.bad}   worst ${m.worst} ms")),
                    Row(info("Press to screen", "${m.averagePress} ms   slowest ${m.slowestPress} ms")),
                    Row(info("Posters fetched", "${p.fetched}   ${if (p.fetched > 0) p.fetchMs / p.fetched else 0} ms, ${kb(if (p.fetched > 0) p.fetchedBytes / p.fetched else 0)} each")),
                    Row(info("Posters from disk", "${p.fromDisk}")),
                    Row(info("Making a poster", "${if (p.made > 0) p.makeMs / p.made else 0} ms")),
                    Row(info("Posters that failed", "${p.failures}")),
                    Row(info("Poster memory", "${kb(p.keptBytes.toLong())} of ${kb(p.roomBytes.toLong())}")),
                    Row(info("App memory", "${kb(rt.totalMemory() - rt.freeMemory())} of ${kb(rt.maxMemory())}")),
                    Row(info("Free on the stick", kb(mem.availMem) + if (mem.lowMemory) "  (low)" else "")),
                    Row(info("Device", "${android.os.Build.MODEL} · Android ${android.os.Build.VERSION.RELEASE} · ${h.width}×${h.height}")),
                    Row("────────────────────"),
                    Row("Sliding", "◄ ${if (slides(app)) "On" else "Off"} ►", action = { setSlides(app, !slides(app)); m.clear(); s.rows = build(); app.refresh(s) }),
                    Row("Start counting again", action = { m.clear(); s.rows = build(); app.refresh(s) }),
                    Row("Back to Classic's text Home", "►", action = { set(app, false); app.applyLook(); app.resetTo(Home.screen(app)) }),
                )
            }
            s.onShow = { s.rows = build(); app.refresh(s) }
            s.rows = build()
            s.position = if (h == null) 0 else 13
            return s
        }
    }

    // Drawn on a 1280-wide sheet, like the TV version; u is one of its dots.
    private val u = resources.displayMetrics.widthPixels / 1280f
    private val pw = (150 * u).toInt()
    private val ph = (225 * u).toInt()
    private val step = pw + 16 * u
    private val leftEdge = 128 * u
    private val top = 262 * u
    private val pitch = 306 * u

    private val space = font("space-bold.ttf", Typeface.DEFAULT_BOLD)
    private val inter = font("inter-regular.ttf", Typeface.DEFAULT)
    private fun font(n: String, other: Typeface) = runCatching { Typeface.createFromAsset(app.assets, "fonts/$n") }.getOrDefault(other)
    private fun ink(size: Float, colour: Int, face: Typeface) = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = size * u; color = colour; typeface = face }
    private val big = ink(38f, THEME.text, space)
    private val factsInk = ink(16f, THEME.title, Typeface.MONOSPACE)
    private val aboutInk = ink(17f, THEME.dim, inter)
    private val headInk = ink(23f, THEME.text, space)
    private val nameInk = ink(16f, THEME.dim, space)
    private val badgeInk = ink(13f, THEME.text, Typeface.MONOSPACE)
    private val menuInk = ink(20f, THEME.text, space)
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    private val picture = Paint()
    private val box = RectF()

    private val grid = PosterGrid(7)
    private var lines: List<Line> = emptyList()
    private var y = -1f
    private var menuAt = -1          // -1: among the posters
    private var movedAt = 0L
    private var lastFrame = 0L
    val smooth = Smoothness()
    private var marks: Map<String, String> = emptyMap()
    private var message = "Loading your rows…"
    private var messageAction: (() -> Unit)? = null

    val posters = Posters(app.applicationContext, pw, ph, THEME.background) { invalidate() }

    init { latest = java.lang.ref.WeakReference(this); setBackgroundColor(THEME.background) }

    // ---- what's in it --------------------------------------------------------------------------

    /** The rows as they're arranged now. Rows already loaded are kept. */
    fun show(front: List<Folders.Entry>, status: String, action: (() -> Unit)?) {
        message = status
        messageAction = action
        marks = History.marks(app)
        val old = lines.associateBy { it.key }
        val watching = watching()
        val on = lines.getOrNull(grid.row)?.key
        val fresh = ArrayList<Line>()
        if (watching.isNotEmpty()) fresh += (old["watching"] ?: Line("watching", "Continue watching", null)).also { it.tiles = watching; it.state = 2 }
        front.forEach { e -> val k = Folders.rowKey(e.addon, e.catalog); fresh += old[k]?.takeIf { it.name == e.name && it.entry?.addon === e.addon } ?: Line(k, e.name, e) }
        val same = fresh.map { it.key } == lines.map { it.key }
        lines = fresh
        grid.sizes = fresh.map { it.tiles.size }
        // The rows have changed places: stay on the one you were on, if it's still here.
        if (!same) { grid.reset(); val i = fresh.indexOfFirst { it.key == on }; if (i > 0) repeat(i) { grid.down() }; y = -1f; fresh.forEach { it.x = -1f } }
        settle()
    }

    private fun watching(): List<Tile> = History.continueWatching(app).filter { KidsGuard.allows(app, it.id) }.take(MOST).map { i ->
        val ep = i.label.substringBefore(' ')
        val left = if (i.duration > 0) ((i.duration - i.position).coerceAtLeast(0) / 60_000).let { if (it >= 60) "${it / 60}h ${it % 60}m left" else "${it}m left" } else ""
        val note = if (i.upNext) "next: $ep" else listOf(ep.takeIf { it.isNotEmpty() && i.type != "movie" }, left.ifEmpty { null }).filterNotNull().joinToString(" · ")
        // On the poster: the episode (the bar shows how far), or the time left of a film.
        val short = if (i.upNext) note else if (i.type != "movie" && ep.isNotEmpty()) ep else left
        Tile(i.id, i.name, listOf(if (i.type == "movie") "Film" else "Show", note).filter { it.isNotEmpty() }.joinToString("  ·  "), "",
            posters.link("", i.id), short, if (i.duration > 0 && !i.upNext) i.position.toFloat() / i.duration else 0f, null) {
            Details.screenFor(app, i.id, i.type, i.name, i.year)?.let { app.push(it) } ?: app.toast("Your add-ons are still loading. Try again in a moment.")
        }
    }

    private fun file(e: Folders.Entry) = java.io.File(java.io.File(app.cacheDir, "poster-rows").apply { mkdirs() },
        java.security.MessageDigest.getInstance("MD5").digest(CataloguePages.url(e.addon, e.catalog, 0).toByteArray()).joinToString("") { "%02x".format(it) })

    /** What was there last time straight away; then a fresh copy, if that one's getting old. */
    private fun load(l: Line) {
        val e = l.entry ?: return
        when (l.state) {
            0 -> {
                l.state = 1
                Net.async({ file(e).takeIf { it.isFile }?.readText()?.let { PosterRows.read(it) } }) { r ->
                    r.getOrNull()?.let { (list, at) -> fill(l, e, list, at) }
                    refresh(l, e)
                }
            }
            2 -> refresh(l, e)
            3 -> if (System.currentTimeMillis() - l.failedAt > 30_000) { l.state = 1; refresh(l, e) }
        }
    }

    private fun refresh(l: Line, e: Folders.Entry) {
        val now = System.currentTimeMillis()
        // Your own lists change as you add to them; the rest change once a day or so.
        val good = if (CataloguePages.isPersonal(e.catalog)) 2 * 60_000L else 60 * 60_000L
        if (l.refreshing || (l.state == 2 && now - l.at in 0 until good) || now - l.failedAt < 30_000) return
        l.refreshing = true
        Net.async({
            CataloguePages.page(e.addon, e.catalog, 0).also { page ->
                if (page.isNotEmpty()) runCatching { file(e).writeText(PosterRows.write(page.distinctBy { it.type + it.id }.take(MOST * 2), System.currentTimeMillis())) }
            }
        }) { r ->
            l.refreshing = false
            r.onFailure { l.failedAt = System.currentTimeMillis(); if (l.state != 2) l.state = 3 }
            r.onSuccess { page -> fill(l, e, page, System.currentTimeMillis()) }
            settle()
        }
    }

    private fun fill(l: Line, e: Folders.Entry, page: List<Meta>, at: Long) {
        l.at = at
        val hide = Settings.hideWatched(app)
        val seen = HashSet<String>()
        val list = page.filter { seen.add(it.type + it.id) && !(hide && marks[it.id] == Marks.WATCHED) && KidsGuard.allows(app, it.id) }.take(MOST)
        val ids = list.map { it.id }
        // The same titles as are showing: nothing to redraw.
        if (l.state != 2 || ids != l.ids) {
            l.ids = ids
            l.tiles = list.map { m -> tile(e, m) } +
                Tile("", "See all", e.name, "Opens the whole row as a list.", "", basket = null) { app.push(Catalogs.screen(app, e.addon, e.catalog, e.name)) }
            l.state = 2
        }
        grid.sizes = lines.map { it.tiles.size }
        settle()
    }

    /** Left alone for a moment: the next row not loaded yet, then the rows' first posters onto the disk. */
    private val ahead = Runnable {
        if (!isShown || lines.any { it.state == 1 || it.refreshing }) return@Runnable
        val next = (lines.drop(grid.row) + lines.take(grid.row)).firstOrNull { it.state == 0 }
        if (next != null) load(next) else if (!warmed) { warmed = true; posters.later(lines.flatMap { l -> l.tiles.take(8).map { it.poster } }.distinct()) }
    }
    private var warmed = false

    private fun tile(e: Folders.Entry, m: Meta) = Tile(m.id, m.name,
        listOf(m.year, if (m.rating.isNotBlank()) "★ " + m.rating else "", m.runtime, m.genres.take(3).joinToString(", ")).filter { it.isNotBlank() }.joinToString("  ·  "),
        m.description.take(240), posters.link(m.poster, m.id),
        basket = { BasketList.toggle(app, m.id, m.type, m.name, m.year); marks = History.marks(app); invalidate() },
    ) { app.push(Details.screen(app, e.addon, m)) }

    /** After a move or a change: asks for the rows and posters near the remote, and redraws. */
    private fun settle() {
        grid.near().forEach { load(lines[it]) }
        posters.want(grid.wanted().mapNotNull { (r, c) -> lines[r].tiles.getOrNull(c)?.poster }.distinct())
        removeCallbacks(ahead)
        postDelayed(ahead, 1_200)
        invalidate()
    }

    fun shown() { smooth.pause(); warmed = false; slidesNow = slides(app); settle() }
    fun close() { removeCallbacks(ahead); posters.close() }

    // ---- the remote ----------------------------------------------------------------------------

    fun key(event: KeyEvent): Boolean {
        val down = event.action == KeyEvent.ACTION_DOWN
        val code = event.keyCode
        val name = when (code) {
            KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT,
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_BACK, KeyEvent.KEYCODE_MEDIA_REWIND, KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY -> code
            else -> return false
        }
        if (name == KeyEvent.KEYCODE_BACK) {
            // From the posters to the menu; from the menu, out (on key-up, as everywhere in Classic).
            if (!down) { if (menuAt < 0) { menuAt = Part.BROWSE.ordinal; invalidate() } else app.back() }
            return true
        }
        if (!down) return true
        if (name != KeyEvent.KEYCODE_DPAD_CENTER && name != KeyEvent.KEYCODE_ENTER) smooth.pressed(System.currentTimeMillis())
        if (menuAt >= 0) menuKey(name, event.repeatCount) else gridKey(name, event.repeatCount)
        invalidate()
        return true
    }

    private fun menuKey(k: Int, repeats: Int) {
        when (k) {
            KeyEvent.KEYCODE_DPAD_UP -> if (menuAt > 0) menuAt--
            KeyEvent.KEYCODE_DPAD_DOWN -> if (menuAt < Part.values().size - 1) menuAt++
            KeyEvent.KEYCODE_DPAD_RIGHT -> if (lines.isNotEmpty()) menuAt = -1
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER -> if (repeats == 0) {
                val p = Part.values()[menuAt]
                if (p == Part.BROWSE) { if (lines.isNotEmpty()) menuAt = -1 } else open(p)
            }
        }
    }

    private fun gridKey(k: Int, repeats: Int) {
        val tile = lines.getOrNull(grid.row)?.tiles?.getOrNull(grid.column())
        val moved = when (k) {
            KeyEvent.KEYCODE_DPAD_UP -> grid.up()
            KeyEvent.KEYCODE_DPAD_DOWN -> grid.down()
            KeyEvent.KEYCODE_DPAD_RIGHT -> grid.along(1)
            KeyEvent.KEYCODE_DPAD_LEFT -> grid.along(-1).also { if (!it && repeats == 0) menuAt = Part.BROWSE.ordinal }
            KeyEvent.KEYCODE_MEDIA_FAST_FORWARD -> grid.along(6)
            KeyEvent.KEYCODE_MEDIA_REWIND -> grid.along(-6)
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER -> {
                if (repeats == 0) { if (tile != null) tile.go() else if (lines.isEmpty()) messageAction?.invoke() }
                false
            }
            else -> { if (repeats == 0) tile?.basket?.invoke(); false }
        }
        if (moved) { movedAt = System.currentTimeMillis(); settle() }
    }

    // ---- drawing -------------------------------------------------------------------------------

    private fun cut(t: String, p: TextPaint, w: Float) = TextUtils.ellipsize(t, p, w, TextUtils.TruncateAt.END).toString()

    private fun wrap(t: String, p: TextPaint, w: Float, most: Int): List<String> {
        val out = ArrayList<String>()
        var rest = t.replace(Regex("\\s+"), " ").trim()
        while (rest.isNotEmpty() && out.size < most) {
            if (out.size == most - 1) { out += cut(rest, p, w); break }
            var n = p.breakText(rest, true, w, null)
            if (n < rest.length) rest.lastIndexOf(' ', n).takeIf { it > 0 }?.let { n = it }
            out += rest.substring(0, n).trim()
            rest = rest.substring(n).trim()
        }
        return out
    }

    // The words at the top are worked out once per title, not on every frame.
    private var headFor: Tile? = null
    private var headName = ""
    private var headFacts = ""
    private var headAbout: List<String> = emptyList()

    /** [now] eased towards [to]: quick at first, then settling. */
    private fun ease(now: Float, to: Float, ms: Long): Float {
        if (now < 0 || !sliding) return to
        val next = now + (to - now) * (1f - Math.exp(-ms / 55.0).toFloat())
        return if (Math.abs(to - next) < 0.75f) to else next
    }
    private var sliding = true

    override fun onDraw(c: Canvas) {
        val now = System.currentTimeMillis()
        val ms = (now - lastFrame).coerceIn(8, 48)
        lastFrame = now
        sliding = slidesNow
        var moving = false
        val wide = width.toFloat()

        val wantY = grid.row * pitch
        y = ease(y, wantY, ms)
        if (y != wantY) moving = true

        c.save()
        c.clipRect(80 * u, top - 46 * u, wide, height.toFloat())
        lines.forEachIndexed { r, l ->
            val ly = top + r * pitch - y
            if (ly > height || ly + ph + 60 * u < top - 46 * u) return@forEachIndexed
            val wantX = grid.first(r) * step
            l.x = ease(l.x, wantX, ms)
            if (l.x != wantX) moving = true
            c.drawText(l.name, leftEdge, ly - 18 * u, headInk)
            if (l.tiles.isEmpty()) {
                fill.color = RAISED
                val words = when (l.state) { 3 -> "Couldn't load this row"; 2 -> "Nothing in this row"; else -> null }
                if (words != null) c.drawText(words, leftEdge, ly + 40 * u, aboutInk)
                else for (n in 0 until 7) { box.set(leftEdge + n * step, ly, leftEdge + n * step + pw, ly + ph); c.drawRoundRect(box, 11 * u, 11 * u, fill) }
            }
            val from = ((l.x / step).toInt() - 1).coerceAtLeast(0)
            for (n in from until l.tiles.size) {
                val x = leftEdge + n * step - l.x
                if (x > wide) break
                if (x + pw < 80 * u) continue
                tileAt(c, l.tiles[n], x, ly)
            }
        }
        if (menuAt < 0) focusBox(c)
        c.restore()

        heading(c, wide)
        menu(c)
        smooth.drawn(now, moving)
        if (moving) postInvalidateOnAnimation()
    }

    private var slidesNow = slides(app)

    private fun focusBox(c: Canvas) {
        val l = lines.getOrNull(grid.row) ?: return
        if (l.tiles.isEmpty()) return
        val x = Math.round(leftEdge + grid.column() * step - l.x).toFloat()
        val ly = Math.round(top + grid.row * pitch - y).toFloat()
        stroke.color = THEME.text
        stroke.strokeWidth = 4 * u
        box.set(x - 5 * u, ly - 5 * u, x + pw + 5 * u, ly + ph + 5 * u)
        c.drawRoundRect(box, 15 * u, 15 * u, stroke)
    }

    private fun tileAt(c: Canvas, t: Tile, fx: Float, fy: Float) {
        val x = Math.round(fx).toFloat()
        val ty = Math.round(fy).toFloat()
        val b = posters.get(t.poster)
        if (b != null) c.drawBitmap(b, x, ty, picture)
        else {
            fill.color = RAISED
            box.set(x, ty, x + pw, ty + ph)
            c.drawRoundRect(box, 11 * u, 11 * u, fill)
            val said = t.nameLines ?: wrap(t.name, nameInk, pw - 20 * u, 4).also { t.nameLines = it }
            nameInk.color = if (t.id.isEmpty()) THEME.title else THEME.dim
            said.forEachIndexed { i, s -> c.drawText(s, x + (pw - nameInk.measureText(s)) / 2, ty + ph * 0.45f + i * 21 * u, nameInk) }
        }
        val badge = t.note.ifEmpty { Queue.word(marks[t.id]) }
        if (badge.isNotEmpty()) {
            val s = if (badgeInk.measureText(badge) > pw - 30 * u) cut(badge, badgeInk, pw - 30 * u) else badge
            fill.color = Color.argb(230, 14, 11, 7)
            box.set(x + 8 * u, ty + 8 * u, x + 22 * u + badgeInk.measureText(s), ty + 32 * u)
            c.drawRoundRect(box, 5 * u, 5 * u, fill)
            c.drawText(s, x + 15 * u, ty + 25 * u, badgeInk)
        }
        if (t.part > 0) {
            fill.color = Color.argb(230, 14, 11, 7)
            c.drawRect(x, ty + ph - 6 * u, x + pw, ty + ph, fill)
            fill.color = THEME.title
            c.drawRect(x, ty + ph - 6 * u, x + pw * t.part.coerceIn(0f, 1f), ty + ph, fill)
        }
    }

    private fun heading(c: Canvas, wide: Float) {
        val t = lines.getOrNull(grid.row)?.tiles?.getOrNull(grid.column())
        val room = wide - leftEdge - 60 * u
        if (t == null) {
            if (lines.isEmpty()) wrap(message, headInk, room, 3).forEachIndexed { i, s -> c.drawText(s, leftEdge, 90 * u + i * 32 * u, headInk) }
            return
        }
        if (t !== headFor) {
            headFor = t
            headName = cut(t.name, big, room)
            headFacts = cut(t.facts, factsInk, room)
            headAbout = wrap(t.about, aboutInk, minOf(room, 900 * u), 2)
        }
        c.drawText(headName, leftEdge, 74 * u, big)
        c.drawText(headFacts, leftEdge, 108 * u, factsInk)
        headAbout.forEachIndexed { i, s -> c.drawText(s, leftEdge, (144 + i * 26) * u, aboutInk) }
    }

    /** The five parts down the side; their names show while you're in the menu. */
    private fun menu(c: Canvas) {
        val inIt = menuAt >= 0
        fill.color = BAR
        c.drawRect(0f, 0f, (if (inIt) 250 else 80) * u, height.toFloat(), fill)
        if (inIt) { fill.color = LINE; c.drawRect(249 * u, 0f, 250 * u, height.toFloat(), fill) }
        Part.values().forEachIndexed { i, p ->
            val cy = (128 + i * 62) * u
            val lit = if (inIt) i == menuAt else p == Part.BROWSE
            if (lit) {
                fill.color = THEME.title
                box.set(12 * u, cy - 26 * u, (if (inIt) 238 else 68) * u, cy + 26 * u)
                c.drawRoundRect(box, 11 * u, 11 * u, fill)
            }
            val ink = if (lit) THEME.barText else THEME.text
            icon(c, p, 40 * u, cy, ink)
            if (inIt) { menuInk.color = ink; c.drawText(p.label, 78 * u, cy + 7 * u, menuInk) }
        }
    }

    private val basket = Path().apply {
        moveTo(-10 * u, -3 * u); lineTo(10 * u, -3 * u); lineTo(7.5f * u, 9 * u); lineTo(-7.5f * u, 9 * u); close()
        moveTo(-6 * u, -3 * u); lineTo(-1.5f * u, -10 * u); moveTo(6 * u, -3 * u); lineTo(1.5f * u, -10 * u)
    }
    private val folder = Path().apply {
        moveTo(-10 * u, 8 * u); lineTo(-10 * u, -8 * u); lineTo(-3 * u, -8 * u); lineTo(0f, -5 * u); lineTo(10 * u, -5 * u); lineTo(10 * u, 8 * u); close()
    }

    private fun icon(c: Canvas, p: Part, x: Float, cy: Float, ink: Int) {
        stroke.color = ink
        stroke.strokeWidth = 2 * u
        c.save()
        c.translate(x, cy)
        when (p) {
            Part.BASKET -> c.drawPath(basket, stroke)
            Part.INDEX -> c.drawPath(folder, stroke)
            Part.BROWSE -> for (a in 0..1) for (b in 0..1) { val l = (-9 + a * 11) * u; val t = (-9 + b * 11) * u; c.drawRect(l, t, l + 7 * u, t + 7 * u, stroke) }
            Part.SEARCH -> { c.drawCircle(-2 * u, -2 * u, 7 * u, stroke); c.drawLine(3 * u, 3 * u, 9 * u, 9 * u, stroke) }
            Part.YOU -> { c.drawCircle(0f, 0f, 10 * u, stroke); c.drawCircle(0f, -3 * u, 3.2f * u, stroke); box.set(-6 * u, 2 * u, 6 * u, 13 * u); c.drawArc(box, 200f, 140f, false, stroke) }
        }
        c.restore()
    }
}
