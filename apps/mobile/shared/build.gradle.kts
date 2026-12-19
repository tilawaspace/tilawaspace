import org.jetbrains.kotlin.gradle.ExperimentalKotlinGradlePluginApi
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.multiplatform")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("org.jetbrains.compose")
}

val withAndroid = !gradle.startParameter.projectProperties.containsKey("noAndroid")
if (withAndroid) apply(plugin = "com.android.library")

val ktor = "3.1.3"
val coil = "3.2.0"

kotlin {
    compilerOptions { freeCompilerArgs.add("-Xexpect-actual-classes") }
    if (withAndroid) {
        androidTarget {
            @OptIn(ExperimentalKotlinGradlePluginApi::class)
            compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
        }
    }
    // Desktop: only to compile and preview the shared code on machines without Android/Xcode.
    jvm("desktop")

    listOf(iosArm64(), iosSimulatorArm64(), iosX64()).forEach {
        it.binaries.framework {
            baseName = "Shared"
            isStatic = true
        }
    }

    sourceSets {
        commonMain.dependencies {
            implementation(compose.runtime)
            implementation(compose.foundation)
            implementation(compose.material3)
            implementation(compose.materialIconsExtended)
            implementation(compose.ui)
            implementation(compose.components.resources)
            implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.10.2")
            implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.1")
            implementation("org.jetbrains.kotlinx:kotlinx-datetime:0.6.2")
            implementation("io.ktor:ktor-client-core:$ktor")
            implementation("io.ktor:ktor-client-content-negotiation:$ktor")
            implementation("io.ktor:ktor-serialization-kotlinx-json:$ktor")
            implementation("io.coil-kt.coil3:coil-compose:$coil")
            implementation("io.coil-kt.coil3:coil-network-ktor3:$coil")
            implementation("com.russhwolf:multiplatform-settings-no-arg:1.3.0")
            // Photo / audio file pickers on Android and iOS.
            implementation("io.github.vinceglb:filekit-compose:0.8.8")
            // App lifecycle (live connection only while the app is on screen).
            implementation("org.jetbrains.androidx.lifecycle:lifecycle-runtime-compose:2.8.4")
        }
        commonTest.dependencies {
            implementation(kotlin("test"))
        }
        if (withAndroid) {
            androidMain.dependencies {
                implementation("io.ktor:ktor-client-okhttp:$ktor")
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
                implementation("androidx.activity:activity-compose:1.12.4")
                // Push notifications and Google sign-in (Firebase). Inactive until google-services.json is added.
                implementation(project.dependencies.platform("com.google.firebase:firebase-bom:33.7.0"))
                implementation("com.google.firebase:firebase-messaging")
                implementation("com.google.firebase:firebase-auth")
                implementation("androidx.credentials:credentials:1.3.0")
                implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
                implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.10.2")
                // Google sign-in fallback shown inside the app (Custom Tab) instead of the external browser.
                implementation("androidx.browser:browser:1.8.0")
                // Turning location on from inside the app (the system "Turn on location?" dialog) and fused location.
                implementation("com.google.android.gms:play-services-location:21.3.0")
                // Media-style playback notification + lock-screen controls.
                implementation("androidx.media:media:1.7.0")
                // Gapless recitation: the next ayah follows with no pause or click (trims MP3 encoder padding).
                implementation("androidx.media3:media3-exoplayer:1.5.1")
            }
        }
        iosMain.dependencies {
            implementation("io.ktor:ktor-client-darwin:$ktor")
        }
        val desktopMain by getting {
            dependencies {
                implementation(compose.desktop.currentOs)
                implementation("io.ktor:ktor-client-okhttp:$ktor")
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-swing:1.10.2")
            }
        }
    }
}

compose.resources {
    publicResClass = true
    packageOfResClass = "com.tilawaspace.shared.res"
    generateResClass = always
}

if (withAndroid) {
    // Configured without AGP types so this script also compiles when AGP is absent (-PnoAndroid).
    extensions.getByName("android").withGroovyBuilder {
        setProperty("namespace", "com.tilawaspace.shared")
        setProperty("compileSdk", 36)
        "defaultConfig" { setProperty("minSdk", 24) }
        "compileOptions" {
            setProperty("sourceCompatibility", JavaVersion.VERSION_17)
            setProperty("targetCompatibility", JavaVersion.VERSION_17)
        }
    }
}
