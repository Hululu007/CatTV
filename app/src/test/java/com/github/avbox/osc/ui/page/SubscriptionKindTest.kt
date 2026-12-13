package com.github.avbox.osc.ui.page

import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(application = android.app.Application::class, manifest = Config.NONE, sdk = [35])
class SubscriptionKindTest {
    @Test fun classifySubscriptions() {
        assertEquals(SubscriptionKind.CAT, subscriptionKind("index.js.md5", "a".repeat(32)))
        assertEquals(SubscriptionKind.UNKNOWN, subscriptionKind("index.js.md5", ""))
        assertEquals(SubscriptionKind.PY, subscriptionKind("a.json", "", listOf("./a.py")))
        assertEquals(SubscriptionKind.JS, subscriptionKind("a.js?v=1", ""))
        assertEquals(SubscriptionKind.BOX, subscriptionKind("a.txt", """{"sites":[{"api":"a.py"},{"api":"b.js"}]}"""))
        assertEquals(SubscriptionKind.CAT, subscriptionKind("a.txt", "", listOf("cattv-node://local")))
    }
}
