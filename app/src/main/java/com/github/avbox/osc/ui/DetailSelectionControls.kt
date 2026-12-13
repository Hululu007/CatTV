package com.github.avbox.osc.ui

import androidx.compose.foundation.clickable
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
                        .clickable { if (index == 0) vm.refreshSourceChoices(); expanded = index }.padding(horizontal = 8.dp, vertical = 8.dp),
                    style = MaterialTheme.typography.labelLarge)
                DropdownMenu(expanded == index, containerColor = androidx.compose.ui.graphics.Color(0xFF22232A), shape = RoundedCornerShape(18.dp), onDismissRequest = { expanded = -1 }, modifier = Modifier.widthIn(min = 180.dp, max = 320.dp).heightIn(max = 440.dp)) {
                    val menuColors = MenuDefaults.itemColors(textColor = androidx.compose.ui.graphics.Color.White, disabledTextColor = androidx.compose.ui.graphics.Color.LightGray)
                    when(index) {
                        0 -> {
                            DropdownMenuItem(colors = menuColors, text = { Text(source) }, onClick = { expanded = -1 })
                            sources.forEach { chip -> DropdownMenuItem(colors = menuColors, text = { Text(chip.name) }, onClick = {
                                expanded = -1
                                vm.candidateForKey(chip.key)?.let { vm.switchSource(it) }
                            }) }
                            if(searching) DropdownMenuItem(colors = menuColors, text = { Text(stringResource(R.string.detail_finding_source)) }, onClick = {}, enabled = false)
                        }
                        1 -> flags.forEach { flag -> DropdownMenuItem(colors = menuColors, text = { Text(flag) }, onClick = { expanded = -1; vm.onFlagClick(flag) }) }
                        2 -> parses.forEachIndexed { position, name -> DropdownMenuItem(colors = menuColors, text = { Text(name) }, onClick = { expanded = -1; activity.selectDetailParse(position) }) }
                    }
                }
            }
        }
    }
}
