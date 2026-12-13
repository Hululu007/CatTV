package com.github.avbox.osc.ui.components

import org.junit.Assert.assertEquals
import org.junit.Test

class HeroSpotlightHeightTest {

    @Test
    fun pinnedPosterFadesByHalfHeight() {
        assertEquals(1f, pinnedArtworkOpacity(0, 1000f), .001f)
        assertEquals(.5f, pinnedArtworkOpacity(260, 1000f), .001f)
        assertEquals(0f, pinnedArtworkOpacity(520, 1000f), .001f)
        assertEquals(0f, pinnedArtworkOpacity(850, 1000f), .001f)
    }

    @Test
    fun halfSpeedPanIsContinuousAcrossPageBoundary() {
        assertEquals(0f, posterShift(5, 5, 0f, 400f), .001f)
        assertEquals(100f, posterShift(5, 5, .5f, 400f), .001f)
        assertEquals(100f, posterShift(5, 6, -.5f, 400f), .001f)
        assertEquals(-100f, posterShift(6, 5, .5f, 400f), .001f)
        assertEquals(200f, posterShift(2, 6, 0f, 400f), .001f)
    }

    @Test
    fun shortScreenClampsToMinHeight() {
        assertEquals(360f, heroSpotlightHeight(600).value, 0.01f)
    }

    @Test
    fun normalScreenFollowsRatio() {
        assertEquals(464f, heroSpotlightHeight(800).value, 0.01f)
    }

    @Test
    fun dualAtmosphereUsesTallerHeroWithinBounds() {
        assertEquals(544f, heroSpotlightHeight(800, true).value, 0.01f)
        assertEquals(560f, heroSpotlightHeight(1000, true).value, 0.01f)
    }

    @Test
    fun tallScreenClampsToMaxHeight() {
        assertEquals(560f, heroSpotlightHeight(1400).value, 0.01f)
    }
}
