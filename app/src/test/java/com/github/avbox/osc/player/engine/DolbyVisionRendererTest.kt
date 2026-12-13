package com.github.avbox.osc.player.engine

import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.MimeTypes
import androidx.media3.decoder.DecoderInputBuffer
import androidx.media3.exoplayer.FormatHolder
import androidx.media3.exoplayer.Renderer
import androidx.media3.exoplayer.RendererCapabilities
import androidx.media3.exoplayer.RendererConfiguration
import androidx.media3.exoplayer.source.MediaSource.MediaPeriodId
import androidx.media3.exoplayer.source.SampleStream
import java.lang.reflect.Proxy
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [28], application = android.app.Application::class)
class DolbyVisionRendererTest {
    private val format = Format.Builder().setSampleMimeType(MimeTypes.VIDEO_H264).setCodecs("avc1.640028").build()

    @Test fun keepsOriginalStreamIdentityAndForwardsOrdinarySamples() {
        var enabledStream: SampleStream? = null
        val renderer = renderer { name, args ->
            if (name == "enable") enabledStream = args?.get(2) as SampleStream
        }
        val wrapper = DolbyVisionRenderer(renderer, DolbyVisionCompatibility(RuntimeEnvironment.getApplication()))
        val source = stream()
        wrapper.enable(RendererConfiguration.DEFAULT, arrayOf(format), source, 0, false, true, 0, 0, MediaPeriodId("test"))
        assertSame(source, wrapper.stream)
        val holder = FormatHolder()
        val buffer = DecoderInputBuffer(DecoderInputBuffer.BUFFER_REPLACEMENT_MODE_NORMAL)
        assertEquals(C.RESULT_FORMAT_READ, requireNotNull(enabledStream).readData(holder, buffer, 0))
        assertSame(format, holder.format)
        wrapper.disable()
        assertNull(wrapper.stream)
    }

    @Test fun forwardsCapabilitiesAndOutputMessages() {
        var message: Any? = null
        val renderer = renderer { name, args -> if (name == "handleMessage") message = args?.get(1) }
        val wrapper = DolbyVisionRenderer(renderer, DolbyVisionCompatibility(RuntimeEnvironment.getApplication()))
        assertEquals(RendererCapabilities.create(C.FORMAT_HANDLED), wrapper.capabilities.supportsFormat(format))
        val output = Any()
        wrapper.handleMessage(Renderer.MSG_SET_VIDEO_OUTPUT, output)
        assertSame(output, message)
    }

    private fun renderer(observe: (String, Array<out Any?>?) -> Unit): Renderer {
        val capabilities = Proxy.newProxyInstance(RendererCapabilities::class.java.classLoader, arrayOf(RendererCapabilities::class.java)) { _, method, _ ->
            when (method.name) {
                "supportsFormat" -> RendererCapabilities.create(C.FORMAT_HANDLED)
                "getTrackType" -> C.TRACK_TYPE_VIDEO
                "getName" -> "test"
                else -> null
            }
        } as RendererCapabilities
        return Proxy.newProxyInstance(Renderer::class.java.classLoader, arrayOf(Renderer::class.java)) { _, method, args ->
            observe(method.name, args)
            if (method.name == "getCapabilities") capabilities else null
        } as Renderer
    }

    private fun stream() = object : SampleStream {
        override fun isReady() = true
        override fun maybeThrowError() = Unit
        override fun skipData(positionUs: Long) = 0
        override fun readData(holder: FormatHolder, buffer: DecoderInputBuffer, readFlags: Int): Int {
            holder.format = format
            return C.RESULT_FORMAT_READ
        }
    }
}
