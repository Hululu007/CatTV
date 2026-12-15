package com.github.avbox.osc.ui

import android.net.Uri
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.shape.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.github.avbox.osc.bean.DoubanReview

@Composable
internal fun DoubanReviewLinks(vm: DetailViewModel, title: String) {
    var subject by remember { mutableStateOf<String?>(null) }
    var tab by remember { mutableStateOf<Boolean?>(null) }
    val cache = remember { mutableStateMapOf<Boolean, List<DoubanReview>>() }
    var loading by remember { mutableStateOf(false) }
    var retry by remember { mutableIntStateOf(0) }
    LaunchedEffect(tab, retry) {
        val selected = tab ?: return@LaunchedEffect
        if (selected in cache) return@LaunchedEffect
        loading = true
        try {
            val id = subject ?: vm.reviewSubject()
            subject = id
            cache[selected] = id?.let { vm.loadReviews(it, selected) }.orEmpty()
        } finally { loading = false }
    }
    val path = if (tab == true) "reviews" else "comments"
    val url = subject?.let { "https://movie.douban.com/subject/$it/$path/" }
        ?: "https://search.douban.com/movie/subject_search?search_text=" + Uri.encode(title)
    val handler = LocalUriHandler.current
    val context = LocalContext.current
    fun open(link: String) {
        try { handler.openUri(link) } catch (_: IllegalArgumentException) {
            android.widget.Toast.makeText(context, "未找到浏览器", android.widget.Toast.LENGTH_SHORT).show()
        }
    }
    Column(Modifier.fillMaxWidth().padding(vertical = 16.dp)) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("豆瓣评论", Modifier.weight(1f), style = MaterialTheme.typography.titleLarge)
            TextButton({ open(url) }) { Text("在豆瓣打开 ↗") }
        }
        Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(false, true).forEach { long ->
                FilterChip(tab == long, {
                    if (tab == long && cache[long]?.isEmpty() == true) { cache.remove(long); retry++ }
                    tab = long
                }, { Text(if (long) "长评" else "短评") }, shape = CircleShape)
            }
        }
        val rows = tab?.let { cache[it] }
        when {
            tab == null -> Text("选择短评或长评，查看豆瓣用户的观点", Modifier.padding(horizontal = 16.dp), style = MaterialTheme.typography.bodySmall)
            loading || rows == null -> LinearProgressIndicator(Modifier.fillMaxWidth().padding(16.dp))
            rows.isEmpty() -> TextButton({ cache.remove(tab!!); retry++ }) { Text("暂未读取到评论，点击重试") }
            else -> key(tab) { ReviewCards(rows) { open(it.link ?: url) } }
        }
    }
}

@Composable
internal fun ReviewCards(rows: List<DoubanReview>, onOpen: (DoubanReview) -> Unit) {
    val colors = MaterialTheme.colorScheme
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val width = (maxWidth * .81f).coerceAtMost(380.dp)
        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            items(rows) { review ->
                Surface(onClick = { onOpen(review) }, modifier = Modifier.width(width),
                    color = colors.surfaceContainer.copy(alpha = .92f), contentColor = colors.onSurface,
                    shape = RoundedCornerShape(22.dp), border = BorderStroke(1.dp, colors.outlineVariant.copy(alpha = .45f))) {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Box(Modifier.size(36.dp).background(colors.secondaryContainer, CircleShape), contentAlignment = Alignment.Center) {
                                Text(review.author.take(1).ifBlank { "豆" }, color = colors.onSecondaryContainer)
                            }
                            Column(Modifier.weight(1f)) {
                                Text(review.author.ifBlank { "豆瓣用户" }, maxLines = 1, overflow = TextOverflow.Ellipsis, fontWeight = FontWeight.SemiBold)
                                Text(review.date, style = MaterialTheme.typography.labelSmall, color = colors.onSurfaceVariant)
                            }
                            review.stars?.let { Text("★".repeat(it) + "☆".repeat(5-it),
                                color = if (colors.surface.luminance() > .5f) Color(0xFF965600) else Color(0xFFFFC65B)) }
                        }
                        if (review.title.isNotBlank()) Text(review.title, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(review.text, style = MaterialTheme.typography.bodyMedium, minLines = 4, maxLines = 6, overflow = TextOverflow.Ellipsis)
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(if (review.votes.isBlank()) "豆瓣" else review.votes + " 人觉得有用", style = MaterialTheme.typography.labelMedium, color = colors.onSurfaceVariant)
                            Text("查看原文 ↗", style = MaterialTheme.typography.labelMedium, color = colors.primary)
                        }
                    }
                }
            }
        }
    }
}
