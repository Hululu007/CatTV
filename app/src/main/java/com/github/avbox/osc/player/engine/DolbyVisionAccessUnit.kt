package com.github.avbox.osc.player.engine

import java.io.ByteArrayOutputStream

internal object DolbyVisionAccessUnit {
    private const val MAX_SAMPLE_BYTES = 32 * 1024 * 1024

    fun convertProfile7(sample: ByteArray, convertRpu: (ByteArray) -> ByteArray?): ByteArray? =
        filterLayers(sample,convertRpu)

    fun hdr10Base(sample: ByteArray): ByteArray? = filterLayers(sample,null)

    private fun filterLayers(sample: ByteArray, convertRpu: ((ByteArray) -> ByteArray?)?): ByteArray? {
        if (sample.size < 6 || sample.size > MAX_SAMPLE_BYTES) return null
        val first = startCodeLength(sample, 0)
        if (first == 0) return null
        val output = ByteArrayOutputStream(sample.size)
        var start = 0
        while (start < sample.size) {
            val prefix = startCodeLength(sample, start)
            val payload = start + prefix
            if (prefix == 0 || payload + 2 > sample.size) return null
            var end = payload + 2
            while (end < sample.size && startCodeLength(sample, end) == 0) end++
            val type = (sample[payload].toInt() and 0x7e) shr 1
            when (type) {
                62 -> if (convertRpu != null) {
                    val converted = convertRpu(sample.copyOfRange(payload, end)) ?: return null
                    if (converted.size < 2 || converted.size > 1024 * 1024 ||
                        (converted[0].toInt() and 0x7e) shr 1 != 62) return null
                    output.write(sample, start, prefix)
                    output.write(converted)
                }
                63 -> Unit
                else -> output.write(sample, start, end - start)
            }
            start = end
        }
        return output.toByteArray()
    }

    private fun startCodeLength(data: ByteArray, offset: Int): Int {
        if (offset + 3 > data.size || data[offset] != 0.toByte() || data[offset + 1] != 0.toByte()) return 0
        if (data[offset + 2] == 1.toByte()) return 3
        return if (offset + 4 <= data.size && data[offset + 2] == 0.toByte() && data[offset + 3] == 1.toByte()) 4 else 0
    }
}
