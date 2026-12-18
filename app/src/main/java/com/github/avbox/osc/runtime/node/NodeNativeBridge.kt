package com.github.avbox.osc.runtime.node

import android.content.Context
import com.github.avbox.osc.BuildConfig
import java.io.RandomAccessFile
import java.nio.channels.FileLock

internal object NodeNativeBridge {
    private var usage: RandomAccessFile? = null
    private var lease: FileLock? = null

    fun load(context: Context) {
        if (BuildConfig.BUNDLED_NODE) {
            System.loadLibrary("node")
        } else {
            val lock = NodePackage.lock(context)
            usage = lock
            lease = lock.channel.lock(0L,Long.MAX_VALUE,true)
            System.loadLibrary("c++_shared")
            System.load(NodePackage.checked(context).absolutePath)
        }
        System.loadLibrary("cattv_node")
    }

    @JvmStatic
    external fun start(arguments: Array<String>, directory: String): Int
}
