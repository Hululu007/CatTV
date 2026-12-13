package com.github.avbox.osc.bean

import org.junit.Assert.assertEquals
import org.junit.Test

class DanmuEpisodeNumberTest {
    @Test fun separatesSeasonFromEpisode() {
        assertEquals(2, DanmuEpisodeNumber.parse("S01E02 1080P"))
        assertEquals(12, DanmuEpisodeNumber.parse("2x12"))
    }

    @Test fun ignoresQualityAndYearWhenEpisodeIsLabelled() {
        assertEquals(3, DanmuEpisodeNumber.parse("2026 第03集 4K"))
        assertEquals(7, DanmuEpisodeNumber.parse("EP.07 2160P"))
        assertEquals(12, DanmuEpisodeNumber.parse("第十二集"))
        assertEquals(105, DanmuEpisodeNumber.parse("第一百零五话"))
    }

    @Test fun refusesUnlabelledQualityOrMovieYears() {
        assertEquals(-1, DanmuEpisodeNumber.parse("1080P"))
        assertEquals(-1, DanmuEpisodeNumber.parse("2026"))
        assertEquals(-1, DanmuEpisodeNumber.parse("电影 4K"))
        assertEquals(2, DanmuEpisodeNumber.parse("02 - 开始"))
    }
}
