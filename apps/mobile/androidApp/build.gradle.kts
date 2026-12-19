import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// Push notifications and Google sign-in need Firebase: enabled when androidApp/google-services.json exists.
if (file("google-services.json").exists()) apply(plugin = "com.google.gms.google-services")

val keystoreProps = Properties().apply {
    rootProject.file("keystore.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}
val appVersion = Properties().apply { rootProject.file("version.properties").inputStream().use { load(it) } }
fun signing(key: String, env: String): String? = keystoreProps.getProperty(key) ?: System.getenv(env)

android {
    namespace = "com.tilawaspace.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.tilawaspace.app"
        minSdk = 24
        targetSdk = 36
        // One place for the version: apps/mobile/version.properties.
        versionCode = appVersion.getProperty("versionCode").trim().toInt()
        versionName = appVersion.getProperty("versionName").trim()
    }

    // Two store builds of the same app: "standard" (Google Play + the website APK, Firebase push) and
    // "huawei" (AppGallery: adds Huawei Push Kit for phones without Google services; FCM still used where available).
    buildFeatures { buildConfig = true }
    flavorDimensions += "store"
    productFlavors {
        create("standard") { dimension = "store"; isDefault = true }
        create("huawei") {
            dimension = "store"
            buildConfigField("String", "HMS_APP_ID", "\"120258763\"")
            proguardFile("proguard-huawei.pro")
        }
    }

    signingConfigs {
        create("release") {
            val store = signing("storeFile", "ANDROID_KEYSTORE_FILE")
            if (store != null && file(store).exists()) {
                storeFile = file(store)
                storePassword = signing("storePassword", "ANDROID_KEYSTORE_PASSWORD")
                keyAlias = signing("keyAlias", "ANDROID_KEY_ALIAS")
                keyPassword = signing("keyPassword", "ANDROID_KEY_PASSWORD")
            }
        }
    }

    // CI runs lint for the checks that break a release outright (e.g. a view the home-screen widgets can't use).
    lint {
        checkOnly += setOf("RemoteViewLayout", "MissingClass", "MissingPermission")
        abortOnError = true
        checkReleaseBuilds = false
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            val release = signingConfigs.getByName("release")
            signingConfig = if (release.storeFile != null) release else signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    packaging { resources { excludes += "/META-INF/{AL2.0,LGPL2.1,INDEX.LIST}" } }
}

dependencies {
    implementation(project(":shared"))
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.core:core-splashscreen:1.0.1")
    // Google Play in-app update and in-app review (Google Play / website build only).
    add("standardImplementation", "com.google.android.play:app-update-ktx:2.1.0")
    add("standardImplementation", "com.google.android.play:review-ktx:2.0.2")
    // Huawei Push Kit (AppGallery build only).
    add("huaweiImplementation", "com.huawei.hms:push:6.12.0.300")
}
