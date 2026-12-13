package com.github.avbox.osc.player

internal enum class SkipSegmentKind { INTRO, OUTRO }

internal data class SkipSegment(val kind: SkipSegmentKind, val startMs: Long, val endMs: Long)

internal object SkipSegmentPolicy {
    fun validated(segments: List<SkipSegment>, durationMs: Long, referenceDurationMs: Long? = null): List<SkipSegment> {
        if (durationMs <= 0) return emptyList()
        if (referenceDurationMs != null) {
            if (referenceDurationMs <= 0) return emptyList()
            val tolerance = maxOf(30_000L, durationMs / 100 * 3)
            val difference = if (durationMs >= referenceDurationMs) durationMs - referenceDurationMs else referenceDurationMs - durationMs
            if (difference > tolerance) return emptyList()
        }
        val valid = segments.distinct().filter {
            it.startMs >= 0 && it.endMs > it.startMs && it.endMs <= durationMs &&
                it.endMs - it.startMs <= durationMs / 2
        }.sortedBy { it.startMs }
        return valid.filter { candidate -> valid.none { other ->
            candidate != other && candidate.startMs < other.endMs && other.startMs < candidate.endMs
        } }
    }

    fun active(segments: List<SkipSegment>, positionMs: Long): SkipSegment? =
        segments.singleOrNull { positionMs >= it.startMs && positionMs < it.endMs }
}
