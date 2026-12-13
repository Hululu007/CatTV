package com.github.avbox.osc.ui.page

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.*
import androidx.lifecycle.viewmodel.compose.viewModel
import com.github.avbox.osc.R
import com.github.avbox.osc.ui.ConfigManageActivity
import com.github.avbox.osc.ui.components.*
import com.github.avbox.osc.ui.settings.LiveSettingsState
import com.github.avbox.osc.util.HomeSettings
import com.github.avbox.osc.util.SubtitleHelper

private val indexEntries = listOf(
    3 to R.string.mpv_decode,
    3 to R.string.mpv_cache,
    3 to R.string.settings_play_kernel,
    3 to R.string.settings_play_render,
    3 to R.string.settings_play_scale,
    3 to R.string.settings_play_decode,
    3 to R.string.settings_play_anime4k,
    3 to R.string.settings_play_kernel_prewarm,
    3 to R.string.settings_play_tunnel,
    3 to R.string.preload_next_episode,
    3 to R.string.preload_duration,
    3 to R.string.preload_play_cache,
    3 to R.string.preload_cache_size,
    5 to R.string.settings_play_prefer_aac,
    4 to R.string.settings_swipe_fullscreen,
    4 to R.string.settings_rotate_fullscreen,
    4 to R.string.settings_short_drama,
    4 to R.string.settings_background_playback,
    4 to R.string.settings_auto_exit_pip,
    4 to R.string.settings_music_page,
    6 to R.string.settings_hide_status_bar,
    6 to R.string.settings_nav_animation_disable,
    7 to R.string.settings_nav_live_hidden,
    4 to R.string.settings_history_merge,
    4 to R.string.settings_incognito,
    4 to R.string.settings_gesture_disable,
    4 to R.string.settings_auto_switch_line,
    4 to R.string.settings_m3u8_purify,
    4 to R.string.settings_danmu_switch,
    4 to R.string.settings_danmu_api,
    4 to R.string.settings_long_press_speed,
    3 to R.string.settings_buffer_time,
    4 to R.string.settings_smart_skip_intro,
    4 to R.string.settings_smart_skip_outro,
    4 to R.string.settings_smart_skip_auto_intro,
    4 to R.string.settings_smart_skip_auto_outro,
    4 to R.string.settings_smart_skip_prompts,
    7 to R.string.home_hero_visible,
    7 to R.string.home_dual_atmosphere,
    7 to R.string.hero_font_color,
    7 to R.string.home_art_titles,
    7 to R.string.card_custom_enabled,
    7 to R.string.card_preview_title,
    7 to R.string.card_navigation_title,
    7 to R.string.card_restore_default,
    7 to R.string.rating_display_settings,
    0 to R.string.settings_search_threads,
    2 to R.string.media_badges_title,
    6 to R.string.settings_theme,
    7 to R.string.settings_default_page,
    7 to R.string.settings_history_limit,
    8 to R.string.backup_export,
    8 to R.string.backup_import,
    10 to R.string.settings_clear_cache,
    12 to R.string.settings_about,
    12 to R.string.settings_update,
    6 to R.string.settings_language,
    7 to R.string.settings_collect_columns
)
private val titles = listOf("资源配置","直播设置","影视元数据","播放器设置","播放偏好","字幕与音轨","外观与主题","首页与展示","备份与同步","网络设置","存储与缓存","高级设置","关于应用")
private val groups = mapOf("资源与服务" to 0..2,"播放与观看" to 3..5,"个性化" to 6..7,"系统与数据" to 8..12)
private val terms = listOf("接口 订阅 站点 搜索 线程 猫源 解析","频道 换台 台标 网速 时间 直播源","TMDB 刮削 徽章 图片","内核 解码 渲染 比例 缓冲 预加载 隧道 MPV","倍速 长按 手势 全屏 旋转 弹幕 线路 跳过 片头 片尾 画中画 无痕 历史合并 后台","字幕位置 横向 纵向 AAC","语言 动画 状态栏 毛玻璃 主题设置 界面布局模式 平板","历史观看 海报排列数 评分 默认启动页 导航 收藏 轮播 艺术字","导入 导出 恢复","加密 DNS DoH","清理缓存","运行组件 Node.js Python QuickJS","版本 检查更新")
private val icons = listOf(R.drawable.ic_settings_api,R.drawable.ic_config_live,R.drawable.ic_config_tmdb,R.drawable.ic_settings_play,R.drawable.ic_settings_preference,R.drawable.ic_play_aac,R.drawable.ic_settings_theme,R.drawable.ic_settings_start,R.drawable.ic_settings_history,R.drawable.ic_settings_doh,R.drawable.ic_delete,R.drawable.ic_play_decode,R.drawable.ic_settings_about)

@Composable
internal fun CatSettingsHub(version: String, start: Dp, bottom: Dp, detail: @Composable (Int) -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    var selected by rememberSaveable { mutableIntStateOf(-1) }
    val context = LocalContext.current
    var target by rememberSaveable { mutableStateOf("") }
    val scroll = rememberScrollState()
    val holder = rememberSaveableStateHolder()
    BoxWithConstraints(Modifier.fillMaxSize().statusBarsPadding().padding(start = start + 16.dp, end = 16.dp, bottom = bottom + 12.dp)) {
        val split = maxWidth >= 780.dp && maxWidth > maxHeight && com.github.avbox.osc.ui.adaptive().tablet
        BackHandler(!split && selected >= 0) { selected = -1 }
        Row(Modifier.fillMaxSize(), horizontalArrangement = Arrangement.spacedBy(20.dp)) {
            if (split || selected < 0) Column(Modifier.weight(if (split) .39f else 1f).verticalScroll(scroll), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Row(Modifier.fillMaxWidth().clickable { selected = 12 }.padding(vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Image(painterResource(R.drawable.cattv_logo_clear), null, Modifier.size(48.dp))
                    Column(Modifier.padding(start = 12.dp)) {
                        Text("CatTV Lite", style = MaterialTheme.typography.titleLarge)
                        Text(version, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth(), singleLine = true,
                    placeholder = { Text("搜索设置") }, shape = RoundedCornerShape(24.dp),
                    trailingIcon = { if (query.isNotEmpty()) TextButton({ query = "" }) { Text("清除") } })
                val matches = titles.indices.filter { (titles[it] + terms[it]).contains(query.trim(), true) }
                val hits = if (query.isBlank()) emptyList() else indexEntries.map { it.first to context.getString(it.second) }
                    .filter { it.second.contains(query.trim(), true) }.distinct()
                if (hits.isNotEmpty()) SettingsGroup("设置项") {
                    hits.forEach { (id, label) -> SettingsRow(label, subtitle = titles[id], onClick = { target = label; selected = id }) }
                }
                if (matches.isEmpty() && hits.isEmpty()) Text("未找到相关设置")
                groups.forEach { (group, range) ->
                    val ids = range.filter { it in matches }
                    if (ids.isNotEmpty()) SettingsGroup(group) {
                        ids.forEach { id ->
                            val active = split && selected.coerceAtLeast(0) == id
                            Row(Modifier.fillMaxWidth().background(if (active) MaterialTheme.colorScheme.secondaryContainer else androidx.compose.ui.graphics.Color.Transparent)
                                .clickable { target = ""; selected = id }.padding(horizontal = 16.dp, vertical = 16.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(painterResource(icons[id]), null, Modifier.size(21.dp), tint = MaterialTheme.colorScheme.primary)
                                Text(titles[id], Modifier.weight(1f).padding(start = 14.dp), style = MaterialTheme.typography.titleMedium)
                                Text("›", fontSize = 20.sp)
                            }
                        }
                    }
                }
                if (query.isBlank()) {
                    Column(Modifier.fillMaxWidth().padding(top = 18.dp, bottom = 20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("Author", fontFamily = androidx.compose.ui.text.font.FontFamily.Cursive,
                            fontSize = 18.sp, color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = .75f))
                        Text("程爱笑", fontSize = 19.sp, letterSpacing = 3.sp,
                            fontWeight = androidx.compose.ui.text.font.FontWeight.Light,
                            color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
                Spacer(Modifier.height(8.dp))
            }
            if (split || selected >= 0) {
                val id = selected.coerceAtLeast(0)
                Column(Modifier.weight(if (split) .61f else 1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(vertical = 12.dp)) {
                        if (!split) TextButton({ selected = -1 }) { Text("‹ 返回") }
                        Text(titles[id], style = MaterialTheme.typography.headlineSmall)
                    }
                    holder.SaveableStateProvider(id) {
                        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                            CompositionLocalProvider(LocalSettingsTarget provides target) { detail(id) }
                            Spacer(Modifier.height(84.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun ResourceControls(vm: HomeViewModel = viewModel()) {
    val context = LocalContext.current
    val sources by vm.sources.collectAsState()
    val current by vm.currentSource.collectAsState()
    val items by vm.subscribeItems.collectAsState()
    val index by vm.activeSubscribeIndex.collectAsState()
    var sheet by remember { mutableIntStateOf(0) }
    val active = items.getOrNull(index)
    val manage = { ConfigManageActivity.start(context) }
    val cat = { com.github.avbox.osc.ui.NodeConfigActivity.start(context) }
    var filter by remember { mutableStateOf<SubscriptionKind?>(null) }
    val target = LocalSettingsTarget.current
    var more by rememberSaveable(target) { mutableStateOf(target.isNotEmpty()) }
    val kinds by produceState<Map<SubscribeSource, SubscriptionKind>>(emptyMap(), items, active, sources) {
        value = vm.subscriptionKinds(items, active, sources)
    }
    val groups = items.groupBy { kinds[it] ?: SubscriptionKind.UNKNOWN }
    if (sheet != 0) ResourceSwitchCenter(vm, sources, current, { sheet = 0 }, { sheet = 0; manage() },
        { sheet = 0; cat() }, sheet == 2, filter?.let { groups[it].orEmpty().toSet() }, filter?.label)
    SettingsGroup(null) {
        SettingsRow("当前接口", subtitle = active?.displayTitle() ?: "添加订阅",
            valueText = active?.let { kinds[it]?.label }, onClick = {
                if (items.isEmpty()) manage() else { filter = null; sheet = 2 }
            })
        SettingsRow("订阅管理", valueText = "${items.size} 个", onClick = manage)
        if (vm.isCatSubscription(sources)) SettingsRow("猫源配置", onClick = cat)
    }
    if (items.isNotEmpty()) SettingsGroup("接口类型") {
        SubscriptionKind.entries.forEach { kind ->
            val count = groups[kind]?.size ?: 0
            if (count > 0) SettingsRow(kind.label, valueText = "$count 个", onClick = {
                filter = kind
                sheet = 2
            })
        }
    }
    SettingsGroup(null) {
        SettingsRow("更多设置", valueText = if (more) "收起" else "展开", onClick = { more = !more })
    }
    if (!more) return
    if (active != null) SettingsGroup(null) {
        Text(active.url.replace(Regex("://[^/]*@"), "://***@").substringBefore('?'),
            modifier = Modifier.padding(16.dp), style = MaterialTheme.typography.bodySmall)
        SettingsRow("刷新接口", onClick = { vm.reloadSubscription() })
    }
    var searchSettingsOpen by remember { mutableStateOf(false) }
    if (searchSettingsOpen) {
        val configVm: ConfigManageViewModel = androidx.lifecycle.viewmodel.compose.viewModel(factory = ConfigManageViewModel.defaultFactory())
        val state by configVm.searchSourceState.collectAsState()
        SearchSettingsSheet(sources = state.sources, selected = state.pickedKeys,
            onApplySelection = configVm::applySearchSelection, onDismiss = { searchSettingsOpen = false })
    }
    SettingsGroup("站点管理") {
        SettingsRow("搜索设置", onClick = { searchSettingsOpen = true })
        SettingsRow("切换站点", valueText = current?.name, onClick = { filter = null; sheet = 1 })
    }
    val names = vm.parseNames().filter { it.isNotBlank() }.distinct()
    if (names.isNotEmpty()) SettingsGroup("解析与维护") {
        var chosen by remember(active, names) { mutableStateOf(vm.defaultParseName()) }
        SettingsOptionMenuRow("默认解析", names, names.indexOf(chosen), { vm.chooseParse(names[it]); chosen = vm.defaultParseName() }, valueText = chosen)
    }
    PreferenceControls(0)
}

@Composable
internal fun LiveControls() {
    val context = LocalContext.current
    val live = LiveSettingsState.config
    SettingsGroup("直播源与频道") {
        SettingsRow("直播源", onClick = { ConfigManageActivity.start(context, ConfigMode.Live) })
        SettingsSwitchRow("反向换台", live.channelReverse, { LiveSettingsState.channelReverse = it })
        SettingsSwitchRow("跨组换台", live.crossGroup, { LiveSettingsState.crossGroup = it })
        SettingsSwitchRow("显示时间", live.showTime, { LiveSettingsState.showTime = it })
        SettingsSwitchRow("显示网速", live.showNetSpeed, { LiveSettingsState.showNetSpeed = it })
    }
}

@Composable
internal fun SubtitleControls() {
    var x by remember { mutableFloatStateOf(SubtitleHelper.horizontalPosition) }
    var y by remember { mutableFloatStateOf(SubtitleHelper.verticalPosition) }
    SettingsGroup("字幕位置") {
        Column(Modifier.padding(16.dp)) {
            Text("水平偏移  "+x.toInt()+"%")
            Slider(x, { x = it }, valueRange = -40f..40f, steps = 79, onValueChangeFinished = { SubtitleHelper.horizontalPosition = x })
            Text("垂直偏移  "+y.toInt()+"%")
            Slider(y, { y = it }, valueRange = -40f..40f, steps = 79, onValueChangeFinished = { SubtitleHelper.verticalPosition = y })
            TextButton({ x = 0f; y = 0f; SubtitleHelper.horizontalPosition = x; SubtitleHelper.verticalPosition = y }) { Text("恢复默认位置") }
        }
    }
}

@Composable
internal fun HomeDisplayControls() {
    val history by HomeSettings.historyVisible.collectAsState()
    val layout by HomeSettings.layoutFlow.collectAsState()
    SettingsGroup("首页海报") {
        SettingsSwitchRow("沉浸式海报", layout == HomeSettings.HomeLayout.Horizontal, { HomeSettings.layout = if (it) HomeSettings.HomeLayout.Horizontal else HomeSettings.HomeLayout.Vertical })
        SettingsSwitchRow("历史观看显示", history, HomeSettings::setHistoryVisible)
    }
    HomeStyleControls()
}
