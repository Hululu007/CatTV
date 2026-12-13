package com.github.avbox.osc.ui.page

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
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
    val list = rememberLazyListState()
    LaunchedEffect(interfaces, query, current?.key, active) {
        val index = if (interfaces) configs.indexOfFirst { it == subscriptions.getOrNull(active) }
            else sites.indexOfFirst { it.key == current?.key }
        list.scrollToItem(index.coerceAtLeast(0))
    }
    ModalBottomSheet(onDismissRequest = onDismiss, sheetMaxWidth = 640.dp) {
        Column(Modifier.fillMaxWidth().fillMaxHeight(.83f).padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(groupTitle ?: "资源切换", style = MaterialTheme.typography.titleLarge)
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                if (cat) FilledTonalButton(onClick = onCat, modifier = Modifier.weight(1f)) { Text("猫源配置") }
                FilledTonalButton(onClick = onManage, modifier = Modifier.weight(1f)) { Text("配置管理") }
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
            Text((subscriptions.getOrNull(active)?.displayTitle() ?: "当前接口") + " · " +
                (if (interfaces) "${configs.size} 个接口" else "${sites.size} 个站点"),
                style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1, overflow = TextOverflow.Ellipsis)
            LazyColumn(state = list, modifier = Modifier.weight(1f).fillMaxWidth()
                .clip(RoundedCornerShape(20.dp)).background(MaterialTheme.colorScheme.surfaceContainerLow),
                contentPadding = PaddingValues(vertical = 4.dp)) {
                if (interfaces) itemsIndexed(configs) { _, sub ->
                    ResourceRow(sub.displayTitle(), sub == subscriptions.getOrNull(active)) {
                        if (sub != subscriptions.getOrNull(active) && !vm.isSubscribeDisabled(sub)) vm.switchSubscribe(sub)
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
    Row(Modifier.fillMaxWidth().heightIn(min = 48.dp).clip(RoundedCornerShape(14.dp))
        .background(if (selected) MaterialTheme.colorScheme.secondaryContainer else androidx.compose.ui.graphics.Color.Transparent)
        .clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Text(name, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium,
            maxLines = 1, overflow = TextOverflow.Ellipsis,
            color = if (selected) MaterialTheme.colorScheme.onSecondaryContainer else MaterialTheme.colorScheme.onSurface)
        if (selected) Text("✓", color = MaterialTheme.colorScheme.onSecondaryContainer)
    }
}
