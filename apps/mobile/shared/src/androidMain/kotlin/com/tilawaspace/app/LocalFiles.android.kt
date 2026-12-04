package com.tilawaspace.app

import java.io.File

actual object LocalFiles {
    private fun f(name: String) = File(AndroidPlatform.context.filesDir, name)
    actual fun write(name: String, bytes: ByteArray) {
        val file = f(name); file.parentFile?.mkdirs()
        val tmp = File(file.path + ".part"); tmp.writeBytes(bytes); tmp.renameTo(file)
    }
    actual fun read(name: String): ByteArray? = f(name).takeIf { it.isFile }?.readBytes()
    actual fun exists(name: String): Boolean = f(name).exists()
    actual fun delete(name: String) { f(name).deleteRecursively() }
    actual fun size(name: String): Long = f(name).walkTopDown().filter { it.isFile }.sumOf { it.length() }
    actual fun url(name: String): String = "file://" + f(name).absolutePath
}
