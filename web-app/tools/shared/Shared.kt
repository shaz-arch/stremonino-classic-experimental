// The shared core's own answers to made-up cases, for the web version to be held to (tests/shared.test.js).
// Run by tools/shared/make.sh. The same seed always makes the same cases.
import app.stremiolite.*
import org.json.*
import kotlin.random.Random

val R = Random(20261222)
fun <T> one(vararg a: T) = a[R.nextInt(a.size)]
fun some(p: Double) = R.nextDouble() < p

fun release(): JSONObject {
    val q = one("2160p", "1080p", "1080p", "1080p", "720p", "480p", "4K", "UHD", "SD", "")
    val parts = listOfNotNull(
        "Some.Film", one("2024", "1998", "S02E05", "2021"), q, one("BluRay", "Blu-Ray", "WEB-DL", "WEBDL", "WEBRip", "HDTV", "BDRip", "REMUX", "BluRay.REMUX", "HDCAM", "TS", "TELESYNC", "", ""),
        one("DV", "DV.HDR", "HDR10", "HDR", "Dolby Vision", "DoVi.HDR10+", "", "", "", ""), one("x265", "HEVC", "H.265", "x264", "H.264", "h264", "AVC", "AV1", "Hi10P", "10bit.x265", "HEVC 10-bit", ""),
        one("DDP5.1", "DD+5.1", "EAC3", "AC3", "DD 5.1", "DTS-HD.MA.5.1", "DTS", "TrueHD.7.1.Atmos", "DDP5.1.Atmos", "AAC2.0", "AAC 5.1", "", ""),
        one("English", "ENG", "iTALiAN", "FRENCH", "TRUEFRENCH", "Hindi", "MULTi", "Dual Audio", "GERMAN.ENG", "🇬🇧", "🇮🇹", "🇮🇳 🇬🇧", "", "", "", "", ""),
    ).filter { it.isNotEmpty() }
    val sep = one(".", " "); val group = one("-NTB", "-FLUX", "-RARBG", "-DL", "-CtrlHD", "", "")
    val gb = one(0.35, 0.9, 1.4, 2.2, 4.7, 6.1, 8.0, 11.5, 18.2, 27.9, 44.0, 71.3) * (0.8 + R.nextDouble() * 0.4)
    val said = when { some(.15) -> ""; gb < 1 -> "${(gb * 1024).toInt()} MB"; some(.3) -> "%.1f".format(gb).replace('.', ',') + " GB"; some(.3) -> "%.2f GiB".format(gb); else -> "%.1fGB".format(gb) }
    val hints = JSONObject(); if (some(.6)) hints.put("filename", parts.joinToString(sep) + group + one(".mkv", ".mp4", "")); if (some(.5)) hints.put("videoSize", (gb * 1073741824).toLong())
    val o = JSONObject().put("name", listOf(one("[TB+]", "[TB⚡]", "[RD+]", "[RD download]", "[TB download]", "⏳", "⚡", "uncached", "", "", ""), one("AIOStreams", "Torrentio", "Comet"), q).filter { it.isNotEmpty() }.joinToString(" "))
    if (some(.7)) o.put("title", parts.joinToString(sep) + group + "\n👤 ${R.nextInt(200)} 💾 $said") else o.put("description", parts.joinToString(sep) + group + " " + said)
    return o.put("behaviorHints", hints)
}

fun device(k: Int) = when (k % 4) {
    0 -> Best.Device.OLD_STICK
    1 -> Best.Device(known = true, fourK = true, hdr10 = true, hevc10 = true)
    2 -> Best.Device(known = true, fourK = true, hdr10 = true, dolbyVision = true, hevc10 = true, av1 = true, passthrough = setOf("EAC3", "ATMOS", "TRUEHD", "DTS"))
    else -> Best.Device(known = true, fourK = true)
}

fun best(): JSONArray {
    val out = JSONArray()
    for (k in 0 until 80) {
        val d = device(k); val link = one(null, null, null, 12.0, 30.0); val mins = one(24.0, 45.0, 95.0, 128.0, 190.0)
        Best.device = d; Best.linkMbps = link
        val raw = List(R.nextInt(4, 14)) { release() }
        val list = raw.mapIndexed { i, o -> StreamParse.parse(o, "https://x.test/$i", "Test", i) }
        val pref = if (some(.4)) list[R.nextInt(list.size)].let { Pref(it.group, it.quality, it.source) } else null
        val streams = JSONArray()
        raw.forEachIndexed { i, o ->
            val s = list[i]; val sc = Best.score(s, mins)
            streams.put(JSONObject().put("say", o).put("read", JSONObject().put("quality", s.quality).put("rank", s.rank).put("tags", s.tags).put("audio", s.audio).put("mb", s.sizeMb)
                .put("provider", s.provider).put("cached", s.cached ?: JSONObject.NULL).put("group", s.group).put("source", s.source))
                .put("score", sc ?: JSONObject.NULL).put("match", Best.match(s, pref)))
        }
        out.put(JSONObject().put("mins", mins).put("link", link ?: JSONObject.NULL)
            .put("device", JSONObject().put("known", d.known).put("fourK", d.fourK).put("hdr10", d.hdr10).put("dolbyVision", d.dolbyVision).put("hevc10", d.hevc10).put("av1", d.av1).put("sound", JSONArray(d.passthrough.toList())))
            .put("last", pref?.let { JSONObject().put("group", it.group).put("quality", it.quality).put("source", it.source) } ?: JSONObject.NULL)
            .put("streams", streams).put("pick", Best.pick(list, mins, pref)?.order ?: -1))
    }
    return out
}

const val NOW = 1_797_930_000_000L
fun ago(h: Int) = NOW - h * 3_600_000L
fun hidden(id: String, body: JSONArray) = JSONObject().put("_id", "stremiolite:$id").put("type", "other").put("removed", true).put("temp", false).put("name", body.toString())

fun account(): Map<String, JSONObject> {
    val recs = LinkedHashMap<String, JSONObject>()
    val ids = (1..R.nextInt(4, 16)).map { "tt%04d".format(R.nextInt(1, 40)) }.distinct()
    fun type(id: String) = if (id.last() in "02468") "movie" else "series"
    for (id in ids) {
        val t = type(id); val ep = "$id:${R.nextInt(1, 4)}:${R.nextInt(1, 12)}"; val h = R.nextInt(1, 900)
        val st = JSONObject().put("timeOffset", one(0, 0, 1, 1, 600_000, 2_400_000)).put("duration", one(0, 3_600_000, 7_200_000)).put("video_id", if (t == "movie") id else one(ep, ep, id)).put("timesWatched", one(0, 0, 1, 3)).put("flaggedWatched", one(0, 0, 1))
        if (some(.85)) st.put("lastWatched", Sync.iso(ago(h)))
        recs[id] = JSONObject().put("_id", id).put("type", t).put("name", "Title $id").put("removed", some(.35)).put("temp", some(.3)).put("_mtime", Sync.iso(ago(h + R.nextInt(0, 50)))).put("_ctime", Sync.iso(ago(h + 1000))).put("state", st)
    }
    fun any() = if (some(.7) && ids.isNotEmpty()) ids[R.nextInt(ids.size)] else "tt%04d".format(R.nextInt(40, 70))
    fun entry(id: String) = JSONObject().put("id", id).put("type", type(id)).put("name", "Title $id").put("year", one("2024", "2019", ""))
    if (some(.9)) recs["stremiolite:basket"] = hidden("basket", JSONArray().apply { repeat(R.nextInt(0, 6)) { put(entry(any())) } })
    if (some(.9)) recs["stremiolite:next"] = hidden("next", JSONArray().apply { repeat(R.nextInt(0, 7)) {
        val id = any(); if (type(id) == "series" && some(.5)) { val v = recs[id]?.getJSONObject("state")?.optString("video_id")?.takeIf { ':' in it && some(.5) } ?: "$id:2:${R.nextInt(1, 9)}"; put(entry(id).put("id", v).put("show", id)) } else put(entry(id)) } })
    if (some(.9)) recs["stremiolite:waiting"] = hidden("waiting", JSONArray().apply { repeat(R.nextInt(0, 7)) {
        put(entry(any()).put("type", "movie").put("ready", if (some(.45)) ago(R.nextInt(1, 600)) else 0L).apply { if (some(.4)) put("better", true).put("score", 210.5).put("have", one("720p WEB-DL", "", "1080p BluRay")); if (some(.3)) put("found", "1080p WEB-DL") }) } })
    return recs
}

fun basket(): JSONArray {
    val out = JSONArray()
    repeat(150) {
        val recs = account(); val raw = { id: String -> recs[id]?.toString() }
        val infos = recs.values.filter { !it.getString("_id").startsWith("stremiolite:") }.map { LibraryItems.read(it) }
        val l = Queue.read(raw, infos); val f = l.folders
        fun items(k: Queue.Folder, line: Boolean) = JSONArray().apply { f[k]!!.forEach { put(JSONArray().put(it.id).put(it.titleId).put(it.type).put(it.name).put(it.year).put(if (line) it.line else "")) } }
        val want = JSONObject().put("CONTINUE", items(Queue.Folder.CONTINUE, true)).put("NEXT", items(Queue.Folder.NEXT, false)).put("READY", items(Queue.Folder.READY, true)).put("WAITING", items(Queue.Folder.WAITING, false)).put("CHECKOUT", items(Queue.Folder.BASKET, false))
            .put("marks", JSONObject(l.marks as Map<*, *>))
        // Then one press on a title page, and what each list holds after it.
        val id = "tt%04d".format(R.nextInt(1, 70)); val t = if (id.last() in "02468") "movie" else "series"; val e = NextWatch.Entry(id, t, "Title $id", "2025")
        val b = raw(Basket.ID); val n = raw(NextWatch.ID); val w = raw(WaitingList.ID)
        val inB = Basket.parse(b).any { it.id == id }; val inN = NextWatch.parse(n).any { it.id == id }; val inW = WaitingList.parse(w).any { it.id == id }
        val op = one("checkout", "next", "stream"); val on = when (op) { "checkout" -> !inB; "next" -> !inN; else -> !inW }
        fun after(k: String) = when (k) {
            "basket" -> Basket.parse(if (op == "checkout") (if (on) Queue.withBasket(b, e) else Queue.withoutBasket(b, id)).toString() else if (on) Queue.withoutBasket(b, id).toString() else b).map { listOf(it.id, it.type, it.name, it.year, it.show) }
            "next" -> NextWatch.parse(if (op == "next") (if (on) Queue.withNext(n, e) else Queue.withoutNext(n, id)).toString() else n).map { listOf(it.id, it.type, it.name, it.year, it.show) }
            else -> WaitingList.parse(if (op == "stream") (if (on) Queue.withWaiting(w, WaitingList.Entry(id, t, "Title $id", "2025", 0)) else Queue.withoutWaiting(w, id)).toString() else w).map { listOf(it.id, it.type, it.name, it.year, it.ready, it.better, it.have, it.found) }
        }.let { JSONArray(it.map { x -> JSONArray(x) }) }
        want.put("press", JSONObject().put("op", op).put("on", on).put("title", e.json()).put("basket", after("basket")).put("next", after("next")).put("waiting", after("waiting")))
        out.put(JSONObject().put("records", JSONArray(recs.values.toList())).put("want", want))
    }
    return out
}

fun main(a: Array<String>) {
    java.io.File(a[0], "best.fixture.json").writeText(best().toString() + "\n")
    java.io.File(a[0], "basket.fixture.json").writeText(JSONObject().put("now", NOW).put("cases", basket()).put("languages", JSONArray(Languages.all.map { it.name })).toString() + "\n")
}
