package com.github.avbox.osc.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.pager.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.*
import com.github.avbox.osc.bean.Movie
import kotlin.math.abs

@Composable
internal fun ShowcaseCards(layout: Int, videos: List<Movie.Video>, edge: Dp,
    click: (Movie.Video) -> Unit, hold: (Movie.Video) -> Unit, active: (Movie.Video) -> Unit) {
    val loop = layout in 22..27 && videos.size > 2
    val start = if (loop) Int.MAX_VALUE / 2 / videos.size * videos.size else 0
    val pager = key(layout, videos.size) {
        rememberPagerState(initialPage = start) { if (loop) Int.MAX_VALUE else videos.size }
    }
    val prefs = LocalCardPresentation.current
    LaunchedEffect(pager.settledPage, videos) { videos.getOrNull(pager.settledPage % videos.size)?.let(active) }
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val space = (maxWidth - edge * 2).coerceAtLeast(1.dp)
        val wheel = layout in 22..27
        val width = when (layout) {
            20 -> minOf(space, minOf(space * .92f, 520.dp) * prefs.scale)
            21 -> minOf(space, 328.dp * prefs.scale)
            23 -> minOf(space * .42f, 155.dp) * prefs.scale
            25 -> minOf(space * .39f, 154.dp) * prefs.scale
            26 -> minOf(space * .48f, 194.dp) * prefs.scale
            27 -> minOf(space * .68f, 342.dp) * prefs.scale
            24 -> minOf(space * .92f, minOf(space * .79f, 390.dp) * prefs.scale)
            else -> minOf(space * .53f, 186.dp) * prefs.scale
        }
        val inset = if (wheel) (maxWidth-width)/2 else edge
        HorizontalPager(state = pager, pageSize = PageSize.Fixed(width),
            contentPadding = PaddingValues(horizontal = inset), pageSpacing = if (wheel) 0.dp else 12.dp,
            verticalAlignment = Alignment.CenterVertically) { page ->
            val movie = videos.getOrNull(page % videos.size) ?: return@HorizontalPager
            fun offset() = (page - pager.currentPage - pager.currentPageOffsetFraction).coerceIn(-1f,1f)
            val motion = Modifier.width(width).graphicsLayer {
                val delta = offset()
                val d = abs(delta)
                if (layout == 25) {
                    scaleX = .95f - .1f*d
                    scaleY = 1f - .18f*d
                    translationY = size.height * .05f * d
                    alpha = 1f - .32f*d
                } else if (layout == 26) {
                    rotationZ = delta * -7f
                    scaleX = .91f - d * .09f
                    scaleY = .93f - d * .13f
                    translationY = size.height * .035f * d
                } else if (layout == 27) {
                    transformOrigin = TransformOrigin(if (delta < 0f) 1f else 0f, .5f)
                    cameraDistance = 4f * size.width
                    rotationY = delta * 49f
                    scaleY = 1f - d * .12f
                    alpha = 1f - d * .28f
                } else if (layout == 23) {
                    rotationZ = delta * 11f
                    translationY = size.height * .094f * d
                    scaleX = 1f - d * .21f
                    scaleY = 1f - d * .3f
                    alpha = 1f - d * .21f
                } else if (layout == 24) {
                    scaleX = .97f
                    scaleY = 1f - d * .14f
                } else if (wheel) {
                    rotationY = -delta * 34f
                    cameraDistance = density * 740f
                    translationX = -delta * size.width * .045f
                    scaleY = 1f - d * .18f
                    alpha = 1f - d * .20f
                } else scaleY = 1f - d * .04f
            }
            PressableCard({ click(movie) }, motion, RoundedCornerShape(if (layout == 21) 12.dp else 18.dp),
                onLongClick = { hold(movie) }) {
                when (layout) {
                    20 -> FeatureFrame(movie, width, page, videos.size)
                    21 -> AdmissionTicket(movie, width, page)
                    25 -> MirrorPoster(movie, width)
                    26 -> Column(Modifier.fillMaxWidth().background(Color(0xFFFFF8EA)).padding(8.dp)) {
                        Box(Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(10.dp))) { Cover(movie) }
                        Row(Modifier.fillMaxWidth().padding(vertical=9.dp, horizontal=4.dp),
                            verticalAlignment=Alignment.CenterVertically, horizontalArrangement=Arrangement.spacedBy(5.dp)) {
                            if (prefs.title) Text(movie.name.orEmpty(),Modifier.weight(1f),color=Color(0xFF322820),
                                fontFamily=FontFamily.Serif,fontWeight=FontWeight.Bold,fontSize=14.sp,
                                maxLines=1,overflow=TextOverflow.Ellipsis)
                            if (prefs.year && movie.year > 0) Text(movie.year.toString(),color=Color(0xFF805436),
                                fontFamily=FontFamily.Monospace,fontSize=11.sp,maxLines=1)
                        }
                    }
                    27 -> Box(Modifier.fillMaxWidth().aspectRatio(1.65f)) {
                        Cover(movie)
                        Box(Modifier.matchParentSize().background(Brush.verticalGradient(
                            .28f to Color.Transparent, 1f to Color(0xED0B0912))))
                        Column(Modifier.align(Alignment.BottomStart).padding(14.dp)) {
                            Caption(movie, Color.White, Color(0xFFFFCA83))
                        }
                        Box(Modifier.matchParentSize().graphicsLayer { alpha = abs(offset()) }
                            .background(Brush.horizontalGradient(listOf(Color(0x99000000),Color.Transparent,Color(0x99000000)))))
                    }
                    24 -> Box(Modifier.fillMaxWidth().aspectRatio(1.94f)) {
                        Box(Modifier.matchParentSize().graphicsLayer {
                            scaleX = 1.24f
                            scaleY = 1.24f
                            translationX = -offset() * size.width * .115f
                        }) { CardArtwork(movie, zoom = 1.24f) }
                        Box(Modifier.matchParentSize().background(Brush.horizontalGradient(
                            0f to Color(0xDD09111D), .84f to Color.Transparent)))
                        Column(Modifier.align(Alignment.BottomStart).fillMaxWidth(.8f)
                            .graphicsLayer { translationX = offset() * size.width * .13f }
                            .padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Box(Modifier.size(26.dp, 3.dp).background(Color(0xFFFFCD87), RoundedCornerShape(50)))
                            Caption(movie, Color.White, Color(0xFFFFDBAC))
                        }
                    }
                    else -> Box(Modifier.fillMaxWidth().aspectRatio(2f/3f)) {
                        Cover(movie)
                        if (prefs.title || prefs.year && movie.year > 0) {
                            Box(Modifier.matchParentSize().background(Brush.verticalGradient(
                                .55f to Color.Transparent, 1f to Color(0xF5080B12))))
                            Column(Modifier.align(Alignment.BottomStart).padding(14.dp)) {
                                Caption(movie, Color.White, Color(0xFFB5E9E2))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MirrorPoster(movie: Movie.Video, width: Dp) {
    val height = width * 1.5f
    Box(Modifier.fillMaxWidth().height(height * 1.2f)) {
        Box(Modifier.fillMaxWidth().height(height).clip(RoundedCornerShape(14.dp))) {
            Cover(movie)
            Box(Modifier.matchParentSize().background(Brush.verticalGradient(
                .56f to Color.Transparent, 1f to Color(0xEA09101B))))
            Column(Modifier.align(Alignment.BottomStart).padding(10.dp)) {
                Caption(movie, Color.White, Color(0xFFB8EEE6))
            }
        }
        Box(Modifier.fillMaxWidth().height(height*.2f).align(Alignment.BottomCenter)
            .graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }
            .drawWithContent {
                drawContent()
                drawRect(Brush.verticalGradient(listOf(Color.Black.copy(alpha=.46f),Color.Transparent)),
                    blendMode=BlendMode.DstIn)
            }) {
            Box(Modifier.wrapContentHeight(Alignment.Top,unbounded=true).height(height)
                .fillMaxWidth().graphicsLayer { scaleY = -1f }.clip(RoundedCornerShape(14.dp))) { Cover(movie) }
        }
    }
}

@Composable
private fun Cover(movie: Movie.Video) {
    CardArtwork(movie)
}

@Composable
private fun Caption(movie: Movie.Video, ink: Color, accent: Color) {
    val prefs = LocalCardPresentation.current
    if (prefs.year && movie.year > 0) Text(movie.year.toString(),color=accent,fontSize=12.sp,
        fontFamily=FontFamily.Monospace,letterSpacing=1.sp,maxLines=1)
    if (prefs.title) Text(movie.name.orEmpty(),color=ink,fontSize=18.sp,lineHeight=23.sp,
        fontWeight=FontWeight.Bold,maxLines=2,overflow=TextOverflow.Ellipsis)
}

@Composable
private fun FeatureFrame(movie: Movie.Video, w: Dp, page: Int, count: Int) {
    val ink = Color(0xFF091423)
    Box(Modifier.fillMaxWidth().background(ink)) {
        Box(Modifier.matchParentSize()) {
            Cover(movie)
            Box(Modifier.matchParentSize().background(Brush.verticalGradient(
                0f to ink.copy(alpha=.08f), .36f to ink.copy(alpha=.4f), 1f to ink)))
        }
        Row(Modifier.fillMaxWidth().padding(horizontal=16.dp,vertical=15.dp)
            .heightIn(min=w*.49f),verticalAlignment=Alignment.Bottom,
            horizontalArrangement=Arrangement.spacedBy(14.dp)) {
            Box(Modifier.width(w*.225f).aspectRatio(2f/3f).clip(RoundedCornerShape(8.dp))) { Cover(movie) }
            Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                Caption(movie, Color.White, Color(0xFFFED899))
                val text = remember(movie.des) { movie.des.orEmpty().replace(Regex("<[^>]*>"),"").trim() }
                if (text.isNotEmpty()) Text(text,color=Color.White.copy(alpha=.86f),fontSize=12.sp,
                    lineHeight=17.sp,maxLines=2,overflow=TextOverflow.Ellipsis)
                Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                    Box(Modifier.weight(1f).height(2.dp).background(Color.White.copy(alpha=.2f))) {
                        Box(Modifier.fillMaxWidth((page+1f)/count).fillMaxHeight().background(Color(0xFFFED899)))
                    }
                    Text("${page+1} / $count",color=Color.White,fontSize=10.sp,fontFamily=FontFamily.Monospace)
                }
            }
        }
    }
}

private val TicketShape = androidx.compose.foundation.shape.GenericShape { size, _ ->
    val x = size.width*.81f
    val r = size.width*.024f
    val h = size.height
    moveTo(0f,0f)
    lineTo(x-r,0f)
    cubicTo(x-r,r*1.34f,x+r,r*1.34f,x+r,0f)
    lineTo(size.width,0f)
    lineTo(size.width,h)
    lineTo(x+r,h)
    cubicTo(x+r,h-r*1.34f,x-r,h-r*1.34f,x-r,h)
    lineTo(0f,h)
    close()
}

@Composable
private fun AdmissionTicket(movie: Movie.Video, w: Dp, page: Int) {
    val paper = listOf(Color(0xFFFFEDD0),Color(0xFFD3EAE5),Color(0xFFE7DFF6))[page%3]
    val ink = Color(0xFF231F22)
    Box(Modifier.fillMaxWidth().clip(TicketShape).background(paper)) {
        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically) {
            Box(Modifier.width(w*.30f).aspectRatio(2f/3f)) { Cover(movie) }
            Column(Modifier.width(w*.51f).padding(horizontal=12.dp,vertical=10.dp),
                verticalArrangement=Arrangement.spacedBy(5.dp)) {
                Text("CATTV   /   CINEMA",color=ink,fontSize=10.sp,fontWeight=FontWeight.Bold,
                    fontFamily=FontFamily.Monospace,maxLines=1)
                HorizontalDivider(color=ink.copy(alpha=.24f))
                Caption(movie, ink, Color(0xFF744D37))
                ratingBadgeText(movie.note)?.let {
                    Text(it,color=ink,fontSize=11.sp,maxLines=1,overflow=TextOverflow.Ellipsis)
                }
            }
            Text((page+1).toString().padStart(2,'0'),Modifier.weight(1f).padding(bottom=w*.24f),
                textAlign=androidx.compose.ui.text.style.TextAlign.Center,color=ink,fontWeight=FontWeight.Bold,
                fontFamily=FontFamily.Monospace,fontSize=18.sp)
        }
        Canvas(Modifier.matchParentSize()) {
            val x = size.width*.81f
            drawLine(ink.copy(alpha=.4f),Offset(x,0f),Offset(x,size.height),1.dp.toPx(),
                pathEffect=PathEffect.dashPathEffect(floatArrayOf(3.dp.toPx(),3.dp.toPx())))
            val step = size.height*.44f/28
            repeat(28) { i ->
                val y = size.height*.42f+i*step
                drawLine(ink,Offset(size.width*.858f,y),Offset(size.width*.952f,y),
                    step * if ((i*7+page)%5<2) .85f else .36f)
            }
        }
    }
}
