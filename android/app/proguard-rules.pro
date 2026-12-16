# Keep AndroidX & Material classes used via XML/reflection
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Preserve WebChromeClient / WebViewClient callbacks
-keepclassmembers class com.mongolaingames.app.** extends android.webkit.WebViewClient {
    public *;
}
-keepclassmembers class com.mongolaingames.app.** extends android.webkit.WebChromeClient {
    public *;
}
