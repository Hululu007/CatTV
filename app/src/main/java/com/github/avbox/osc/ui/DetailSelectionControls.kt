package com.github.avbox.osc.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.github.avbox.osc.R
import com.github.avbox.osc.ui.components.glassTopBarSurface

@Composable
internal fun DetailSelectionControls(activity: DetailActivity, vm: DetailViewModel, source: String, flags: List<String>, currentFlag: String) {
    val sources by vm.sourceChips.collectAsState()
    val searching by vm.sourcesSearching.collectAsState()
    var expanded by remember { mutableStateOf(-1) }
    val parses = activity.detailParseChoices()
    Row(Modifier.padding(vertical = 4.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        listOf(source, currentFlag, stringResource(R.string.player_menu_parse)).forEachIndexed { index, title ->
            Box(Modifier.widthIn(max = 180.dp)) {
                Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.glassTopBarSurface(RoundedCornerShape(50), MaterialTheme.colorScheme.surfaceContainer)
                        .clickable { if (index == 0) vm.refreshSourceChoices(); expanded = index }.padding(horizontal = 12.dp, vertical = 8.dp),
                    style = MaterialTheme.typography.labelLarge)
                if (index == 0 && expanded == 0) {
                    SourcePicker(vm, source, sources, searching) { expanded = -1 }
                }
                DropdownMenu(index != 0 && expanded == index, containerColor = androidx.compose.ui.graphics.Color(0xFF22232A), shape = RoundedCornerShape(18.dp), onDismissRequest = { expanded = -1 }, modifier = Modifier.widthIn(min = 180.dp, max = 320.dp).heightIn(max = 360.dp)) {
                    val menuColors = MenuDefaults.itemColors(textColor = androidx.compose.ui.graphics.Color.White, disabledTextColor = androidx.compose.ui.graphics.Color.LightGray)
                    when(index) {
                        1 -> flags.forEach { flag -> DropdownMenuItem(colors = menuColors, text = { Text(flag) }, onClick = { expanded = -1; vm.onFlagClick(flag) }) }
                        2 -> parses.forEachIndexed { position, name -> DropdownMenuItem(colors = menuColors, text = { Text(name) }, onClick = { expanded = -1; activity.selectDetailParse(position) }) }
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun SourcePicker(vm: DetailViewModel, source: String, sources: List<DetailViewModel.SourceChip>,
                         searching: Boolean, close: () -> Unit) {
    val info = vm.vodInfo ?: return
    val active = info.sourceKey ?: vm.firstsourceKey
    val choices = (listOf(DetailViewModel.SourceChip(active, source)) + sources).distinctBy { it.key }
    var filter by remember(active) { mutableStateOf<String?>(null) }
    val rows = choices.filter { filter == null || filter == it.key }
    // Isolate the sheet from the white foreground used over the hero artwork.
    val dark = MaterialTheme.colorScheme.surface.luminance() < .4f
    val panel = if (dark) Color(0xFF1C2028) else Color(0xFFF6F8FC)
    val ink = if (dark) Color(0xFFF4F6FC) else Color(0xFF192331)
    val accent = if (dark) Color(0xFFB4D4FF) else Color(0xFF294F79)
    val muted = if (dark) Color(0xFF303846) else Color(0xFFE4EBF4)
    ModalBottomSheet(onDismissRequest = close, containerColor = panel, contentColor = ink,
        dragHandle = { BottomSheetDefaults.DragHandle(color = ink.copy(alpha = .48f)) },
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
        Column(Modifier.fillMaxWidth().fillMaxHeight(.76f).padding(horizontal = 18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(stringResource(R.string.detail_available_sites), Modifier.weight(1f), color = ink, style = MaterialTheme.typography.headlineSmall)
                if (searching) CircularProgressIndicator(Modifier.size(18.dp), color = accent, strokeWidth = 2.dp)
                TextButton(onClick = close) { Text(stringResource(R.string.common_done), color = accent) }
            }
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(choices.size + 1) { i ->
                    val chip = choices.getOrNull(i - 1)
                    val label = chip?.name ?: stringResource(R.string.common_all)
                    val selected = filter == chip?.key
                    FilterChip(selected = selected, border = null,
                        colors = FilterChipDefaults.filterChipColors(containerColor = muted,
                            selectedContainerColor = accent, labelColor = ink, selectedLabelColor = panel), onClick = { filter = chip?.key },
                        label = { Text(label + " · " + if (chip == null) choices.size else 1, color = if (selected) panel else ink) },
                        shape = RoundedCornerShape(50))
                }
            }
            LazyVerticalGrid(columns = GridCells.Adaptive(136.dp), modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(vertical = 12.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                items(rows, key = { it.key }) { chip ->
                    val current = chip.key == active
                    val item = if (current) null else vm.candidateForKey(chip.key)
                    val title = item?.name ?: info.name.orEmpty()
                    val note = (if (current) info.note else item?.note).orEmpty()
                    Column(Modifier.clip(RoundedCornerShape(14.dp)).clickable(enabled = current || item != null) {
                        close()
                        if (!current && item != null) vm.switchSource(item)
                    }, horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(Modifier.fillMaxWidth().aspectRatio(2f / 3f).clip(RoundedCornerShape(14.dp))) {
                            com.github.avbox.osc.ui.components.VodPoster(name = title,
                                pic = item?.pic?.takeIf { it.isNotBlank() } ?: info.pic,
                                sourceKey = chip.key, resolveTmdb = false, modifier = Modifier.fillMaxSize())
                            Text(chip.name, Modifier.background(Color.Black.copy(alpha = .68f), RoundedCornerShape(bottomEnd = 10.dp))
                                .padding(7.dp), color = Color.White, style = MaterialTheme.typography.labelMedium,
                                maxLines = 1, overflow = TextOverflow.Ellipsis)
                            if (note.isNotBlank()) Text(note, Modifier.align(Alignment.BottomStart).fillMaxWidth()
                                .background(Color.Black.copy(alpha = .6f)).padding(6.dp), color = Color.White,
                                style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Text(title, Modifier.padding(top = 6.dp), color = ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        if (current) Text(stringResource(R.string.detail_current_site), color = accent,
                            style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
    }
}
