package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.time.Instant
import org.junit.Assert.*
import org.junit.Test

class DirectoryAndChallengesTest {
    private fun at(s: String) = Instant.parse(s).toEpochMilli()
    private fun ride(id: String, start: String, m: Double) = RideSummary(id, at(start), 60, m)
    /** Mesmos números de tests/desafios.test.ts: site e app não podem divergir. */
    @Test fun sameRuleAsSite() {
        val now = at("2027-01-15T12:00:00Z")
        val r = Challenges.of(listOf(ride("a", "2027-01-01T02:59:59Z", 9000.0), ride("b", "2027-01-01T03:00:00Z", 30000.0), ride("b", "2027-01-01T03:00:00Z", 30000.0), ride("c", "2027-01-20T12:00:00Z", 9000.0), ride("d", "2027-01-02T12:00:00Z", 25000.0), ride("e", "2027-01-03T12:00:00Z", 900.0)), now)
        assertEquals(55.9, r[0].done, 0.001); assertEquals(100, r[0].goal); assertEquals(2.0, r[1].done, 0.0); assertEquals(4, r[1].goal)
        assertTrue(Challenges.of(listOf(ride("a", "2027-01-02T12:00:00Z", 450000.0)), now)[0].complete)
        assertEquals("janeiro", Challenges.month(now))
    }
    @Test fun readsPublishedAndSearchesWithoutAccents() {
        val list = Directory.parse("""[{"id":7,"nome":"Trilha São João","cidade":"Jacareí","uf":"SP","descricao":null,"site":"javascript:alert(1)","detalhes":{"km":12.5,"modalidade":"MTB"},"data_evento":"2027-02-01"}]""")
        assertEquals("01/02/2027 · 12,5 km · MTB", list[0].detail); assertNull(list[0].url)
        assertEquals(1, Directory.search(list, "sao, jacarei").size); assertTrue(Directory.search(list, "curitiba").isEmpty())
        assertTrue(Directory.parse("{").isEmpty())
    }
    @Test fun failureIsNotEmpty() {
        assertNull(Directory.fetch({ _, _, _, _, _ -> throw IOException() }, Kind.TRAIL)); assertNull(Directory.fetch({ _, _, _, _, _ -> Reply(500, "") }, Kind.TRAIL))
        assertTrue(Directory.fetch({ _, _, _, _, _ -> Reply(200, "[]") }, Kind.TRAIL)!!.isEmpty())
    }
    @Test fun referencesAreReadable() { val json = File("src/main/assets/referencias.json").readText(); assertTrue(Directory.references(json, Kind.TRAIL).isNotEmpty()); assertTrue(Directory.references(json, Kind.GROUP).isNotEmpty()) }
}
