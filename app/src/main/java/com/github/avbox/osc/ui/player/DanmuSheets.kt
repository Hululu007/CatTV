package com.github.avbox.osc.ui.player

import android.widget.Toast
import androidx.compose.runtime.collectAsState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.github.avbox.osc.R
import com.github.avbox.osc.api.DanmakuApi
import com.github.avbox.osc.bean.DanmuSearchResult
import com.github.avbox.osc.player.state.DanmuSearchSheetState
import com.github.avbox.osc.player.state.DanmuSettingSheetState
import com.github.avbox.osc.util.DanmuSettingsState
import kotlinx.coroutines.launch

private val DANMU_SPEEDS = listOf(2.4f, 1.8f, 1.5f, 1.0f)

@Composable
fun DanmuSettingSheet(sheet: DanmuSettingSheetState, onSubtitle: (() -> Unit)? = null, onDismiss: () -> Unit) {
    val cinema = LocalContext.current is com.github.avbox.osc.ui.DetailActivity
    val colors = androidx.compose.material3.MaterialTheme.colorScheme
    androidx.compose.material3.MaterialTheme(colorScheme = if (cinema) colors.copy(primary = colors.onSurface,
        onPrimary = androidx.compose.ui.graphics.Color.Black, primaryContainer = androidx.compose.ui.graphics.Color.DarkGray,
        onPrimaryContainer = androidx.compose.ui.graphics.Color.White) else colors) {
    PlayerDialog(onDismiss = onDismiss) {
        val dismissThen = LocalPlayerSheetDismissThen.current
        SheetPanel(width = playerDim(R.dimen.vs_520), modifier = if (cinema) Modifier.height(androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp.dp * .88f) else Modifier) {
            var tab by remember { mutableIntStateOf(0) }
            var colorIdx by remember { mutableIntStateOf(if (DanmuSettingsState.config.randomColor) 1 else 0) }
            var speedIdx by remember {
                mutableIntStateOf(DANMU_SPEEDS.indexOf(DanmuSettingsState.config.speed).coerceAtLeast(0))
            }
            var size by remember { mutableIntStateOf(Math.round(DanmuSettingsState.config.sizeScale * 10)) }
            var line by remember { mutableIntStateOf(DanmuSettingsState.config.maxLine) }
            var alpha by remember { mutableIntStateOf(Math.round(DanmuSettingsState.config.alpha * 100)) }
            Spacer(Modifier.height(playerDim(R.dimen.vs_24)))
            SheetHeaderRow(title = stringResource(R.string.danmu_settings)) {
                SheetTextAction(
                    text = stringResource(R.string.theme_reset),
                    padding = 0.dp,
                    fontSizeRes = R.dimen.ts_22,
                    onClick = {
                        sheet.onReset()
                        colorIdx = if (DanmuSettingsState.config.randomColor) 1 else 0
                        speedIdx = DANMU_SPEEDS.indexOf(DanmuSettingsState.config.speed).coerceAtLeast(0)
                        size = Math.round(DanmuSettingsState.config.sizeScale * 10)
                        line = DanmuSettingsState.config.maxLine
                        alpha = Math.round(DanmuSettingsState.config.alpha * 100)
                    },
                )
            }
            Spacer(Modifier.height(playerDim(R.dimen.vs_12)))
            val postSettings: (Boolean) -> Unit = { forColor ->
                sheet.onSettingsApplied(forColor)
            }

            if (cinema) {
                SheetChipRow(listOf(stringResource(R.string.danmu_settings), stringResource(R.string.danmu_style_adjust)), tab, { tab = it }, Modifier.padding(horizontal = 20.dp))
                Spacer(Modifier.height(12.dp))
            }
            androidx.compose.foundation.layout.Column(Modifier.weight(1f, fill = false).then(if (cinema) Modifier.verticalScroll(androidx.compose.foundation.rememberScrollState()) else Modifier)) {
            if (cinema && tab == 0) {
                SheetLabelRow(stringResource(R.string.danmu_display_enabled)) {
                    androidx.compose.material3.Switch(checked = DanmuSettingsState.config.open,
                        onCheckedChange = sheet.onVisibilityChanged,
                        colors = androidx.compose.material3.SwitchDefaults.colors(checkedThumbColor = androidx.compose.ui.graphics.Color.Black,
                            checkedTrackColor = androidx.compose.ui.graphics.Color.White, uncheckedThumbColor = androidx.compose.ui.graphics.Color.LightGray,
                            uncheckedTrackColor = androidx.compose.ui.graphics.Color.DarkGray))
                }
                Row {
                    SheetButton(text = stringResource(R.string.common_search), onClick = { dismissThen { sheet.onLegacySearch() } }, modifier = Modifier.weight(1f))
                    SheetButton(text = stringResource(R.string.danmu_match_entry), onClick = { dismissThen { sheet.onLegacyMatch() } }, modifier = Modifier.weight(1f))
                }
            }
            if (!cinema || tab == 0) {
            MediaRefSettings()
            val logVar=com.github.avbox.osc.runtime.node.LogVar
            val context=LocalContext.current
            var localEnabled by remember { mutableStateOf(logVar.enabled(context)) }
            val localStatus by logVar.status.collectAsState()
            SheetLabelRow(if(localEnabled) "LogVar · $localStatus" else "LogVar 本地弹幕") {
                androidx.compose.material3.Switch(checked=localEnabled,onCheckedChange={
                    localEnabled=it
                    logVar.setEnabled(context,it)
                })
            }
            SheetLabelRow(stringResource(R.string.danmu_online)) {
                SheetButton(
                    text = stringResource(R.string.common_search),
                    onClick = {
                        dismissThen { sheet.onOpenSearch() }
                    },
                    modifier = Modifier.weight(1f),
                )
            }
            }
            if (!cinema || tab == 1) {
                SheetLabelRow(stringResource(R.string.danmu_color)) {
                    SheetChipRow(
                        listOf(
                            stringResource(R.string.common_default),
                            stringResource(R.string.danmu_color_random),
                        ),
                        colorIdx,
                        onSelect = { idx ->
                        colorIdx = idx
                        DanmuSettingsState.randomColor = idx == 1
                        postSettings(true)
                    })
                }
                SheetLabelRow(stringResource(R.string.danmu_speed)) {
                    SheetChipRow(
                        listOf(
                            stringResource(R.string.danmu_speed_very_slow),
                            stringResource(R.string.danmu_speed_slow),
                            stringResource(R.string.danmu_speed_normal),
                            stringResource(R.string.danmu_speed_fast),
                        ),
                        speedIdx,
                        onSelect = { idx ->
                        speedIdx = idx
                        DanmuSettingsState.speed = DANMU_SPEEDS[idx]
                        postSettings(false)
                    })
                }
                SheetLabelRow(stringResource(R.string.danmu_size)) {
                    SheetStepper(
                        stringResource(R.string.danmu_size_value, size),
                        onMinus = {
                            if (size > 6) {
                                size--
                                DanmuSettingsState.sizeScale = size / 10f
                                postSettings(false)
                            }
                        },
                        onPlus = {
                            if (size < 20) {
                                size++
                                DanmuSettingsState.sizeScale = size / 10f
                                postSettings(false)
                            }
                        },
                    )
                }
                SheetLabelRow(stringResource(R.string.danmu_lines)) {
                    SheetStepper(
                        stringResource(R.string.danmu_lines_value, line),
                        onMinus = {
                            if (line > 1) {
                                line--
                                DanmuSettingsState.maxLine = line
                                postSettings(false)
                            }
                        },
                        onPlus = {
                            if (line < 15) {
                                line++
                                DanmuSettingsState.maxLine = line
                                postSettings(false)
                            }
                        },
                    )
                }
                SheetLabelRow(stringResource(R.string.danmu_alpha)) {
                    SheetStepper(
                        "$alpha%",
                        onMinus = {
                            if (alpha > 10) {
                                alpha -= 10
                                DanmuSettingsState.alpha = alpha / 100f
                                postSettings(false)
                            }
                        },
                        onPlus = {
                            if (alpha < 100) {
                                alpha += 10
                                DanmuSettingsState.alpha = alpha / 100f
                                postSettings(false)
                            }
                        },
                    )
                }
                Spacer(Modifier.height(playerDim(R.dimen.vs_24)))
            }
            }
        }
    }
    }
}

@Composable
fun DanmuSearchSheet(sheet: DanmuSearchSheetState, onDismiss: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var word by remember { mutableStateOf(sheet.searchWord) }
    var results by remember { mutableStateOf(emptyList<DanmuSearchResult>()) }
    var loading by remember { mutableStateOf(false) }

    var failure by remember { mutableStateOf("") }
    var builtin by remember { mutableStateOf(false) }
    val search: (String) -> Unit = { raw ->
        val w = raw.trim()
        if (w.isEmpty()) {
            Toast.makeText(context, context.getString(R.string.toast_input_empty), Toast.LENGTH_SHORT).show()
        } else {
            failure = ""
            loading = true
            results = emptyList()
            scope.launch {
                val list = try {
                    DanmakuApi.searchList(w, sheet.episode, builtin)
                } catch (e: DanmakuApi.DanmakuException) {
                    loading = false
                    results = emptyList()
                    failure = e.message ?: "弹幕搜索失败"
                    return@launch
                }
                loading = false
                results = list
                if (list.isEmpty()) {
                    Toast.makeText(context, context.getString(R.string.toast_danmu_not_found), Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    LaunchedEffect(Unit) {
        if (sheet.searchWord.isNotBlank()) search(sheet.searchWord)
    }
    DisposableEffect(Unit) {
        onDispose { DanmakuApi.cancel() }
    }

    val cinema = context is com.github.avbox.osc.ui.DetailActivity && androidx.compose.ui.platform.LocalConfiguration.current.orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE
    val colors = androidx.compose.material3.MaterialTheme.colorScheme
    androidx.compose.material3.MaterialTheme(colorScheme = if (cinema) colors.copy(primary = colors.onSurface,
        onPrimary = androidx.compose.ui.graphics.Color.Black, primaryContainer = androidx.compose.ui.graphics.Color.DarkGray,
        onPrimaryContainer = androidx.compose.ui.graphics.Color.White) else colors) {
    PlayerDialog(onDismiss = onDismiss) {
        val dismiss = LocalPlayerSheetDismiss.current
        SheetPanel(
                width = playerDim(R.dimen.vs_960),
                modifier = Modifier.height(playerDim(R.dimen.vs_480)),
            ) {
                Spacer(Modifier.height(playerDim(R.dimen.vs_30)))
                Row(
                    Modifier
                        .padding(horizontal = playerDim(R.dimen.vs_30))
                        .height(playerDim(R.dimen.vs_50)),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    SheetInput(
                        value = word,
                        onValueChange = { word = it },
                        hint = "片名或平台播放页链接",
                        modifier = Modifier.weight(1f),
                        onSubmit = { search(word) },
                    )
                    Spacer(Modifier.width(playerDim(R.dimen.vs_5)))
                    SheetButton(text = stringResource(R.string.common_search), onClick = { search(word) })
                }
                Spacer(Modifier.height(playerDim(R.dimen.vs_10)))
                Box(
                    Modifier
                        .weight(1f)
                        .padding(horizontal = playerDim(R.dimen.vs_30)),
                ) {
                    if (loading) {
                        SheetLoading(size = playerDim(R.dimen.vs_50))
                    } else if (failure.isNotEmpty()) {
                        Column(Modifier.align(Alignment.Center), horizontalAlignment = Alignment.CenterHorizontally) {
                            androidx.compose.material3.Text(failure)
                            Row(horizontalArrangement = Arrangement.spacedBy(playerDim(R.dimen.vs_10))) {
                                SheetButton(text = "重试", onClick = { search(word) })
                                if (!builtin && DanmakuApi.hasAlternative()) {
                                    SheetButton(text = "用内置源搜索", onClick = { builtin = true; search(word) })
                                }
                            }
                        }
                    } else {
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(playerDim(R.dimen.vs_5))) {
                            itemsIndexed(results) { _, item ->
                                SheetButton(text = item.name, onClick = {
                                    loading = true
                                    scope.launch {
                                        val danmu = try {
                                            DanmakuApi.loadSearchResult(item)
                                        } catch (e: DanmakuApi.DanmakuException) {
                                            loading = false
                                            Toast.makeText(context, e.message ?: "", Toast.LENGTH_SHORT).show()
                                            return@launch
                                        }
                                        dismiss()
                                        sheet.onLoad(danmu)
                                    }
                                })
                            }
                        }
                    }
                }
                Spacer(Modifier.height(playerDim(R.dimen.vs_30)))
            }
    }
    }
}

@Composable
private fun MediaRefSettings() {
    val scope=rememberCoroutineScope()
    var configured by remember { mutableStateOf(false) }
    var open by remember { mutableStateOf(false) }
    var saving by remember { mutableStateOf(false) }
    var key by remember { mutableStateOf("") }
    var error by remember { mutableStateOf(false) }
    val store=com.github.avbox.osc.util.MediaRefKey
    LaunchedEffect(Unit) {
        configured=kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO){store.read().isNotEmpty()}
    }
    SheetLabelRow(if(configured) "MediaRef · 已配置" else "MediaRef 综艺弹幕") {
        androidx.compose.material3.TextButton(onClick={open=true}) { androidx.compose.material3.Text("配置") }
    }
    fun save(value:String) {
        saving=true
        scope.launch {
            try {
                kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO){store.save(value)}
                key="";configured=value.isNotEmpty();open=false;error=false
            } catch(e:kotlinx.coroutines.CancellationException){ throw e }
            catch(_:Exception){error=true}
            finally { saving=false }
        }
    }
    if(open) androidx.compose.material3.AlertDialog(
        onDismissRequest={if(!saving){open=false;key="";error=false}},
        title={androidx.compose.material3.Text("MediaRef 综艺弹幕")},
        text={
            Column {
                androidx.compose.material3.Text("配置后将综艺片名发送给 MediaRef 查找平台，按期数或日期核对单集。留空可继续使用原有弹幕。")
                androidx.compose.material3.OutlinedTextField(value=key,onValueChange={key=it;error=false},
                    singleLine=true,isError=error,visualTransformation=androidx.compose.ui.text.input.PasswordVisualTransformation(),
                    label={androidx.compose.material3.Text("MediaRef API Key")})
                if(error) androidx.compose.material3.Text("密钥格式错误或无法保存")
            }
        },
        confirmButton={androidx.compose.material3.TextButton(enabled=!saving && key.isNotBlank(),onClick={save(key.trim())}) { androidx.compose.material3.Text("保存") }},
        dismissButton={if(configured) androidx.compose.material3.TextButton(enabled=!saving,onClick={save("")}) { androidx.compose.material3.Text("清除密钥") }}
    )
}
