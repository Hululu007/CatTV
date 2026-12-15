package com.github.avbox.osc.player.engine

internal class VideoStallException : RuntimeException("Video output stalled while input advanced")

// A clock alone cannot distinguish a decoder stall from a sparse video track.
internal class VideoStallGuard {
    private var start = -1L
    private var position = 0L
    private var frames = 0
    private var input = 0
    private var previous = 0L
    private var reported = false

    fun reset() { start = -1; reported = false }

    fun sample(now: Long, pos: Long, rendered: Int, queued: Int): Boolean {
        if (reported) return false
        if (start < 0 || rendered != frames || queued < input || pos <= previous ||
            pos - previous > 5000 || now < start) {
            start = now
            position = pos
            frames = rendered
            input = queued
        }
        previous = pos
        reported = now - start >= 15000 && pos - position >= 6000 && queued - input >= 24
        return reported
    }
}
