// The Android Gradle plugin is only put on the classpath when Android is built (CI, Android Studio).
// `-PnoAndroid` skips it, so the shared code can be compiled where Google's repository is unreachable.
buildscript {
    val withAndroid = !gradle.startParameter.projectProperties.containsKey("noAndroid")
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        if (withAndroid) {
            classpath("com.android.tools.build:gradle:8.10.1")
            classpath("com.google.gms:google-services:4.4.2")
        }
    }
}

plugins {
    id("org.jetbrains.kotlin.multiplatform") version "2.1.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.1.21" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.1.21" apply false
    id("org.jetbrains.kotlin.android") version "2.1.21" apply false
    id("org.jetbrains.compose") version "1.8.1" apply false
}
