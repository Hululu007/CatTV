package com.github.avbox.osc.util

import android.app.Application
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, manifest = Config.NONE, sdk = [35])
class CatTvUpdaterTest {
    private val url = "https://github.com/cx342662/CatTV/releases/download/v1.4.0/mobile.apk"

    @Test fun onlyPublicProjectApksUseProxy() {
        assertEquals(listOf("https://gh-proxy.com/$url", url), CatTvUpdater.downloadUrls(url, true))
        assertEquals(listOf(url), CatTvUpdater.downloadUrls(url, false))
        assertEquals(listOf("$url?sig=test"), CatTvUpdater.downloadUrls("$url?sig=test", true))
        assertTrue(runCatching { CatTvUpdater.downloadUrls("https://example.org/app.apk", true) }.isFailure)
    }

    @Test fun proxyFailureRetriesOriginalOnce() = kotlinx.coroutines.runBlocking {
        val calls = mutableListOf<String>()
        val result = CatTvUpdater.downloadWithFallback(url,true) {
            calls.add(it)
            if (it != url) error("bad digest")
            "ok"
        }
        assertEquals("ok", result)
        assertEquals(listOf("https://gh-proxy.com/$url", url), calls)
    }

    @Test fun cancelledDownloadDoesNotRetry() = kotlinx.coroutines.runBlocking {
        var calls = 0
        val result = runCatching {
            CatTvUpdater.downloadWithFallback<Unit>(url, true) {
                calls++
                throw kotlinx.coroutines.CancellationException()
            }
        }
        assertTrue(result.exceptionOrNull() is kotlinx.coroutines.CancellationException)
        assertEquals(1, calls)
    }

    @Test fun tvLatestDoesNotHideMobileUpdate() {
        val releases = JSONArray("""[{"tag_name":"tv-arm32-v70"},{"tag_name":"v1.3.4"},{"tag_name":"v1.3.5","body":"评分修复"}]""")
        val selected = CatTvUpdater.selectMobileRelease(releases)
        assertEquals("v1.3.5", selected?.getString("tag_name"))
        assertEquals("评分修复", selected?.getString("body"))
    }
    @Test fun draftAndPrereleaseAreNotOffered() {
        val releases = JSONArray("""[{"tag_name":"v1.4.0","draft":true},{"tag_name":"v1.3.9","prerelease":true},{"tag_name":"v1.3.5"}]""")
        assertEquals("v1.3.5", CatTvUpdater.selectMobileRelease(releases)?.getString("tag_name"))
    }
}
