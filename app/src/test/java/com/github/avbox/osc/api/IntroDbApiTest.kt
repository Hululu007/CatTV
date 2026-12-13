package com.github.avbox.osc.api

import com.github.avbox.osc.player.SkipSegmentKind
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], application = android.app.Application::class)
class IntroDbApiTest {
    @Test fun nullIntroStartAndNullCreditsEndUseMediaBoundaries() {
        val body = """{"type":"tv","intro":[{"start_ms":null,"end_ms":60000}],"credits":[{"start_ms":1740000,"end_ms":null}]}"""
        val segments = IntroDbApi.parse(body, "tv", 1800000)
        assertEquals(2, segments.size)
        assertEquals(0L, segments.first().startMs)
        assertEquals(1800000L, segments.last().endMs)
        assertEquals(SkipSegmentKind.OUTRO, segments.last().kind)
    }
    @Test fun rejectsMovieTvMismatch() {
        assertTrue(IntroDbApi.parse("""{"type":"movie","intro":[{"start_ms":0,"end_ms":5000}]}""", "tv", 100000).isEmpty())
    }
    @Test fun invalidEntriesDoNotBecomeValidSkipTargets() {
        val body = """{"type":"tv","intro":[{}, {"start_ms":10,"end_ms":9}, {"start_ms":-1,"end_ms":100}],"credits":[{"start_ms":null,"end_ms":null}]}"""
        assertTrue(IntroDbApi.parse(body, "tv", 100000).isEmpty())
    }
    @Test fun overlappingCreditsAreNotAutomaticallyMergedAcrossScenes() {
        val body = """{"type":"movie","credits":[{"start_ms":80000,"end_ms":95000},{"start_ms":90000,"end_ms":100000}]}"""
        assertTrue(IntroDbApi.parse(body, "movie", 100000).isEmpty())
    }
}
