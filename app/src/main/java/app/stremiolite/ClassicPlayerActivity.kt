package app.stremiolite

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.Toast
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackException
import androidx.media3.common.Tracks
import androidx.media3.common.Player as MediaPlayer
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.decoder.ffmpeg.FfmpegLibrary
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import androidx.media3.ui.PlayerView
import java.io.File

/** Stage 2: single native player with validated local subtitles and optional software audio. */
@androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
class ClassicPlayerActivity : Activity() {
    companion object {
        private const val AUDIO_PREFS = "experimental_audio"
        private fun prefs(context: Context) =
            context.getSharedPreferences(AUDIO_PREFS, Context.MODE_PRIVATE)

        fun softwareFirst(context: Context) = prefs(context).getBoolean("software_first", false)
        fun toggleAudioMode(context: Context) {
            prefs(context).edit().putBoolean("software_first", !softwareFirst(context)).apply()
        }
        fun audioMode(context: Context) = if (softwareFirst(context)) "Software first" else "Modern (native first)"
        fun lastAudioCheck(context: Context) = prefs(context).getString("last_report", null)
            ?: "No internal playback checked yet."

        fun request(context: Context, url: String, title: String, startAt: Long,
                    languages: List<String>, subtitles: List<Sub> = emptyList(),
                    subtitlesOff: Boolean = languages.isEmpty()): Intent =
            Intent(context, ClassicPlayerActivity::class.java)
                .putExtra("url", url).putExtra("title", title).putExtra("startAt", startAt)
                .putStringArrayListExtra("languages", ArrayList(languages))
                .putBooleanExtra("subtitles_off", subtitlesOff)
                .putParcelableArrayListExtra("subtitles", ArrayList(subtitles.take(3).map { sub ->
                    Bundle().apply { putString("url", sub.url); putString("lang", sub.lang); putString("addon", sub.addon) }
                }))

        fun test(context: Context) {
            // Bundled test clip; no account login, watch record or network is needed.
            context.startActivity(request(context, "asset:///test-clip.mp4", "Internal player test",
                0L, listOf("en", "eng")).putExtra("bundled_subtitles", true))
        }
    }

    private var player: ExoPlayer? = null
    private var picture: PlayerView? = null
    private val main = Handler(Looper.getMainLooper())
    private var started = false
    private var ended = false
    private var failed = false
    private var lastAudioReport: String? = null
    private var audioModeUsed = "Modern (native first)"
    @Volatile private var subtitleCancelled = false
    private var subtitleDir: File? = null
    private var externalSubtitlesAttached = false
    private var retriedWithoutSubtitles = false
    private val tick = object : Runnable {
        override fun run() {
            saveResult()
            main.postDelayed(this, 1000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        val url = intent.getStringExtra("url")
        if (url.isNullOrBlank()) {
            failed = true
            finish()
            return
        }

        val view = PlayerView(this).apply {
            useController = true
            setShowSubtitleButton(true)
            controllerShowTimeoutMs = 4000
            setShutterBackgroundColor(android.graphics.Color.BLACK)
            isFocusable = true
        }
        picture = view
        setContentView(view)
        view.requestFocus()
        try {
            val http = DefaultHttpDataSource.Factory()
                .setAllowCrossProtocolRedirects(true)
                .setConnectTimeoutMs(15_000)
                .setReadTimeoutMs(20_000)
                .setUserAgent(Http.userAgent)
            audioModeUsed = audioMode(this)
            val renderers = DefaultRenderersFactory(this)
                .setEnableDecoderFallback(true)
                .setExtensionRendererMode(if (softwareFirst(this)) DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER
                    else DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON)
            // Match Modern's selector setup before constructing the player.
            val langs = intent.getStringArrayListExtra("languages").orEmpty()
            val subtitlesOff = intent.getBooleanExtra("subtitles_off", langs.isEmpty())
            val tracks = DefaultTrackSelector(this).apply {
                parameters = buildUponParameters()
                    .setPreferredAudioLanguages("en", "eng")
                    .setPreferredTextLanguages(*langs.toTypedArray())
                    .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, subtitlesOff)
                    .build()
            }
            val p = ExoPlayer.Builder(this, renderers)
                .setTrackSelector(tracks)
                .setMediaSourceFactory(DefaultMediaSourceFactory(DefaultDataSource.Factory(this, http)))
                .build()
            player = p
            view.player = p
            prefs(this).edit().putString("last_report", "Playback opened · $audioModeUsed · waiting for tracks").apply()
            p.addListener(object : MediaPlayer.Listener {
                override fun onTracksChanged(tracks: Tracks) {
                    if (started) describeAudio(tracks)
                }

                override fun onPlaybackStateChanged(state: Int) {
                    if (state == MediaPlayer.STATE_READY) {
                        started = true
                        describeAudio(p.currentTracks)
                    }
                    if (state == MediaPlayer.STATE_ENDED) {
                        ended = true
                        finish()
                    } else saveResult()
                }

                override fun onPlayerError(error: PlaybackException) {
                    // A failed sidecar must not prevent the video from starting. Retry once,
                    // with embedded text only, and then use the normal failure path.
                    if (!started && externalSubtitlesAttached && !retriedWithoutSubtitles) {
                        retriedWithoutSubtitles = true
                        externalSubtitlesAttached = false
                        Toast.makeText(this@ClassicPlayerActivity, "Retrying without downloaded subtitles", Toast.LENGTH_SHORT).show()
                        p.setMediaItem(MediaItem.fromUri(url), intent.getLongExtra("startAt", 0L).coerceAtLeast(0L))
                        p.prepare()
                        return
                    }
                    failed = true
                    Toast.makeText(this@ClassicPlayerActivity,
                        "Internal player: " + error.errorCodeName, Toast.LENGTH_LONG).show()
                    finish()
                }
            })
            p.playWhenReady = true
            prepareWithSubtitles(p, url, subtitlesOff)
            main.post(tick)
        } catch (e: Exception) {
            failed = true
            Toast.makeText(this, "Internal player could not open", Toast.LENGTH_LONG).show()
            finish()
        }
    }

    /** Modern's validated-download path, without UI or shared-core changes. */
    @Suppress("DEPRECATION")
    private fun prepareWithSubtitles(p: ExoPlayer, url: String, off: Boolean) {
        val position = intent.getLongExtra("startAt", 0L).coerceAtLeast(0L)
        fun open(configs: List<MediaItem.SubtitleConfiguration>) {
            if (subtitleCancelled || isFinishing || player !== p) return
            externalSubtitlesAttached = configs.isNotEmpty()
            p.setMediaItem(MediaItem.Builder().setUri(url).setSubtitleConfigurations(configs).build(), position)
            p.prepare()
        }

        if (off) { open(emptyList()); return }
        if (intent.getBooleanExtra("bundled_subtitles", false)) {
            open(listOf(MediaItem.SubtitleConfiguration.Builder(Uri.parse("asset:///test-subtitles.srt"))
                .setMimeType(MimeTypes.APPLICATION_SUBRIP).setLanguage("en")
                .setLabel("English · bundled test").setSelectionFlags(C.SELECTION_FLAG_DEFAULT).build()))
            return
        }
        val candidates = intent.getParcelableArrayListExtra<Bundle>("subtitles").orEmpty().mapNotNull { b ->
            val link = b.getString("url") ?: return@mapNotNull null
            Sub(link, b.getString("lang").orEmpty(), b.getString("addon").orEmpty())
        }.distinctBy { it.url }.take(3)
        if (candidates.isEmpty()) { open(emptyList()); return }

        // Unique private cache prevents collisions with other launches or VLC's subtitle files.
        val dir = File(File(cacheDir, "internal-subtitles"), java.util.UUID.randomUUID().toString())
        subtitleDir = dir
        Toast.makeText(this, "Getting subtitles…", Toast.LENGTH_SHORT).show()
        Net.async({
            val configs = mutableListOf<MediaItem.SubtitleConfiguration>()
            for ((index, sub) in candidates.withIndex()) {
                if (subtitleCancelled) break
                val got = runCatching { SubtitleFile.fetchFirst(listOf(sub.url)) }.getOrNull() ?: continue
                if (subtitleCancelled || got.bytes.size > 5 * 1024 * 1024) continue
                val config = runCatching {
                    dir.mkdirs()
                    val f = File(dir, "$index." + got.ext).apply { writeBytes(got.bytes) }
                    val mime = when (got.ext) {
                        "vtt" -> MimeTypes.TEXT_VTT
                        "ass" -> MimeTypes.TEXT_SSA
                        else -> MimeTypes.APPLICATION_SUBRIP
                    }
                    MediaItem.SubtitleConfiguration.Builder(Uri.fromFile(f))
                        .setMimeType(mime).setLanguage(sub.lang)
                        .setLabel(Languages.name(sub.lang) + " · " + sub.addon + " #" + (index + 1))
                        .setSelectionFlags(if (configs.isEmpty()) C.SELECTION_FLAG_DEFAULT else 0).build()
                }.getOrNull()
                if (config != null) configs += config
            }
            configs.toList()
        }) { result ->
            if (subtitleCancelled || isFinishing || player !== p) {
                dir.deleteRecursively()
                return@async
            }
            val configs = result.getOrNull().orEmpty()
            Toast.makeText(this, if (configs.isEmpty()) "No subtitle files could be loaded; trying embedded text"
                else "Subtitle files loaded: ${configs.size}", Toast.LENGTH_SHORT).show()
            try {
                open(configs)
            } catch (e: Exception) {
                failed = true
                Toast.makeText(this, "Internal player could not open", Toast.LENGTH_LONG).show()
                finish()
            }
        }
    }

    // Only report audio formats and decoder availability; never log stream URLs or account data.
    private fun describeAudio(tracks: Tracks) {
        val audio = tracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO }
        val count = audio.sumOf { it.length }
        val supported = audio.sumOf { g -> (0 until g.length).count { g.isTrackSupported(it) } }
        val selected = audio.flatMap { g ->
            (0 until g.length).filter { g.isTrackSelected(it) }.map { g.getTrackFormat(it) }
        }
        val formats = audio.flatMap { g ->
            (0 until g.length).map { i ->
                val f = g.getTrackFormat(i)
                val format = listOfNotNull(f.sampleMimeType?.substringAfter('/') ?: "unknown",
                    f.channelCount.takeIf { it > 0 }?.let { "${it}ch" },
                    f.language?.takeIf { it.isNotBlank() }).joinToString(" ")
                format + if (g.isTrackSelected(i)) " (selected)"
                    else if (g.isTrackSupported(i)) " (supported)" else " (unsupported)"
            }
        }.distinct()
        val ffmpeg = if (runCatching { FfmpegLibrary.isAvailable() }.getOrDefault(false))
            "FFmpeg ready" else "FFmpeg unavailable"
        val summary = when {
            count == 0 -> "No audio tracks detected"
            selected.isEmpty() -> "No audio selected ($supported/$count supported)"
            else -> "Audio selected ($supported/$count supported)"
        }
        val report = listOf(summary, audioModeUsed, ffmpeg,
            formats.joinToString("\n").ifEmpty { "No audio formats reported" }).joinToString("\n")
        if (report == lastAudioReport) return
        lastAudioReport = report
        prefs(this).edit().putString("last_report", report).apply()
        Log.i("ClassicPlayerAudio", report)
        Toast.makeText(this, "$summary · $ffmpeg", Toast.LENGTH_LONG).show()
    }

    private fun saveResult() {
        val p = player
        val result = Intent().putExtra("own_player", true)
            .putExtra("own_started", started).putExtra("own_failed", failed)
        val duration = p?.duration?.takeIf { it > 0 }
        if (duration != null) result.putExtra("extra_duration", duration)
        if (started && p != null) result.putExtra("extra_position",
            if (ended && duration != null) duration else p.currentPosition.coerceAtLeast(0L))
        if (ended) result.putExtra("end_by", "playback_completion")
        setResult(RESULT_OK, result)
    }

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val p = player ?: return super.dispatchKeyEvent(event)
        // Keep the native controller's focus navigation when visible. Hidden controls
        // can be restored with the D-pad; media keys are handled in both states.
        val hidden = picture?.isControllerFullyVisible != true
        val handled = when (event.keyCode) {
            KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE, KeyEvent.KEYCODE_MEDIA_PLAY, KeyEvent.KEYCODE_MEDIA_PAUSE,
            KeyEvent.KEYCODE_MEDIA_FAST_FORWARD, KeyEvent.KEYCODE_MEDIA_REWIND -> true
            KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_DPAD_LEFT,
            KeyEvent.KEYCODE_DPAD_RIGHT, KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN -> hidden
            else -> false
        }
        if (!handled) return super.dispatchKeyEvent(event)
        if (event.action == KeyEvent.ACTION_DOWN) {
            when (event.keyCode) {
                KeyEvent.KEYCODE_MEDIA_PLAY -> p.play()
                KeyEvent.KEYCODE_MEDIA_PAUSE -> p.pause()
                KeyEvent.KEYCODE_MEDIA_FAST_FORWARD, KeyEvent.KEYCODE_DPAD_RIGHT -> p.seekForward()
                KeyEvent.KEYCODE_MEDIA_REWIND, KeyEvent.KEYCODE_DPAD_LEFT -> p.seekBack()
                KeyEvent.KEYCODE_DPAD_CENTER, KeyEvent.KEYCODE_ENTER, KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE ->
                    if (event.repeatCount == 0) { if (p.playWhenReady) p.pause() else p.play() }
            }
            picture?.showController()
        }
        return true
    }

    override fun finish() {
        saveResult()
        super.finish()
    }

    override fun onPause() {
        player?.pause()
        saveResult()
        super.onPause()
    }

    override fun onDestroy() {
        subtitleCancelled = true
        main.removeCallbacksAndMessages(null)
        picture?.player = null
        player?.release()
        subtitleDir?.deleteRecursively()
        subtitleDir = null
        picture = null
        player = null
        super.onDestroy()
    }
}
