package br.com.pedalnexo

import java.time.OffsetDateTime
import org.junit.Assert.*
import org.junit.Test

class ProgressTest {
    private fun at(s: String) = OffsetDateTime.parse("$s:00-03:00").toInstant().toEpochMilli()
    private fun ride(id: String, day: String, km: Double, seconds: Long = 3600) = RideSummary(id, at("${day}T08:00"), seconds, km * 1000)
    private val now = at("2026-12-31T20:00") // quinta-feira

    @Test fun weekStartsOnMondayAndSumsTheDay() {
        val w = Progress.week(listOf(ride("a", "2026-12-28", 10.0), ride("b", "2026-12-28", 5.0), ride("c", "2026-12-27", 40.0)), now)
        assertEquals(listOf(15000.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0), w.days); assertEquals(3, w.today); assertEquals(2, w.weeksInARow)
    }
    @Test fun emptyCurrentWeekKeepsTheStreak() {
        assertEquals(2, Progress.week(listOf(ride("a", "2026-12-26", 10.0), ride("b", "2026-12-15", 10.0)), now).weeksInARow)
        assertEquals(0, Progress.week(listOf(ride("a", "2026-12-16", 10.0)), now).weeksInARow)
        assertEquals(0, Progress.week(listOf(ride("a", "2026-12-28", .3)), now).weeksInARow)
    }
    @Test fun conquestsCompareOnlyWithThePast() {
        val a = ride("a", "2026-12-01", 10.0); val b = ride("b", "2026-12-02", 20.0, 9000); val c = ride("c", "2026-12-03", 30.0)
        val all = listOf(c, b, a)
        assertEquals(listOf("Primeiro pedal da coleção"), Progress.conquests(a, all))
        assertEquals(listOf("Seu pedal mais longo até aqui", "Seu maior tempo pedalando"), Progress.conquests(b, all))
        assertEquals(listOf("Seu pedal mais longo até aqui", "Sua melhor média em 5 km ou mais"), Progress.conquests(c, all))
    }
    @Test fun accidentalTapIsNotAConquest() { val a = ride("a", "2026-12-01", .2); assertTrue(Progress.conquests(a, listOf(a)).isEmpty()) }
    @Test fun secondWeekIsAConquestOnlyOnTheFirstRide() {
        val a = ride("a", "2026-12-21", 30.0, 9000); val b = ride("b", "2026-12-28", 10.0); val c = ride("c", "2026-12-29", 10.0)
        assertEquals(listOf("2 semanas seguidas pedalando"), Progress.conquests(b, listOf(a, b, c)))
        assertTrue(Progress.conquests(c, listOf(a, b, c)).isEmpty())
    }
    @Test fun posterFacts() {
        val a = ride("a", "2026-12-01", 10.0); val b = ride("b", "2026-12-02", 20.0)
        assertEquals(2, posterNumber(b, listOf(b, a))); assertEquals("1h 05min", shortTime(3900)); assertEquals("59s", shortTime(59)); assertEquals("0,6", oneDecimal(655.0)); assertEquals("1.234,5", oneDecimal(1234560.0))
        assertEquals(Moment.NIGHT, Moment.at(23.9)); assertEquals(Moment.SMALL_HOURS, Moment.at(0.0)); assertEquals(Moment.SUNSET, Moment.at(18.0))
        assertTrue(PosterData.skyline(listOf(1.0)).isEmpty())
        val s = PosterData.skyline(List(100) { it.toDouble() }); assertEquals(60, s.size); assertEquals(0f, s.first(), .001f); assertEquals(1f, s.last(), .001f)
    }
}
