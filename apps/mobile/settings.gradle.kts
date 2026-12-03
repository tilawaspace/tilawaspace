rootProject.name = "TilawaSpaceMobile"

pluginManagement {
    repositories {
        google()
        maven("https://maven.google.com") // same repository under another address
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositories {
        google()
        maven("https://maven.google.com") // same repository under another address
        mavenCentral()
    }
}

// Local machines without the Android SDK can still compile the shared code (desktop target):
//   ./gradlew -PnoAndroid :shared:compileKotlinDesktop
val withAndroid = !providers.gradleProperty("noAndroid").isPresent
include(":shared")
if (withAndroid) include(":androidApp")
