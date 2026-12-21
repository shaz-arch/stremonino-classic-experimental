package app.stremiolite

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.res.Configuration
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
import androidx.media3.ui.PlayerView

/** Stage 1.1: a single native player with Modern's optional software audio extension. */
@androidx.annotation.OptIn(androidx.media3.common.util.UnstableApi::class)
class ClassicPlayerActivity : Activity() {
    companion object {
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
            val isTv = (resources.configuration.uiMode and Configuration.UI_MODE_TYPE_MASK) ==
                Configuration.UI_MODE_TYPE_TELEVISION || packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK)
            // On phones prefer decoding compressed sound to PCM rather than relying on
            // device-specific Dolby/DTS support. On TVs preserve hardware/passthrough priority.
            val renderers = DefaultRenderersFactory(this)
                .setEnableDecoderFallback(true)
                .setExtensionRendererMode(if (isTv) DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON
                    else DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER)
            val p = ExoPlayer.Builder(this, renderers)
                .setMediaSourceFactory(DefaultMediaSourceFactory(DefaultDataSource.Factory(this, http)))
                .build()
            player = p
            view.player = p
            val langs = intent.getStringArrayListExtra("languages").orEmpty()
            p.trackSelectionParameters = p.trackSelectionParameters.buildUpon()
                .setPreferredAudioLanguages("en", "eng")
                .setPreferredTextLanguages(*langs.toTypedArray())
                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, langs.isEmpty())
                .build()
            p.addListener(object : MediaPlayer.Listener {
                override fun onTracksChanged(tracks: Tracks) = describeAudio(tracks)

                override fun onPlaybackStateChanged(state: Int) {
                    if (state == MediaPlayer.STATE_READY) started = true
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
        if (audio.isEmpty()) return
        val selected = audio.flatMap { g ->
            (0 until g.length).filter { g.isTrackSelected(it) }.map { g.getTrackFormat(it) }
        }
        val formats = if (selected.isNotEmpty()) selected else audio.flatMap { g ->
            (0 until g.length).map { g.getTrackFormat(it) }
        }
        val codecs = formats.map { f ->
            listOfNotNull(f.sampleMimeType?.substringAfter('/') ?: "unknown",
                f.channelCount.takeIf { it > 0 }?.let { "${it}ch" }).joinToString(" ")
        }.distinct().joinToString(", ")
        val ffmpeg = if (runCatching { FfmpegLibrary.isAvailable() }.getOrDefault(false))
            "FFmpeg ready" else "FFmpeg unavailable"
        val report = (if (selected.isEmpty()) "No audio selected: " else "Audio: ") +
            codecs + " · " + ffmpeg
        if (report == lastAudioReport) return
        lastAudioReport = report
        Log.i("ClassicPlayerAudio", report)
        Toast.makeText(this, report, Toast.LENGTH_LONG).show()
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
