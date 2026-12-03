# Methods called from the website's JavaScript.
-keepclassmembers class com.tilawaspace.app.WebBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
