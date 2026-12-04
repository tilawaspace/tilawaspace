package com.tilawaspace.app

import kotlinx.cinterop.ExperimentalForeignApi
import kotlinx.cinterop.addressOf
import kotlinx.cinterop.usePinned
import platform.Foundation.NSData
import platform.Foundation.NSDocumentDirectory
import platform.Foundation.NSFileManager
import platform.Foundation.NSFileSize
import platform.Foundation.NSNumber
import platform.Foundation.NSSearchPathForDirectoriesInDomains
import platform.Foundation.NSURL
import platform.Foundation.NSUserDomainMask
import platform.Foundation.create
import platform.Foundation.dataWithContentsOfFile
import platform.Foundation.writeToFile
import platform.posix.memcpy

@OptIn(ExperimentalForeignApi::class)
actual object LocalFiles {
    private val root: String by lazy {
        (NSSearchPathForDirectoriesInDomains(NSDocumentDirectory, NSUserDomainMask, true).firstOrNull() as? String ?: "") + "/offline"
    }
    private fun p(name: String) = "$root/$name"
    private val fm get() = NSFileManager.defaultManager

    actual fun write(name: String, bytes: ByteArray) {
        val path = p(name)
        fm.createDirectoryAtPath(path.substringBeforeLast('/'), withIntermediateDirectories = true, attributes = null, error = null)
        val data = if (bytes.isEmpty()) NSData() else bytes.usePinned { NSData.create(bytes = it.addressOf(0), length = bytes.size.toULong()) }
        data.writeToFile(path, atomically = true)
    }

    actual fun read(name: String): ByteArray? {
        val data = NSData.dataWithContentsOfFile(p(name)) ?: return null
        val size = data.length.toInt()
        val out = ByteArray(size)
        if (size > 0) out.usePinned { memcpy(it.addressOf(0), data.bytes, data.length) }
        return out
    }

    actual fun exists(name: String): Boolean = fm.fileExistsAtPath(p(name))
    actual fun delete(name: String) { fm.removeItemAtPath(p(name), error = null) }

    actual fun size(name: String): Long {
        val path = p(name)
        val sub = fm.subpathsOfDirectoryAtPath(path, error = null)
        if (sub == null) return (fm.attributesOfItemAtPath(path, error = null)?.get(NSFileSize) as? NSNumber)?.longLongValue ?: 0L
        return sub.sumOf { s -> (fm.attributesOfItemAtPath("$path/$s", error = null)?.get(NSFileSize) as? NSNumber)?.longLongValue ?: 0L }
    }

    actual fun url(name: String): String = NSURL.fileURLWithPath(p(name)).absoluteString ?: "file://${p(name)}"
}
