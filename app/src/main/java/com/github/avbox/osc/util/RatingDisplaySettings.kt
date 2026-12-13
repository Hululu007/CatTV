package com.github.avbox.osc.util

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

object RatingDisplaySettings {
    val platforms = listOf("imdb", "tmdb", "douban", "trakt", "tomatoes", "popcorn", "metacritic")
    private var hidden by mutableStateOf(KV.get("rating_display_hidden", "").split(',').filter { it in platforms }.toSet())
    private var savedOrder by mutableStateOf(KV.get("rating_display_order", "").split(',').filter { it in platforms }.distinct())
    val order: List<String> get() = savedOrder + platforms.filter { it !in savedOrder }
    fun visible(platform: String): Boolean = platform !in hidden
    fun setVisible(platform: String, visible: Boolean) {
        if (platform !in platforms) return
        val next = if (visible) hidden - platform else hidden + platform
        if (KV.put("rating_display_hidden", next.joinToString(","))) hidden = next
    }
    fun moveUp(platform: String) {
        val next = order.toMutableList()
        val index = next.indexOf(platform)
        if (index <= 0) return
        java.util.Collections.swap(next, index, index - 1)
        if (KV.put("rating_display_order", next.joinToString(","))) savedOrder = next
    }
}
