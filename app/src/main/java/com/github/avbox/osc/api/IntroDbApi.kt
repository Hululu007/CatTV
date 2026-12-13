package com.github.avbox.osc.api

import com.github.avbox.osc.player.SkipSegment
import com.github.avbox.osc.player.SkipSegmentKind
import com.github.avbox.osc.player.SkipSegmentPolicy
import com.github.avbox.osc.util.AppLog
import com.github.avbox.osc.util.net.Http
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.withTimeoutOrNull
import okhttp3.HttpUrl.Companion.toHttpUrl
import org.json.JSONObject

internal object IntroDbApi {
    suspend fun segments(tmdbId: Int, mediaType: String, durationMs: Long, season: Int? = null, episode: Int? = null): List<SkipSegment> {
        if (tmdbId <= 0 || durationMs <= 0 || mediaType !in listOf("movie", "tv")) return emptyList()
        if (mediaType == "tv" && (season == null || season < 0 || episode == null || episode <= 0)) return emptyList()
        val url = "https://api.theintrodb.org/v4/media".toHttpUrl().newBuilder()
            .addQueryParameter("tmdb_id", tmdbId.toString())
            .addQueryParameter("duration_ms", durationMs.toString())
        if (mediaType == "tv") {
            url.addQueryParameter("season", season.toString()).addQueryParameter("episode", episode.toString())
        }
        return try {
            withTimeoutOrNull(8_000) {
                parse(Http.getLimitedUtf8(url.build().toString(), 256 * 1024L), mediaType, durationMs)
            }.orEmpty()
        } catch (cancelled: CancellationException) {
            throw cancelled
        } catch (error: com.github.avbox.osc.util.net.HttpException) {
            if (error.code != 404) AppLog.e("IntroDB HTTP " + error.code)
            emptyList()
        } catch (error: java.io.IOException) {
            AppLog.e("IntroDB request failed: " + error.javaClass.simpleName)
            emptyList()
        } catch (error: org.json.JSONException) {
            AppLog.e("IntroDB response could not be parsed")
            emptyList()
        } catch (error: IllegalArgumentException) {
            AppLog.e("IntroDB response rejected")
            emptyList()
        }
    }

    internal fun parse(body: String, mediaType: String, durationMs: Long): List<SkipSegment> {
        val root = JSONObject(body)
        if (root.optString("type") != mediaType) return emptyList()
        val segments = buildList {
            for ((field, kind) in listOf("intro" to SkipSegmentKind.INTRO, "credits" to SkipSegmentKind.OUTRO)) {
                val entries = root.optJSONArray(field) ?: continue
                for (index in 0 until entries.length()) {
                    val entry = entries.optJSONObject(index) ?: continue
                    val start = if (entry.isNull("start_ms") && kind == SkipSegmentKind.INTRO) 0L else entry.optLong("start_ms", -1)
                    val end = if (entry.isNull("end_ms") && kind == SkipSegmentKind.OUTRO) durationMs else entry.optLong("end_ms", -1)
                    add(SkipSegment(kind, start, end))
                }
            }
        }
        return SkipSegmentPolicy.validated(segments, durationMs)
    }
}
