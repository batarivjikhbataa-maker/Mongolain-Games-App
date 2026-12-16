package com.mongolaingames.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class UrlRoutingPolicyTest {

    @Test
    fun primarySiteLoadsInWebView() {
        assertEquals(
            NavigationAction.LOAD_IN_WEBVIEW,
            UrlRoutingPolicy.classify("https://mongolain-games.pages.dev/"),
        )
        assertEquals(
            NavigationAction.LOAD_IN_WEBVIEW,
            UrlRoutingPolicy.classify("https://mongolain-games.pages.dev/#/games"),
        )
    }

    @Test
    fun googleOAuthRoutesToCustomTab() {
        assertEquals(
            NavigationAction.OPEN_CUSTOM_TAB,
            UrlRoutingPolicy.classify("https://accounts.google.com/o/oauth2/v2/auth?client_id=123"),
        )
        assertEquals(
            NavigationAction.OPEN_CUSTOM_TAB,
            UrlRoutingPolicy.classify(
                "https://exampleproj.supabase.co/auth/v1/authorize?provider=google&redirect_to=https%3A%2F%2Fmongolain-games.pages.dev%2F",
            ),
        )
    }

    @Test
    fun steamOpenIdAndSupabaseCallbackStayInWebView() {
        assertEquals(
            NavigationAction.LOAD_IN_WEBVIEW,
            UrlRoutingPolicy.classify("https://steamcommunity.com/openid/login?openid.mode=checkid_setup"),
        )
        assertEquals(
            NavigationAction.LOAD_IN_WEBVIEW,
            UrlRoutingPolicy.classify("https://login.steampowered.com/jwt/finalizelogin"),
        )
        assertEquals(
            NavigationAction.LOAD_IN_WEBVIEW,
            UrlRoutingPolicy.classify("https://exampleproj.supabase.co/functions/v1/steam-integration"),
        )
        assertEquals(
            NavigationAction.LOAD_IN_WEBVIEW,
            UrlRoutingPolicy.classify("https://exampleproj.supabase.co/auth/v1/callback"),
        )
    }

    @Test
    fun externalHttpsLinksOpenInExternalBrowser() {
        assertEquals(
            NavigationAction.OPEN_EXTERNAL_BROWSER,
            UrlRoutingPolicy.classify("https://store.steampowered.com/app/730/"),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL_BROWSER,
            UrlRoutingPolicy.classify("https://steamcommunity.com/app/730/"),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL_BROWSER,
            UrlRoutingPolicy.classify("https://genshin.hoyoverse.com/"),
        )
        assertEquals(
            NavigationAction.OPEN_EXTERNAL_BROWSER,
            UrlRoutingPolicy.classify("https://evilmongolain-games.pages.dev/"),
        )
    }

    @Test
    fun nonHttpsAndUnsafeUrlsAreBlocked() {
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify("http://mongolain-games.pages.dev/"))
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify("javascript:alert(1)"))
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify("file:///etc/passwd"))
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify("data:text/html,<h1>x</h1>"))
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify("content://com.example/secret"))
        assertEquals(
            NavigationAction.BLOCK,
            UrlRoutingPolicy.classify("https://mongolain-games.pages.dev@evil.example/"),
        )
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify("not a url"))
        assertEquals(NavigationAction.BLOCK, UrlRoutingPolicy.classify(null))
    }

    @Test
    fun safeAppLinkValidationRejectsOtherHostsAndSchemes() {
        assertTrue(UrlRoutingPolicy.isSafeAppLink("https://mongolain-games.pages.dev/#/profile"))
        assertFalse(UrlRoutingPolicy.isSafeAppLink("http://mongolain-games.pages.dev/#/profile"))
        assertFalse(UrlRoutingPolicy.isSafeAppLink("https://mongolain-games.pages.dev.evil.com/"))
        assertFalse(UrlRoutingPolicy.isSafeAppLink("https://other.example.com/"))
    }

    @Test
    fun normalizeSpaHistorySkipsSensitiveOAuthFragments() {
        assertNull(
            UrlRoutingPolicy.normalizeSpaHistoryUrl(
                "https://mongolain-games.pages.dev/#access_token=secret&refresh_token=abc",
            ),
        )
        assertEquals(
            "https://mongolain-games.pages.dev/#/games",
            UrlRoutingPolicy.normalizeSpaHistoryUrl("https://mongolain-games.pages.dev/#/games"),
        )
    }

    @Test
    fun homeUrlDetectionMatchesRootAndHomeHash() {
        assertTrue(UrlRoutingPolicy.isHomeUrl("https://mongolain-games.pages.dev/"))
        assertTrue(UrlRoutingPolicy.isHomeUrl("https://mongolain-games.pages.dev/#/home"))
        assertFalse(UrlRoutingPolicy.isHomeUrl("https://mongolain-games.pages.dev/#/games"))
    }
}
