package com.mongolaingames.app

import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.RenderProcessGoneDetail
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.RequiresApi
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.google.android.material.button.MaterialButton
import com.google.android.material.progressindicator.LinearProgressIndicator

class MainActivity : AppCompatActivity() {

    private enum class ErrorKind {
        NONE,
        OFFLINE,
        GENERIC,
        SSL,
    }

    private lateinit var contentContainer: FrameLayout
    private lateinit var webViewHost: FrameLayout
    private lateinit var fullscreenContainer: FrameLayout
    private lateinit var progressIndicator: LinearProgressIndicator
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorIcon: ImageView
    private lateinit var errorTitle: TextView
    private lateinit var errorMessage: TextView
    private lateinit var reconnectedHint: TextView
    private lateinit var retryButton: MaterialButton
    private lateinit var connectivityMonitor: ConnectivityMonitor

    private var webView: WebView? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var customView: View? = null
    private var customViewCallback: WebChromeClient.CustomViewCallback? = null

    private val mainHandler = Handler(Looper.getMainLooper())
    private val spaHistoryStack = SpaHistoryStack(maxEntries = 50)
    private val activeTransportWebViews = LinkedHashSet<WebView>()

    private var isSplashReady = false
    private var hasMainFrameError = false
    private var hasLoadedSuccessfully = false
    private var currentErrorKind = ErrorKind.NONE
    private var lastAttemptedUrl: String = BuildConfig.SITE_URL
    private var pendingBackTargetUrl: String? = null
    private var lastBackPressedAtMs: Long = 0L
    private var autoRetryRunnable: Runnable? = null

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = filePathCallback
            filePathCallback = null
            callback?.onReceiveValue(FileChooserHelper.parseResult(result.resultCode, result.data))
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        val splashScreen = installSplashScreen()
        super.onCreate(savedInstanceState)

        val darkBarColor = Color.parseColor("#0B0B0D")
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(darkBarColor),
            navigationBarStyle = SystemBarStyle.dark(darkBarColor),
        )

        splashScreen.setKeepOnScreenCondition { !isSplashReady }
        mainHandler.postDelayed({ isSplashReady = true }, SPLASH_MAX_HOLD_MS)

        setContentView(R.layout.activity_main)
        bindViews()
        applyWindowInsets()
        setupBackNavigation()

        connectivityMonitor = ConnectivityMonitor(this) { isOnline ->
            handleConnectivityChanged(isOnline)
        }

        val initialWebView = findViewById<WebView>(R.id.webView)
        attachWebView(initialWebView)
        // Refresh only WebView's HTTP resource cache; preserve cookies and DOM storage sessions.
        initialWebView.clearCache(true)

        if (savedInstanceState != null) {
            lastAttemptedUrl = savedInstanceState.getString(STATE_LAST_URL) ?: BuildConfig.SITE_URL
            spaHistoryStack.restore(savedInstanceState.getStringArrayList(STATE_SPA_HISTORY))
            val restored = initialWebView.restoreState(savedInstanceState)
            val appLinkUrl = extractSafeAppLink(intent)
            if (appLinkUrl != null) {
                loadTargetUrl(appLinkUrl)
            } else if (restored == null) {
                loadTargetUrl(lastAttemptedUrl)
            }
        } else {
            val initialUrl = extractSafeAppLink(intent) ?: BuildConfig.SITE_URL
            loadTargetUrl(initialUrl)
        }
    }

    override fun onStart() {
        super.onStart()
        connectivityMonitor.start()
    }

    override fun onResume() {
        super.onResume()
        webView?.onResume()
        webView?.resumeTimers()
        if (customView != null) {
            setImmersiveSystemBars(true)
        }
    }

    override fun onPause() {
        webView?.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onStop() {
        connectivityMonitor.stop()
        CookieManager.getInstance().flush()
        super.onStop()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val appLinkUrl = extractSafeAppLink(intent)
        if (appLinkUrl != null) {
            loadTargetUrl(appLinkUrl)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putString(STATE_LAST_URL, lastAttemptedUrl)
        outState.putStringArrayList(STATE_SPA_HISTORY, spaHistoryStack.toArrayList())
        webView?.saveState(outState)
    }

    override fun onDestroy() {
        cancelAutoRetry()
        mainHandler.removeCallbacksAndMessages(null)
        connectivityMonitor.stop()
        exitFullscreenCustomView()

        filePathCallback?.onReceiveValue(null)
        filePathCallback = null

        val transports = activeTransportWebViews.toList()
        activeTransportWebViews.clear()
        transports.forEach { destroyWebViewSafely(it) }

        destroyWebViewSafely(webView)
        webView = null
        super.onDestroy()
    }

    private fun bindViews() {
        contentContainer = findViewById(R.id.contentContainer)
        webViewHost = findViewById(R.id.webViewHost)
        fullscreenContainer = findViewById(R.id.fullscreenContainer)
        progressIndicator = findViewById(R.id.progressIndicator)
        errorOverlay = findViewById(R.id.errorOverlay)
        errorIcon = findViewById(R.id.errorIcon)
        errorTitle = findViewById(R.id.errorTitle)
        errorMessage = findViewById(R.id.errorMessage)
        reconnectedHint = findViewById(R.id.reconnectedHint)
        retryButton = findViewById(R.id.retryButton)

        retryButton.setOnClickListener { retryLoad() }
    }

    private fun applyWindowInsets() {
        ViewCompat.setOnApplyWindowInsetsListener(contentContainer) { view, windowInsets ->
            val systemBars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout(),
            )
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            view.setPadding(
                systemBars.left,
                systemBars.top,
                systemBars.right,
                maxOf(systemBars.bottom, ime.bottom),
            )
            windowInsets
        }
    }

    private fun attachWebView(target: WebView) {
        webView = target
        WebViewConfigurator.configure(target)
        target.webViewClient = createWebViewClient()
        target.webChromeClient = createWebChromeClient()
    }

    private fun createWebViewClient(): WebViewClient {
        return object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest,
            ): Boolean {
                val url = request.url?.toString()
                if (!request.isForMainFrame) {
                    return !UrlRoutingPolicy.isHttpsUrl(url)
                }
                return handleNavigationUrl(url)
            }

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                if (!url.isNullOrBlank() && UrlRoutingPolicy.isHttpsUrl(url)) {
                    lastAttemptedUrl = url
                }
                hasMainFrameError = false
                isSplashReady = true
                if (currentErrorKind != ErrorKind.SSL) {
                    progressIndicator.visibility = View.VISIBLE
                    if (progressIndicator.progress < 15) {
                        progressIndicator.setProgressCompat(15, true)
                    }
                }
            }

            override fun onPageFinished(view: WebView, url: String?) {
                super.onPageFinished(view, url)
                isSplashReady = true
                progressIndicator.setProgressCompat(100, true)
                progressIndicator.visibility = View.GONE

                if (!hasMainFrameError) {
                    hasLoadedSuccessfully = true
                    hideErrorOverlay()
                    val normalized = UrlRoutingPolicy.normalizeSpaHistoryUrl(url, BuildConfig.SITE_HOST)
                    if (normalized != null && pendingBackTargetUrl == null) {
                        spaHistoryStack.record(normalized)
                    }
                }
                CookieManager.getInstance().flush()
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String?, isReload: Boolean) {
                super.doUpdateVisitedHistory(view, url, isReload)
                val normalized = UrlRoutingPolicy.normalizeSpaHistoryUrl(url, BuildConfig.SITE_HOST)
                    ?: return
                val expectedBack = pendingBackTargetUrl
                if (expectedBack != null && (normalized == expectedBack ||
                        (UrlRoutingPolicy.isHomeUrl(normalized, BuildConfig.SITE_HOST) &&
                            UrlRoutingPolicy.isHomeUrl(expectedBack, BuildConfig.SITE_HOST)))
                ) {
                    pendingBackTargetUrl = null
                } else if (!isReload) {
                    pendingBackTargetUrl = null
                    spaHistoryStack.record(normalized)
                }
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError,
            ) {
                if (!request.isForMainFrame) return
                val description = error.description?.toString().orEmpty()
                if (description.contains("ERR_ABORTED", ignoreCase = true)) return

                hasMainFrameError = true
                isSplashReady = true
                progressIndicator.visibility = View.GONE

                val failedUrl = request.url?.toString()
                if (UrlRoutingPolicy.isHttpsUrl(failedUrl)) {
                    lastAttemptedUrl = failedUrl!!
                }

                val isOfflineError = !connectivityMonitor.isOnline() ||
                    error.errorCode == ERROR_HOST_LOOKUP ||
                    error.errorCode == ERROR_CONNECT ||
                    error.errorCode == ERROR_TIMEOUT ||
                    description.contains("ERR_INTERNET_DISCONNECTED", ignoreCase = true) ||
                    description.contains("ERR_NETWORK_CHANGED", ignoreCase = true)

                showErrorOverlay(if (isOfflineError) ErrorKind.OFFLINE else ErrorKind.GENERIC)
            }

            override fun onReceivedHttpError(
                view: WebView,
                request: WebResourceRequest,
                errorResponse: WebResourceResponse,
            ) {
                if (!request.isForMainFrame) return
                if (errorResponse.statusCode >= 500) {
                    hasMainFrameError = true
                    isSplashReady = true
                    progressIndicator.visibility = View.GONE
                    showErrorOverlay(ErrorKind.GENERIC)
                }
            }

            override fun onReceivedSslError(
                view: WebView,
                handler: SslErrorHandler,
                error: SslError,
            ) {
                // Never bypass SSL certificate validation.
                handler.cancel()
                val failingHost = Uri.parse(error.url.orEmpty()).host
                val activeHost = Uri.parse(lastAttemptedUrl).host
                if (!hasLoadedSuccessfully || failingHost == null || failingHost == activeHost) {
                    hasMainFrameError = true
                    isSplashReady = true
                    progressIndicator.visibility = View.GONE
                    showErrorOverlay(ErrorKind.SSL)
                }
            }

            @RequiresApi(Build.VERSION_CODES.O)
            override fun onRenderProcessGone(
                view: WebView,
                detail: RenderProcessGoneDetail,
            ): Boolean {
                if (view != webView) {
                    activeTransportWebViews.remove(view)
                    destroyWebViewSafely(view)
                    return true
                }

                exitFullscreenCustomView()
                destroyWebViewSafely(view)
                webView = null

                val replacement = WebView(this@MainActivity).apply {
                    layoutParams = FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    )
                    overScrollMode = View.OVER_SCROLL_NEVER
                }
                webViewHost.removeAllViews()
                webViewHost.addView(replacement)
                attachWebView(replacement)

                if (connectivityMonitor.isOnline()) {
                    loadTargetUrl(lastAttemptedUrl)
                } else {
                    showErrorOverlay(ErrorKind.OFFLINE)
                }
                return true
            }
        }
    }

    private fun createWebChromeClient(): WebChromeClient {
        return object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (hasMainFrameError || errorOverlay.visibility == View.VISIBLE) {
                    progressIndicator.visibility = View.GONE
                    return
                }
                if (newProgress >= 100) {
                    progressIndicator.setProgressCompat(100, true)
                    progressIndicator.visibility = View.GONE
                } else {
                    progressIndicator.visibility = View.VISIBLE
                    progressIndicator.setProgressCompat(newProgress.coerceAtLeast(10), true)
                }
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?,
            ): Boolean {
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback

                if (filePathCallback == null) return false

                return try {
                    val pickerIntent = FileChooserHelper.createPickerIntent(fileChooserParams)
                    fileChooserLauncher.launch(pickerIntent)
                    true
                } catch (_: ActivityNotFoundException) {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = null
                    Toast.makeText(
                        this@MainActivity,
                        R.string.no_file_picker_available,
                        Toast.LENGTH_SHORT,
                    ).show()
                    false
                }
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (view == null) {
                    callback?.onCustomViewHidden()
                    return
                }
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customViewCallback = callback
                fullscreenContainer.removeAllViews()
                fullscreenContainer.addView(
                    view,
                    FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT,
                    ),
                )
                fullscreenContainer.visibility = View.VISIBLE
                contentContainer.visibility = View.GONE
                setImmersiveSystemBars(true)
            }

            override fun onHideCustomView() {
                exitFullscreenCustomView()
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?,
            ): Boolean {
                if (!isUserGesture || view == null || resultMsg == null) return false

                // Reject blank script-opened popup dialogs (e.g. Steam OpenID window.open(''))
                // so the website automatically falls back to its built-in redirect flow in-app.
                val hitType = view.hitTestResult.type
                val isAnchorHit = hitType == WebView.HitTestResult.SRC_ANCHOR_TYPE ||
                    hitType == WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE
                if (isDialog && !isAnchorHit) {
                    return false
                }

                val transportWebView = WebView(this@MainActivity)
                WebViewConfigurator.configureEphemeralTransport(transportWebView)
                activeTransportWebViews.add(transportWebView)

                var disposed = false
                val disposeTransport = {
                    if (!disposed) {
                        disposed = true
                        activeTransportWebViews.remove(transportWebView)
                        destroyWebViewSafely(transportWebView)
                    }
                }
                val timeoutRunnable = Runnable { disposeTransport() }
                mainHandler.postDelayed(timeoutRunnable, TRANSPORT_TIMEOUT_MS)

                transportWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        transport: WebView,
                        request: WebResourceRequest,
                    ): Boolean {
                        mainHandler.removeCallbacks(timeoutRunnable)
                        val targetUrl = request.url?.toString()
                        routeNewWindowUrl(targetUrl)
                        disposeTransport()
                        return true
                    }
                }

                val transport = resultMsg.obj as? WebView.WebViewTransport ?: run {
                    mainHandler.removeCallbacks(timeoutRunnable)
                    disposeTransport()
                    return false
                }
                transport.webView = transportWebView
                resultMsg.sendToTarget()
                return true
            }
        }
    }

    private fun handleNavigationUrl(rawUrl: String?): Boolean {
        return when (UrlRoutingPolicy.classify(rawUrl, BuildConfig.SITE_HOST)) {
            NavigationAction.LOAD_IN_WEBVIEW -> false
            NavigationAction.OPEN_CUSTOM_TAB -> {
                rawUrl?.let { openInCustomTab(it) }
                true
            }
            NavigationAction.OPEN_EXTERNAL_BROWSER -> {
                rawUrl?.let { openInExternalBrowser(it) }
                true
            }
            NavigationAction.BLOCK -> {
                Toast.makeText(this, R.string.blocked_insecure_link, Toast.LENGTH_SHORT).show()
                true
            }
        }
    }

    private fun routeNewWindowUrl(rawUrl: String?) {
        when (UrlRoutingPolicy.classify(rawUrl, BuildConfig.SITE_HOST)) {
            NavigationAction.LOAD_IN_WEBVIEW -> rawUrl?.let { loadTargetUrl(it) }
            NavigationAction.OPEN_CUSTOM_TAB -> rawUrl?.let { openInCustomTab(it) }
            NavigationAction.OPEN_EXTERNAL_BROWSER -> rawUrl?.let { openInExternalBrowser(it) }
            NavigationAction.BLOCK -> {
                Toast.makeText(this, R.string.blocked_insecure_link, Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun loadTargetUrl(rawUrl: String) {
        if (!UrlRoutingPolicy.isHttpsUrl(rawUrl)) {
            Toast.makeText(this, R.string.blocked_insecure_link, Toast.LENGTH_SHORT).show()
            return
        }
        cancelAutoRetry()
        lastAttemptedUrl = rawUrl
        hasMainFrameError = false

        if (!connectivityMonitor.isOnline()) {
            isSplashReady = true
            progressIndicator.visibility = View.GONE
            showErrorOverlay(ErrorKind.OFFLINE)
            return
        }

        hideErrorOverlay()
        progressIndicator.visibility = View.VISIBLE
        progressIndicator.setProgressCompat(15, true)
        webView?.loadUrl(rawUrl)
    }

    private fun retryLoad() {
        cancelAutoRetry()
        reconnectedHint.visibility = View.GONE
        if (!connectivityMonitor.isOnline()) {
            showErrorOverlay(ErrorKind.OFFLINE)
            return
        }
        hasMainFrameError = false
        hideErrorOverlay()
        progressIndicator.visibility = View.VISIBLE
        progressIndicator.setProgressCompat(15, true)
        val activeWebView = webView ?: return
        val target = lastAttemptedUrl.takeIf { UrlRoutingPolicy.isHttpsUrl(it) }
            ?: BuildConfig.SITE_URL
        // Retry with fresh HTTP resources without clearing authentication cookies or local storage.
        activeWebView.clearCache(true)
        if (hasLoadedSuccessfully && activeWebView.url == target) {
            activeWebView.reload()
        } else {
            activeWebView.loadUrl(target)
        }
    }

    private fun handleConnectivityChanged(isOnline: Boolean) {
        if (isOnline && errorOverlay.visibility == View.VISIBLE &&
            (currentErrorKind == ErrorKind.OFFLINE || currentErrorKind == ErrorKind.GENERIC)
        ) {
            reconnectedHint.visibility = View.VISIBLE
            cancelAutoRetry()
            val runnable = Runnable { retryLoad() }
            autoRetryRunnable = runnable
            mainHandler.postDelayed(runnable, AUTO_RETRY_DELAY_MS)
        } else if (!isOnline) {
            cancelAutoRetry()
            reconnectedHint.visibility = View.GONE
        }
    }

    private fun cancelAutoRetry() {
        autoRetryRunnable?.let { mainHandler.removeCallbacks(it) }
        autoRetryRunnable = null
    }

    private fun showErrorOverlay(kind: ErrorKind) {
        currentErrorKind = kind
        when (kind) {
            ErrorKind.OFFLINE -> {
                errorIcon.setImageResource(R.drawable.ic_offline_status)
                errorTitle.setText(R.string.offline_title)
                errorMessage.setText(R.string.offline_message)
            }
            ErrorKind.GENERIC -> {
                errorIcon.setImageResource(R.drawable.ic_offline_status)
                errorTitle.setText(R.string.error_title)
                errorMessage.setText(R.string.error_message)
            }
            ErrorKind.SSL -> {
                errorIcon.setImageResource(R.drawable.ic_ssl_error)
                errorTitle.setText(R.string.ssl_error_title)
                errorMessage.setText(R.string.ssl_error_message)
            }
            ErrorKind.NONE -> return
        }
        reconnectedHint.visibility = View.GONE
        webView?.visibility = View.INVISIBLE
        errorOverlay.visibility = View.VISIBLE
    }

    private fun hideErrorOverlay() {
        currentErrorKind = ErrorKind.NONE
        reconnectedHint.visibility = View.GONE
        errorOverlay.visibility = View.GONE
        webView?.visibility = View.VISIBLE
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (customView != null) {
                        exitFullscreenCustomView()
                        return
                    }

                    val activeWebView = webView
                    if (activeWebView != null && activeWebView.canGoBack() &&
                        errorOverlay.visibility != View.VISIBLE
                    ) {
                        activeWebView.goBack()
                        return
                    }

                    val currentUrl = activeWebView?.url
                    val normalizedCurrent = UrlRoutingPolicy.normalizeSpaHistoryUrl(
                        currentUrl,
                        BuildConfig.SITE_HOST,
                    )
                    val previousSpaUrl = spaHistoryStack.popPrevious(normalizedCurrent)
                    if (activeWebView != null && previousSpaUrl != null &&
                        errorOverlay.visibility != View.VISIBLE
                    ) {
                        val hashTarget = if (previousSpaUrl.contains('#')) {
                            previousSpaUrl
                        } else {
                            "${BuildConfig.SITE_URL}#/home"
                        }
                        pendingBackTargetUrl = previousSpaUrl
                        activeWebView.loadUrl(hashTarget)
                        return
                    }

                    if (activeWebView != null &&
                        !UrlRoutingPolicy.isHomeUrl(currentUrl, BuildConfig.SITE_HOST)
                    ) {
                        val homeHashUrl = "${BuildConfig.SITE_URL}#/home"
                        pendingBackTargetUrl = homeHashUrl
                        if (errorOverlay.visibility == View.VISIBLE) {
                            loadTargetUrl(BuildConfig.SITE_URL)
                        } else {
                            activeWebView.loadUrl(homeHashUrl)
                        }
                        return
                    }

                    val now = SystemClock.elapsedRealtime()
                    if (now - lastBackPressedAtMs <= DOUBLE_BACK_EXIT_MS) {
                        isEnabled = false
                        finish()
                    } else {
                        lastBackPressedAtMs = now
                        Toast.makeText(
                            this@MainActivity,
                            R.string.press_back_again,
                            Toast.LENGTH_SHORT,
                        ).show()
                    }
                }
            },
        )
    }

    private fun exitFullscreenCustomView() {
        val view = customView ?: return
        customView = null
        fullscreenContainer.removeView(view)
        fullscreenContainer.visibility = View.GONE
        contentContainer.visibility = View.VISIBLE
        setImmersiveSystemBars(false)
        try {
            customViewCallback?.onCustomViewHidden()
        } catch (_: Exception) {
            // Ignore callback errors during teardown
        } finally {
            customViewCallback = null
        }
    }

    private fun setImmersiveSystemBars(immersive: Boolean) {
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        if (immersive) {
            controller.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(WindowInsetsCompat.Type.systemBars())
        } else {
            controller.show(WindowInsetsCompat.Type.systemBars())
            controller.isAppearanceLightStatusBars = false
            controller.isAppearanceLightNavigationBars = false
        }
    }

    private fun openInCustomTab(rawUrl: String) {
        if (!UrlRoutingPolicy.isHttpsUrl(rawUrl)) return
        val uri = Uri.parse(rawUrl)
        val darkColor = Color.parseColor("#0B0B0D")
        val colorScheme = CustomTabColorSchemeParams.Builder()
            .setToolbarColor(darkColor)
            .setNavigationBarColor(darkColor)
            .build()
        val customTabsIntent = CustomTabsIntent.Builder()
            .setDefaultColorSchemeParams(colorScheme)
            .setShowTitle(true)
            .setUrlBarHidingEnabled(true)
            .build()
        try {
            customTabsIntent.launchUrl(this, uri)
        } catch (_: ActivityNotFoundException) {
            openInExternalBrowser(rawUrl)
        }
    }

    private fun openInExternalBrowser(rawUrl: String) {
        if (!UrlRoutingPolicy.isHttpsUrl(rawUrl)) return
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(rawUrl)).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK
        }
        try {
            startActivity(intent)
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, R.string.no_browser_available, Toast.LENGTH_SHORT).show()
        }
    }

    private fun extractSafeAppLink(intent: Intent?): String? {
        if (intent?.action != Intent.ACTION_VIEW) return null
        val dataUrl = intent.dataString ?: return null
        return dataUrl.takeIf { UrlRoutingPolicy.isSafeAppLink(it, BuildConfig.SITE_HOST) }
    }

    private fun destroyWebViewSafely(target: WebView?) {
        if (target == null) return
        try {
            target.stopLoading()
            target.webChromeClient = null
            target.webViewClient = WebViewClient()
            (target.parent as? ViewGroup)?.removeView(target)
            target.removeAllViews()
            target.destroy()
        } catch (_: Exception) {
            // Ignore teardown errors
        }
    }

    companion object {
        private const val STATE_LAST_URL = "state_last_url"
        private const val STATE_SPA_HISTORY = "state_spa_history"
        private const val SPLASH_MAX_HOLD_MS = 1200L
        private const val DOUBLE_BACK_EXIT_MS = 2000L
        private const val AUTO_RETRY_DELAY_MS = 400L
        private const val TRANSPORT_TIMEOUT_MS = 5000L
    }
}
