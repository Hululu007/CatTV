package com.github.avbox.osc.player.engine

import org.junit.Assert.*
import org.junit.Test

class VideoStallGuardTest {
    @Test fun stalledOutputReportsOnce() {
        val g = VideoStallGuard()
        for(i in 0..20) assertEquals(i == 15,g.sample(i*1000L,i*1000L,10,i*3))
    }

    @Test fun sparseAndRenderingStreamsAreIgnored() {
        for(mode in 0..2) {
            val g = VideoStallGuard()
            for(i in 0..50) assertFalse(g.sample(i*1000L,if(mode==2) 0L else i*1000L,
                if(mode==0) i else 1,if(mode==1) 1 else i*3))
        }
    }

    @Test fun seekOrSurfaceChangeRestartsWindow() {
        val g = VideoStallGuard()
        for(i in 0..35) {
            if(i==24) g.reset()
            assertFalse(g.sample(i*1000L,i*1000L + if(i>=12) 60000L else 0L,8,i*5))
        }
    }
}
