package com.github.avbox.osc.ui

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.github.avbox.osc.R
import com.github.avbox.osc.testing.TestApplication
import com.github.avbox.osc.ui.page.HomeSearchButton
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

@RunWith(AndroidJUnit4::class)
@Config(sdk = [35], application = TestApplication::class)
class HomeSearchButtonTest {
    @get:Rule val compose = createAndroidComposeRule<ComposeTestActivity>()

    @Test fun posterCountsFitInsideMargins() {
        for (count in 2..6) {
            val width = homePosterWidth(360f, 16f, 12f, count)
            assertEquals(328f, width * count + 12f * (count - 1), .001f)
        }
    }

    @Test fun largeIconKeepsSquareButtonAndSingleClick() {
        var clicks = 0
        compose.setContent { HomeSearchButton(48.dp, 2f) { clicks++ } }
        compose.onNodeWithContentDescription(compose.activity.getString(R.string.common_search))
            .assertWidthIsEqualTo(48.dp).assertHeightIsEqualTo(48.dp)
            .performTouchInput { click() }
        compose.runOnIdle { assertEquals(1, clicks) }
    }
}
