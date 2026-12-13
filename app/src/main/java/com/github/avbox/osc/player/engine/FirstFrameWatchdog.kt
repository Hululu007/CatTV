package com.github.avbox.osc.player.engine

internal class FirstFrameWatchdog(private val timeoutMs: Long = 15_000, private val minimumProgressMs: Long = 3_000) {
    private var firstFrame = false
    private var reported = false
    private var waitingSince = -1L
    private var startPosition = 0L
    val awaitingFrame: Boolean get() = !firstFrame && !reported

    fun reset() {
        firstFrame = false
        reported = false
        resetWindow()
    }

    fun rendered() { firstFrame = true; resetWindow() }

    fun resetWindow() { waitingSince = -1L }

    fun timedOut(nowMs: Long, positionMs: Long, playing: Boolean, hasVideo: Boolean, surfaceReady: Boolean): Boolean {
        if (firstFrame || reported) return false
        if (!playing || !hasVideo || !surfaceReady) { resetWindow(); return false }
        if (waitingSince < 0 || positionMs < startPosition || nowMs < waitingSince) {
            waitingSince = nowMs
            startPosition = positionMs
            return false
        }
        if (nowMs - waitingSince < timeoutMs || positionMs - startPosition < minimumProgressMs) return false
        reported = true
        return true
    }
}

internal class FirstFrameTimeoutException : RuntimeException("Video playback advanced without rendering its first frame")
