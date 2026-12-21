package app.stremiolite

import android.content.Intent

/** Production updater deliberately disabled: install experimental builds manually. */
object Updates {
    val available: Int? get() = null
    fun checkNow(app: MainActivity, done: () -> Unit) {
        app.toast("Experimental builds are updated manually from GitHub.")
    }
    fun check(done: () -> Unit) = Unit
    fun install(app: MainActivity) {
        app.toast("Experimental builds are updated manually from GitHub.")
    }
    fun status(app: MainActivity, intent: Intent?): Boolean = false
}
