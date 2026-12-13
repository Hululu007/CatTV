package com.github.avbox.osc.bean

internal object DanmuEpisodeNumber {
    private val seasonEpisode = Regex("(?i)(?:s\\d+\\s*e|\\d+\\s*x)\\s*(\\d+)")
    private val labelled = Regex("(?i)(?:第\\s*|episodes?\\s*|ep\\.?\\s*|e)(\\d+)(?:\\s*[集话話期]|\\b)")
    private val chinese = Regex("第\\s*([零〇一二两兩三四五六七八九十百]+)\\s*[集话話期]")
    private val leading = Regex("^\\s*(\\d{1,4})(?=\\s|[.、_:\\-集话話期]|$)")

    fun parse(text: String?): Int {
        val value = text?.trim().orEmpty()
        for (pattern in listOf(seasonEpisode, labelled)) {
            pattern.find(value)?.groupValues?.get(1)?.toIntOrNull()?.takeIf { it > 0 }?.let { return it }
        }
        chinese.find(value)?.groupValues?.get(1)?.let { token ->
            var total = 0
            var digit = 0
            for (char in token) {
                when (char) {
                    '十', '百' -> { total += digit.coerceAtLeast(1) * if (char == '十') 10 else 100; digit = 0 }
                    else -> digit = when (char) {
                        '零', '〇' -> 0
                        '一' -> 1
                        '二', '两', '兩' -> 2
                        '三' -> 3
                        '四' -> 4
                        '五' -> 5
                        '六' -> 6
                        '七' -> 7
                        '八' -> 8
                        '九' -> 9
                        else -> return -1
                    }
                }
            }
            return (total + digit).takeIf { it > 0 } ?: -1
        }
        return leading.find(value)?.groupValues?.get(1)?.toIntOrNull()?.takeIf { it in 1..999 } ?: -1
    }
}
