package com.github.avbox.osc.ui.components

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.*
import com.github.avbox.osc.R
import com.github.avbox.osc.util.CategoryStyle

private val hues = listOf(Color(0xFF405489), Color(0xFF226761), Color(0xFF84506B), Color(0xFF865032), Color(0xFF604B92))

@Composable
internal fun CategoryTile(style: CategoryStyle, title: String, images: List<String>, index: Int,
                          width: Dp, onOpen: () -> Unit) {
    if (style.gallerySize > 0 || style == CategoryStyle.Classic || style == CategoryStyle.Auto) {
        Column(Modifier.width(width).clip(RoundedCornerShape(10.dp)).clickable { onOpen() },
            horizontalAlignment=Alignment.CenterHorizontally) {
            Box(Modifier.fillMaxWidth().aspectRatio(1.82f).clip(RoundedCornerShape(10.dp))
                .background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(
                    MaterialTheme.colorScheme.primaryContainer, MaterialTheme.colorScheme.surfaceVariant)))) {
                if(images.isEmpty()) {
                    Icon(painterResource(R.drawable.ic_config_tmdb),null,Modifier.align(Alignment.Center).size(26.dp))
                } else {
                    val reflected = Modifier.fillMaxWidth().height(width*.395f).drawWithContent {
                        drawContent()
                        scale(1f,-1f,pivot=androidx.compose.ui.geometry.Offset(0f,size.height)) {
                            this@drawWithContent.drawContent()
                        }
                    }
                    if (style.gallerySize > 0 && images.size > 1) {
                        PosterComposition(style, images, width, reflected)
                    } else {
                        Row(reflected, horizontalArrangement=Arrangement.spacedBy(1.dp)) {
                            images.forEach { TileArtwork(it, Modifier.weight(1f).fillMaxHeight()) }
                        }
                    }
                    Box(Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Brush.verticalGradient(
                        0f to Color.Transparent,.64f to Color.Transparent,.72f to Color.Black.copy(alpha=.32f),
                        .73f to Color.Black.copy(alpha=.58f),1f to Color(0xFF14151B))))
                }
            }
            Text(title,Modifier.padding(top=6.dp),maxLines=1,overflow=TextOverflow.Ellipsis,
                style=MaterialTheme.typography.bodyMedium,fontWeight=FontWeight.Medium)
        }
        return
    }
    val tint = hues[index % hues.size]
    val compact = style == CategoryStyle.Index
    val size = if (compact) width else width * 1.34f
    val shape = RoundedCornerShape(if (compact) 28.dp else 16.dp)
    Box(Modifier.width(size).height(if (compact) 48.dp else size * .62f)
        .clip(shape).background(Brush.linearGradient(listOf(tint, Color(0xFF13182A))))
        .clickable(onClick = onOpen)) {
        when (style) {
            CategoryStyle.Index -> Row(Modifier.align(Alignment.Center).padding(horizontal = 10.dp),
                verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(7.dp)) {
                Text((index + 1).toString().padStart(2, '0'), color = Color.White.copy(alpha = .72f),
                    style = MaterialTheme.typography.labelSmall)
                TileTitle(title, Modifier, true)
            }
            CategoryStyle.Fan -> {
                PosterFan(images, Modifier.align(Alignment.CenterEnd).width(size * .47f).fillMaxHeight().padding(vertical = 10.dp))
                TileTitle(title, Modifier.align(Alignment.CenterStart).fillMaxWidth(.56f).padding(start = 12.dp), true)
            }
            else -> {
                if (style == CategoryStyle.Mosaic && images.size >= 3) {
                    Row(Modifier.fillMaxSize(), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                        TileArtwork(images[0], Modifier.weight(1.25f).fillMaxHeight())
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            TileArtwork(images[1], Modifier.fillMaxWidth().weight(1f))
                            TileArtwork(images[2], Modifier.fillMaxWidth().weight(1f))
                        }
                    }
                } else images.firstOrNull()?.let { TileArtwork(it, Modifier.fillMaxSize()) }
                Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xDB090E19)))))
                TileTitle(title, Modifier.align(Alignment.BottomStart).padding(12.dp))
                if (style == CategoryStyle.Cinema) Box(Modifier.align(Alignment.TopStart).padding(11.dp)
                    .size(20.dp, 3.dp).background(Color.White, RoundedCornerShape(3.dp)))
            }
        }
    }
}

@Composable
private fun TileTitle(title: String, modifier: Modifier, small: Boolean = false) {
    Text(title, modifier, color = Color.White, maxLines = if (small) 2 else 1, overflow = TextOverflow.Ellipsis,
        style = if (small) MaterialTheme.typography.labelLarge else MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.SemiBold)
}

@Composable
internal fun TileArtwork(url: String, modifier: Modifier) {
    if (LocalCardPreviewMode.current) LocalCardPreviewArtwork(url, modifier)
    else coil3.compose.AsyncImage(url, null, modifier, contentScale = androidx.compose.ui.layout.ContentScale.Crop)
}

@Composable
internal fun PosterFan(images: List<String>, modifier: Modifier) {
    Box(modifier, contentAlignment = Alignment.Center) {
        val shape = RoundedCornerShape(7.dp)
        for (i in minOf(2, images.lastIndex) downTo 0) {
            val shift = i - minOf(2, images.lastIndex) / 2f
            TileArtwork(images[i], Modifier.fillMaxHeight(.88f).aspectRatio(2f / 3)
                .graphicsLayer { rotationZ = shift * 10f; translationX = shift * size.width * .29f }
                .clip(shape).border(1.dp, Color.White.copy(alpha = .5f), shape))
        }
    }
}

// Clip the artwork before mirroring it so angled edges stay inside the photo.
@Composable
private fun PosterComposition(style: CategoryStyle, images: List<String>, w: Dp, modifier: Modifier) {
    val h = w * .395f
    Box(modifier.clip(RectangleShape).background(Color(0xFF101116))) {
        @Composable
        fun poster(i: Int, x: Float, width: Float, y: Float = 0f, angle: Float = 0f,
                   light: Float = 1f, radius: Dp = 0.dp) {
            TileArtwork(images[i % images.size], Modifier.offset(w*x,h*y)
                .size(w*width,h).graphicsLayer {
                    rotationZ = angle
                    alpha = light
                    if (angle != 0f) scaleY = 1.24f
                }.clip(RoundedCornerShape(radius)))
        }
        when (style) {
            CategoryStyle.Gallery -> repeat(5) {
                poster(it, it*.233f-.078f, .224f, angle=11f)
            }
            CategoryStyle.Midnight -> {
                poster(2,0f,.34f,light=.64f)
                poster(1,.66f,.34f,light=.64f)
                poster(0,.32f,.36f,radius=3.dp)
            }
            CategoryStyle.Duo -> {
                poster(1,.42f,.62f,angle=10f)
                poster(0,-.06f,.56f,angle=10f)
            }
            CategoryStyle.Steps -> repeat(3) {
                poster(it,it*.336f,.327f,y=(2-it)*.095f,radius=3.dp)
            }
            CategoryStyle.Panorama -> {
                poster(1,0f,.23f)
                poster(0,.24f,.52f)
                poster(2,.77f,.23f)
            }
            CategoryStyle.Filmstrip -> {
                repeat(4) { poster(it,it*.25f+.006f,.238f) }
                for (edge in listOf(Alignment.TopCenter,Alignment.BottomCenter)) {
                    Row(Modifier.align(edge).fillMaxWidth().background(Color(0xFF121214))
                        .padding(vertical=1.dp),horizontalArrangement=Arrangement.SpaceEvenly) {
                        repeat(14) {
                            Spacer(Modifier.size(w*.032f,w*.017f)
                                .background(Color(0xFFBEBBB2),RoundedCornerShape(.5.dp)))
                        }
                    }
                }
            }
            else -> Unit
        }
    }
}
