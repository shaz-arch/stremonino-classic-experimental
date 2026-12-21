package app.stremiolite

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.widget.Toast
import androidx.media3.common.C
import androidx.media3.common.MediaItem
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

/** Stage 1.2: a single native player with Modern's optional software audio extension. */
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
                    languages: List<String>): Intent =
            Intent(context, ClassicPlayerActivity::class.java)
                .putExtra("url", url).putExtra("title", title).putExtra("startAt", startAt)
                .putStringArrayListExtra("languages", ArrayList(languages))

        fun test(context: Context) {
            // Bundled test clip; no account login, watch record or network is needed.
            context.startActivity(request(context, "asset:///test-clip.mp4", "Internal player test",
                0L, emptyList()))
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
            val tracks = DefaultTrackSelector(this).apply {
                parameters = buildUponParameters()
                    .setPreferredAudioLanguages("en", "eng")
                    .setPreferredTextLanguages(*langs.toTypedArray())
                    .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, langs.isEmpty())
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
                    failed = true
                    Toast.makeText(this@ClassicPlayerActivity,
                        "Internal player: " + error.errorCodeName, Toast.LENGTH_LONG).show()
                    finish()
                }
            })
            p.setMediaItem(MediaItem.fromUri(url), intent.getLongExtra("startAt", 0L).coerceAtLeast(0L))
            p.prepare()
            p.playWhenReady = true
            main.post(tick)
        } catch (e: Exception) {
            failed = true
            Toast.makeText(this, "Internal player could not open", Toast.LENGTH_LONG).show()
            finish()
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
        main.removeCallbacksAndMessages(null)
        picture?.player = null
        player?.release()
        picture = null
        player = null
        super.onDestroy()
    }
}
