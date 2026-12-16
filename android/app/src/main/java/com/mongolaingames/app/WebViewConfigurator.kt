package com.mongolaingames.app

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Build
import android.webkit.CookieManager
import android.webkit.WebSettings
import android.webkit.WebView

object WebViewConfigurator {

    @SuppressLint("SetJavaScriptEnabled")
    fun configure(webView: WebView) {
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        webView.setBackgroundColor(Color.parseColor("#0B0B0D"))

        webView.settings.apply {
            // Required by the React/Vite web application
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true

            // Responsive viewport preservation without altering site design
            useWideViewPort = true
            loadWithOverviewMode = true
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false

            // HTML5 audio/video playback & caching
            mediaPlaybackRequiresUserGesture = false
            cacheMode = WebSettings.LOAD_DEFAULT
            loadsImagesAutomatically = true

            // Controlled multi-window support for target="_blank" external links
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(true)

            // Hardened transport and local storage boundaries (no JS bridges registered)
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            allowFileAccess = false
            allowContentAccess = false
            @Suppress("DEPRECATION")
            run {
                allowFileAccessFromFileURLs = false
                allowUniversalAccessFromFileURLs = false
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                safeBrowsingEnabled = true
            }
        }

        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)
    }

    /**
     * Minimal, script-disabled configuration for temporary target="_blank" transport WebViews.
     */
    fun configureEphemeralTransport(transportWebView: WebView) {
        transportWebView.settings.apply {
            javaScriptEnabled = false
            domStorageEnabled = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        }
    }
}
