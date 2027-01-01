package br.com.pedalnexo

import java.time.LocalDate
import java.time.OffsetDateTime
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class DareTest {
    @get:Rule val folder = TemporaryFolder()
    private val id = "10000000-0000-4000-8000-000000000001"
    private fun at(s: String) = OffsetDateTime.parse("$s:00-03:00").toInstant().toEpochMilli()
    private fun ride(id: String, at: String, km: Double, seconds: Long = 3600) = RideSummary(id, at(at), seconds, km * 1000)
    private fun dare(aim: Aim = Aim.DISTANCE, target: Int = 100) = Dare.of(id, "Férias & trilha", "Ana", aim, target, LocalDate.parse("2027-01-04"), LocalDate.parse("2027-01-31"))!!
    private val rides = listOf(ride("a", "2027-01-03T23:50", 50.0), ride("b", "2027-01-04T00:10", 10.04), ride("c", "2027-01-31T23:50", 20.0, 5400), ride("d", "2027-02-01T00:10", 70.0), ride("e", "2027-01-31T08:00", .5))

    @Test fun onlyRidesInsideTheDatesCount() {
        val now = at("2027-02-10T10:00")
        assertEquals(30.5, dare().done(rides, now), .001); assertEquals(2.0, dare(Aim.DAYS, 8).done(rides, now), 0.0); assertEquals(3.5, dare(Aim.HOURS, 10).done(rides, now), .001)
    }
    @Test fun inviteSurvivesTheMessage() {
        val d = dare()
        val (back, score) = Dare.parse("Topa?\n\n${d.link()}\n\nCopie esta mensagem")!!
        assertEquals(d, back); assertNull(score)
        assertEquals(d, Dare.parse(d.link().replace("https://pedalnexo.com.br/", "pedalnexo://"))!!.first)
        val s = Score("Zé da Bike", 42.3, 1_800_000_000_000); assertEquals(s, Dare.parse(d.link(s))!!.second)
    }
    @Test fun hostileInvitesAreRefused() {
        val ok = dare().link()
        for (bad in listOf("", "https://exemplo.com/desafio#v=1", ok.replace("m=100", "m=999999"), ok.replace("m=100", "m=-1"), ok.replace(id, "../../x"), ok.replace("v=1", "v=2"), ok.replace("2027-01-31", "2099-01-31"), ok.replace("2027-01-31", "ontem"), ok.replace("t=km", "t=velocidade"), ok.replace("n=F", "x=F"), ok.replace("Ana", "%ZZ")))
            assertNull(bad, Dare.parse(bad))
        assertEquals("a b", Dare.clean("  a\u202E\n\tb ")); assertEquals(40, Dare.clean("x".repeat(900)).length)
        assertNull(Dare.parse("$ok&p=Bia&s=NaN&e=1")!!.second); assertNull(Dare.of(id, "x", "", Aim.DAYS, 8, LocalDate.parse("2027-01-04"), LocalDate.parse("2027-01-06")))
    }
    @Test fun newestScoreOfEachFriendWins() {
        val d = dare().with(Score("Bia", 10.0, 5)).with(Score("bia", 30.0, 9)).with(Score("Bia", 20.0, 7)).with(Score("Caio", 1.0, 1))
        assertEquals(listOf("bia" to 30.0, "Caio" to 1.0), d.scores.map { it.name to it.done })
    }
    @Test fun statusSpeaksPlainly() {
        val d = dare()
        assertEquals("Começa em 1 dia", d.status(0.0, at("2027-01-03T10:00"))); assertEquals("Faltam 57,7 km em 28 dias", d.status(42.3, at("2027-01-04T10:00")))
        assertEquals("Último dia. Faltam 1 km", d.status(99.0, at("2027-01-31T10:00"))); assertEquals("Terminou. Faltaram 50 km", d.status(50.0, at("2027-02-01T10:00"))); assertEquals("Desafio cumprido", d.status(100.0, at("2027-01-20T10:00")))
    }
    @Test fun survivesTheDiskAndTheAccount() {
        val open = Space(folder.root, null); val own = Space(folder.root, id); val d = dare().copy(me = "Diego").with(Score("Bia", 10.0, 5))
        assertTrue(open.dares.save(d)); own.adopt(open); assertEquals(listOf(d), own.dares.load()); assertTrue(open.dares.load().isEmpty()); assertTrue(own.dares.remove(d.id)); assertTrue(own.dares.load().isEmpty())
    }
}
