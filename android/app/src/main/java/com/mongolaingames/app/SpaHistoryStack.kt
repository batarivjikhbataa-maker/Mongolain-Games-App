package com.mongolaingames.app

/**
 * Bounded stack that tracks visited in-app SPA hash routes.
 * The Mongolain Games web app navigates via history.replaceState, so WebView.canGoBack()
 * remains false across internal pages; this stack restores expected Android Back behavior
 * without modifying website source code or exposing a JavaScript bridge.
 */
class SpaHistoryStack(private val maxEntries: Int = 50) {

    private val entries = ArrayDeque<String>()

    fun record(url: String) {
        if (url.isBlank()) return
        if (entries.lastOrNull() == url) return
        entries.addLast(url)
        while (entries.size > maxEntries) {
            entries.removeFirst()
        }
    }

    fun popPrevious(currentUrl: String?): String? {
        while (entries.isNotEmpty() && currentUrl != null && entries.last() == currentUrl) {
            entries.removeLast()
        }
        return entries.lastOrNull()
    }

    fun size(): Int = entries.size

    fun clear() {
        entries.clear()
    }

    fun toArrayList(): ArrayList<String> = ArrayList(entries)

    fun restore(saved: List<String>?) {
        entries.clear()
        if (saved == null) return
        saved.takeLast(maxEntries).forEach { record(it) }
    }
}
