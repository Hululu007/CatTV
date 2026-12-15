package com.github.avbox.osc.ui.page

import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.lazy.grid.rememberLazyGridState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.github.avbox.osc.bean.SourceBean

@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun ResourceSwitchCenter(
    vm: HomeViewModel, sources: List<SourceBean>, current: SourceBean?,
    onDismiss: () -> Unit, onManage: () -> Unit, onCat: () -> Unit, startInterfaces: Boolean = false,
    group: Set<SubscribeSource>? = null, groupTitle: String? = null,
) {
    val subscriptions by vm.subscribeItems.collectAsStateWithLifecycle()
    val active by vm.activeSubscribeIndex.collectAsStateWithLifecycle()
    var interfaces by remember { mutableStateOf(startInterfaces) }
    var query by remember { mutableStateOf("") }
    val cat = vm.isCatSubscription(sources)
    val sites = remember(sources, query) { vm.filterResourceSites(sources, query) }
    val configs = remember(subscriptions, query, group) {
        subscriptions.filter { (group == null || it in group) && (it.name.contains(query, true) || it.url.contains(query, true)) }
    }
    val compact = androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp < 500
    val list = rememberLazyGridState()
    LaunchedEffect(interfaces, query, current?.key, active, sites.size, configs.size) {
        val index = if (interfaces) configs.indexOfFirst { it == subscriptions.getOrNull(active) }
            else sites.indexOfFirst { it.key == current?.key }
        list.scrollToItem(index.coerceAtLeast(0))
    }
    ModalBottomSheet(onDismissRequest = onDismiss, sheetMaxWidth = 640.dp,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        sheetGesturesEnabled = false, dragHandle = null) {
        Column(Modifier.fillMaxWidth().fillMaxHeight(if(compact) 1f else .84f).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(if(compact) 4.dp else 10.dp)) {
            Row(Modifier.fillMaxWidth().padding(top=8.dp), verticalAlignment=Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(groupTitle ?: "资源切换", Modifier.weight(1f), style = MaterialTheme.typography.titleLarge, maxLines=1, overflow=TextOverflow.Ellipsis)
                if (cat) TextButton(onClick = onCat) { Text("猫源配置") }
                TextButton(onClick = onManage) { Text("管理") }
                IconButton(onClick=onDismiss){ Text("×",style=MaterialTheme.typography.headlineSmall) }
            }
            Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(24.dp))
                .background(MaterialTheme.colorScheme.surfaceContainerHigh),
                horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                listOf(false to "站点", true to "接口").forEach { (value, label) ->
                    val selected = interfaces == value
                    Box(Modifier.weight(1f).height(40.dp).clip(RoundedCornerShape(24.dp))
                        .background(if (selected) MaterialTheme.colorScheme.secondaryContainer else androidx.compose.ui.graphics.Color.Transparent)
                        .clickable { interfaces = value; query = "" }, contentAlignment = Alignment.Center) {
                        Text(label, color = if (selected) MaterialTheme.colorScheme.onSecondaryContainer else MaterialTheme.colorScheme.onSurface)
                    }
                }
            }
            OutlinedTextField(value = query, onValueChange = { query = it }, singleLine = true,
                placeholder = { Text(if (interfaces) "搜索接口名称或地址" else "搜索站点名称或地址") },
                shape = RoundedCornerShape(28.dp), modifier = Modifier.fillMaxWidth())
            if (!compact) Text((subscriptions.getOrNull(active)?.displayTitle() ?: "当前接口") + " · " +
                (if (interfaces) "${configs.size} 个接口" else "${sites.size} 个站点"),
                style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1, overflow = TextOverflow.Ellipsis)
            LazyVerticalGrid(columns = GridCells.Fixed(if(interfaces) 1 else 2),
                horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp),
                state = list, modifier = Modifier.weight(1f).fillMaxWidth()
                .clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surfaceContainerLow),
                contentPadding = PaddingValues(8.dp)) {
                if (interfaces) itemsIndexed(configs) { _, sub ->
                    ResourceRow(sub.displayTitle(), sub == subscriptions.getOrNull(active)) {
                        if (sub != subscriptions.getOrNull(active) && !vm.isSubscribeDisabled(sub)) { vm.switchSubscribe(sub); onDismiss() }
                    }
                } else itemsIndexed(sites) { _, site ->
                    ResourceRow(site.name ?: site.key.orEmpty(), site.key == current?.key) {
                        if (site.key != current?.key) vm.switchSource(site)
                        onDismiss()
                    }
                }
                if ((interfaces && configs.isEmpty()) || (!interfaces && sites.isEmpty())) item {
                    Text("没有匹配的资源", Modifier.padding(20.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            Spacer(Modifier.height(8.dp))
        }
    }
}

@Composable
private fun ResourceRow(name: String, selected: Boolean, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().heightIn(min = 54.dp).clip(RoundedCornerShape(14.dp))
        .background(if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh)
        .selectable(selected = selected, onClick = onClick).padding(horizontal = 10.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Text(name, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium,
            maxLines = 2, overflow = TextOverflow.Ellipsis,
            color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface)
        if (selected) Text("✓", color = MaterialTheme.colorScheme.onPrimary)
    }
}
