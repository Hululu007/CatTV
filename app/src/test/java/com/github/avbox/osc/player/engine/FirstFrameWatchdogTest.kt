package com.github.avbox.osc.player.engine

import org.junit.Assert.*
import org.junit.Test

class FirstFrameWatchdogTest {
    @Test fun reportsOnlyOnceWhenVideoAdvancesWithoutAFrame() {
        val guard = FirstFrameWatchdog()
        assertTrue(guard.awaitingFrame)
        assertFalse(guard.timedOut(0, 100_000, true, true, true))
        assertFalse(guard.timedOut(14_999, 115_000, true, true, true))
        assertTrue(guard.timedOut(15_000, 115_001, true, true, true))
        assertFalse(guard.awaitingFrame)
        assertFalse(guard.timedOut(30_000, 130_000, true, true, true))
    }
    @Test fun pauseBufferingAudioAndMissingSurfaceDoNotAccumulateTime() {
        for (condition in listOf(Triple(false, true, true), Triple(true, false, true), Triple(true, true, false))) {
            val guard = FirstFrameWatchdog()
            guard.timedOut(0, 0, true, true, true)
            assertFalse(guard.timedOut(14_000, 14_000, condition.first, condition.second, condition.third))
            assertFalse(guard.timedOut(30_000, 15_000, true, true, true))
            assertTrue(guard.timedOut(45_000, 30_000, true, true, true))
        }
    }
    @Test fun renderedFrameAndStationaryPlaybackPreventFalseAlarms() {
        val guard = FirstFrameWatchdog()
        guard.timedOut(0, 0, true, true, true)
        assertFalse(guard.timedOut(30_000, 0, true, true, true))
        guard.rendered()
        assertFalse(guard.awaitingFrame)
        assertFalse(guard.timedOut(60_000, 60_000, true, true, true))
    }
    @Test fun surfaceChangesAndNewContentResetTheObservationWindow() {
        val guard = FirstFrameWatchdog()
        guard.timedOut(0, 0, true, true, true)
        guard.resetWindow()
        assertFalse(guard.timedOut(30_000, 30_000, true, true, true))
        guard.rendered()
        guard.reset()
        assertFalse(guard.timedOut(60_000, 60_000, true, true, true))
        assertTrue(guard.timedOut(75_000, 75_000, true, true, true))
    }
}
