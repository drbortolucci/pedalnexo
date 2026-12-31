package br.com.pedalnexo

import java.io.File
import org.junit.Assert.*
import org.junit.Test

class MagazineTest {
    private val json = File("src/main/assets/revista/revista.json").readText()
    @Test fun everyArticleOpensWithTextAndPicture() {
        val list = Magazine.parse(json, "9999-12-31")
        assertTrue(list.size >= 6); assertEquals(list.size, list.map { it.slug }.distinct().size)
        assertNotEquals("Compra", list.first().theme)
        list.forEach { a ->
            assertTrue(File("src/main/assets/revista/${a.scene}.webp").exists())
            val blocks = Magazine.blocks(a.text)
            assertTrue(a.slug, blocks.size > 3)
            blocks.forEach { assertFalse("marca visível em ${a.slug}: ${it.text}", it.text.contains("## ") || Magazine.bold(it.text).text.contains("**")) }
        }
    }
    @Test fun futureArticlesStayHiddenAndDamageIsSafe() {
        assertTrue(Magazine.parse(json, "2020-01-01").isEmpty()); assertTrue(Magazine.parse("{", "2027-01-01").isEmpty())
    }
    @Test fun readsMarks() {
        val b = Magazine.blocks("Oi **você**\n\n## Título\n\n- a\n- b\n\n1. um\n2. dois")
        assertEquals(listOf("Oi **você**", "Título", "a", "b", "um", "dois"), b.map { it.text })
        assertEquals("2.", (b.last() as Block.Item).mark); assertEquals("Oi você", Magazine.bold(b[0].text).text)
    }
}
