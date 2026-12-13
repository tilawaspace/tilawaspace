rootProject.name = "TilawaSpaceMobile"

pluginManagement {
    repositories {
        google()
        maven("https://maven.google.com") // same repository under another address
        mavenCentral()
        gradlePluginPortal()
        maven("https://developer.huawei.com/repo/") // Huawei Push Kit (AppGallery build)
    }
}
dependencyResolutionManagement {
    repositories {
        google()
        maven("https://maven.google.com") // same repository under another address
        mavenCentral()
        maven("https://developer.huawei.com/repo/") // Huawei Push Kit (AppGallery build)
    }
}

// Local machines without the Android SDK can still compile the shared code (desktop target):
//   ./gradlew -PnoAndroid :shared:compileKotlinDesktop
val withAndroid = !providers.gradleProperty("noAndroid").isPresent
include(":shared")
if (withAndroid) include(":androidApp")
