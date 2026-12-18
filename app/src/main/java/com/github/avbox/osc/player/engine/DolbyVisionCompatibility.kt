package com.github.avbox.osc.player.engine

import android.content.Context
import androidx.media3.common.Format
import androidx.media3.common.MimeTypes
import androidx.media3.common.util.CodecSpecificDataUtil
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import com.github.avbox.osc.util.AppLog

internal class DolbyVisionCompatibility(private val context: Context) {
    private val plans = LinkedHashMap<Format, Format?>()

    fun adaptedFormat(format: Format): Format? = synchronized(plans) {
        if (plans.containsKey(format)) return@synchronized plans[format]
        val result = resolve(format)
        if (plans.size >= 32) plans.clear()
        plans[format] = result
        result
    }

    private fun resolve(format: Format): Format? {
        if (format.sampleMimeType != MimeTypes.VIDEO_DOLBY_VISION || format.drmInitData != null) return null
        val codecParts = format.codecs?.split(',')?.map { it.trim().lowercase() }
            ?.singleOrNull { it.startsWith("dvhe.") || it.startsWith("dvh1.") }?.split('.') ?: return null
        if (codecParts.size != 3 || codecParts[0] !in setOf("dvhe", "dvh1") || codecParts[1].toIntOrNull() != 7) return null
        val level = codecParts[2].toIntOrNull()?.takeIf { it in 1..13 } ?: return null
        if (supportsNative(format)) return null
        val initialization = format.initializationData
        val recordIndex = initialization.indexOfLast {
            it.size == 24 && it[0] == 1.toByte() && ((it[2].toInt() and 0xfe) shr 1) == 7
        }
        if (recordIndex < 0) return null
        val record = CodecSpecificDataUtil.buildDolbyVisionInitializationData(8, level)
        record[4] = ((record[4].toInt() and 0x0f) or 0x10).toByte()
        val adapted = format.buildUpon()
            .setCodecs("${codecParts[0]}.08.${codecParts[2]}")
            .setInitializationData(initialization.mapIndexed { index, bytes -> if (index == recordIndex) record else bytes })
            .build()
        if (!DolbyVisionRpu.available || !supportsNative(adapted)) {
            // Only use the HDR10 base layer when this stream actually carries one.
            val recordFlags = initialization[recordIndex][3].toInt()
            if (recordFlags and 1 == 0 || initialization.size <= 1) return null
            val base = format.buildUpon().setSampleMimeType(MimeTypes.VIDEO_H265)
                .setCodecs(null).setInitializationData(initialization.filterIndexed { i,_ -> i != recordIndex }).build()
            return try {
                base.takeIf { MediaCodecSelector.DEFAULT.getDecoderInfos(MimeTypes.VIDEO_H265,false,false)
                    .any { decoder -> decoder.hardwareAccelerated && decoder.isFormatSupported(context,base) } }
            } catch (_:Exception) { null }
        }
        AppLog.i("echo-dovi-plan: profile=7 target=8.1 size=${format.width}x${format.height} level=$level")
        return adapted
    }

    private fun supportsNative(format: Format): Boolean = try {
        val profile = CodecSpecificDataUtil.getCodecProfileAndLevel(format)?.first
        profile != null && MediaCodecSelector.DEFAULT.getDecoderInfos(MimeTypes.VIDEO_DOLBY_VISION, false, false).any {
            it.profileLevels.any { entry -> entry.profile == profile } && it.isFormatSupported(context, format)
        }
    } catch (error: Exception) {
        AppLog.e("echo-dovi-capability-query", error)
        false
    }
}
