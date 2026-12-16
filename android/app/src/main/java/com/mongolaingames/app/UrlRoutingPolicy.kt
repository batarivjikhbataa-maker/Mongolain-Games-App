package com.mongolaingames.app

import java.net.URI
import java.net.URLDecoder
import java.nio.charset.StandardCharsets
import java.util.Locale

enum class NavigationAction {
    LOAD_IN_WEBVIEW,
    OPEN_CUSTOM_TAB,
    OPEN_EXTERNAL_BROWSER,
    BLOCK,
}

object UrlRoutingPolicy {

    const val DEFAULT_SITE_HOST = "mongolain-games.pages.dev"

    private val GOOGLE_AUTH_HOSTS = setOf(
        "accounts.google.com",
        "accounts.youtube.com",
        "consent.google.com",
        "myaccount.google.com",
    )

    private val SENSITIVE_FRAGMENT_KEYS = listOf(
        "access_token=",
        "refresh_token=",
        "provider_token=",
        "id_token=",
        "code=",
    )

    fun classify(rawUrl: String?, siteHost: String = DEFAULT_SITE_HOST): NavigationAction {
        val uri = parseHttpsUri(rawUrl) ?: return NavigationAction.BLOCK
        val host = normalizedHost(uri) ?: return NavigationAction.BLOCK
        val expectedSiteHost = siteHost.trim().lowercase(Locale.ROOT).trimEnd('.')
        val path = uri.rawPath.orEmpty()

        if (host == expectedSiteHost) {
            return NavigationAction.LOAD_IN_WEBVIEW
        }

        if (host in GOOGLE_AUTH_HOSTS) {
            return NavigationAction.OPEN_CUSTOM_TAB
        }

        if (host.endsWith(".supabase.co") && host.length > ".supabase.co".length) {
            if (path == "/auth/v1/authorize" && isGoogleProviderQuery(uri.rawQuery)) {
                return NavigationAction.OPEN_CUSTOM_TAB
            }
            if (path.startsWith("/auth/v1/") || path.startsWith("/functions/v1/steam-integration")) {
                return NavigationAction.LOAD_IN_WEBVIEW
            }
            return NavigationAction.OPEN_EXTERNAL_BROWSER
        }

        if ((host == "steamcommunity.com" && (path == "/openid" || path.startsWith("/openid/"))) ||
            host == "login.steampowered.com"
        ) {
            return NavigationAction.LOAD_IN_WEBVIEW
        }

        return NavigationAction.OPEN_EXTERNAL_BROWSER
    }

    fun isHttpsUrl(rawUrl: String?): Boolean = parseHttpsUri(rawUrl) != null

    fun isSafeAppLink(rawUrl: String?, siteHost: String = DEFAULT_SITE_HOST): Boolean {
        val uri = parseHttpsUri(rawUrl) ?: return false
        val host = normalizedHost(uri) ?: return false
        val expectedSiteHost = siteHost.trim().lowercase(Locale.ROOT).trimEnd('.')
        return host == expectedSiteHost
    }

    fun isHomeUrl(rawUrl: String?, siteHost: String = DEFAULT_SITE_HOST): Boolean {
        val uri = parseHttpsUri(rawUrl) ?: return true
        val host = normalizedHost(uri) ?: return true
        val expectedSiteHost = siteHost.trim().lowercase(Locale.ROOT).trimEnd('.')
        if (host != expectedSiteHost) return false

        val path = uri.rawPath.orEmpty()
        if (path.isNotEmpty() && path != "/") return false

        val fragment = uri.rawFragment.orEmpty().trim()
        return fragment.isEmpty() ||
            fragment == "/" ||
            fragment == "/home" ||
            fragment == "home"
    }

    /**
     * Returns a normalized same-origin URL suitable for tracking in-app SPA hash history.
     * Returns null for non-site URLs or callback fragments carrying OAuth tokens/codes.
     */
    fun normalizeSpaHistoryUrl(rawUrl: String?, siteHost: String = DEFAULT_SITE_HOST): String? {
        val uri = parseHttpsUri(rawUrl) ?: return null
        val host = normalizedHost(uri) ?: return null
        val expectedSiteHost = siteHost.trim().lowercase(Locale.ROOT).trimEnd('.')
        if (host != expectedSiteHost) return null

        val fragment = uri.rawFragment.orEmpty()
        val lowerFragment = fragment.lowercase(Locale.ROOT)
        if (SENSITIVE_FRAGMENT_KEYS.any { lowerFragment.contains(it) }) {
            return null
        }

        val path = uri.rawPath.orEmpty().ifEmpty { "/" }
        return if (fragment.isEmpty()) {
            "https://$expectedSiteHost$path"
        } else {
            "https://$expectedSiteHost$path#$fragment"
        }
    }

    private fun parseHttpsUri(rawUrl: String?): URI? {
        val candidate = rawUrl?.trim().orEmpty()
        if (candidate.isEmpty()) return null
        return try {
            val uri = URI(candidate)
            if (!uri.scheme.equals("https", ignoreCase = true)) return null
            if (!uri.rawUserInfo.isNullOrEmpty()) return null
            if (normalizedHost(uri).isNullOrEmpty()) return null
            uri
        } catch (_: Exception) {
            null
        }
    }

    private fun normalizedHost(uri: URI): String? {
        val host = uri.host?.trim()?.lowercase(Locale.ROOT)?.trimEnd('.')
        return host?.takeIf { it.isNotEmpty() }
    }

    private fun isGoogleProviderQuery(rawQuery: String?): Boolean {
        if (rawQuery.isNullOrBlank()) return false
        return rawQuery.split('&').any { pair ->
            val parts = pair.split('=', limit = 2)
            if (parts.size != 2) return@any false
            val key = decodeQueryComponent(parts[0]).lowercase(Locale.ROOT)
            val value = decodeQueryComponent(parts[1]).lowercase(Locale.ROOT)
            key == "provider" && value == "google"
        }
    }

    private fun decodeQueryComponent(value: String): String {
        return try {
            URLDecoder.decode(value, StandardCharsets.UTF_8.name())
        } catch (_: Exception) {
            value
        }
    }
}
