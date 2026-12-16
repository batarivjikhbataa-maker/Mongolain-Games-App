package com.mongolaingames.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SpaHistoryStackTest {

    @Test
    fun recordsAndPopsPreviousRoutes() {
        val stack = SpaHistoryStack()
        stack.record("https://mongolain-games.pages.dev/")
        stack.record("https://mongolain-games.pages.dev/#/games")
        stack.record("https://mongolain-games.pages.dev/#/games") // duplicate ignored
        stack.record("https://mongolain-games.pages.dev/#/game-details")

        assertEquals(3, stack.size())
        assertEquals(
            "https://mongolain-games.pages.dev/#/games",
            stack.popPrevious("https://mongolain-games.pages.dev/#/game-details"),
        )
        assertEquals(
            "https://mongolain-games.pages.dev/",
            stack.popPrevious("https://mongolain-games.pages.dev/#/games"),
        )
        assertNull(stack.popPrevious("https://mongolain-games.pages.dev/"))
    }

    @Test
    fun enforcesMaxEntriesLimit() {
        val stack = SpaHistoryStack(maxEntries = 3)
        stack.record("https://mongolain-games.pages.dev/#/1")
        stack.record("https://mongolain-games.pages.dev/#/2")
        stack.record("https://mongolain-games.pages.dev/#/3")
        stack.record("https://mongolain-games.pages.dev/#/4")

        assertEquals(3, stack.size())
        assertEquals(
            listOf(
                "https://mongolain-games.pages.dev/#/2",
                "https://mongolain-games.pages.dev/#/3",
                "https://mongolain-games.pages.dev/#/4",
            ),
            stack.toArrayList(),
        )
    }
}
