package com.github.avbox.osc.ui.page

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

@Composable
internal fun DisclaimerDialog(onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("免责声明") },
        text = {
            Column(Modifier.heightIn(max = 480.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text("CatTV Lite 提供媒体播放、资源配置与影视信息展示功能。请在了解内容来源后使用。")
                val sections = listOf(
                    "内容来源" to "播放内容由用户导入的本地文件、订阅或第三方接口提供。影视介绍、海报、评分等信息可能来自第三方元数据服务，相关权利归各权利人所有。",
                    "合法使用" to "请仅访问和使用已获得授权的资源，遵守适用法律及第三方服务条款，尊重著作权和隐私。请勿通过本应用传播侵权内容或规避访问权限及版权保护措施。",
                    "第三方服务" to "第三方接口、脚本及插件的可用性、安全性和信息准确性可能发生变化。导入前请确认来源可信，谨慎提供账户凭据，并妥善保存个人配置。",
                    "使用风险" to "网络故障、接口变更、设备兼容性等可能影响播放与数据保存。建议定期备份配置。应用无法保证所有第三方资源持续可用。",
                    "权利与反馈" to "如发现应用内展示的信息或功能涉及权利问题，请通过关于应用中的项目入口反馈，并提供具体页面、内容及相关说明，以便核查处理。",
                    "声明范围" to "本说明用于介绍应用功能及使用注意事项，不排除或限制适用法律规定不得排除或限制的责任。"
                )
                sections.forEach { (title, body) ->
                    Text(title, style = MaterialTheme.typography.titleSmall)
                    Text(body, style = MaterialTheme.typography.bodyMedium)
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("我知道了") } }
    )
}
