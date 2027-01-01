package br.com.pedalnexo

import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.TemporalAdjusters

/** A semana e as conquistas. Só fatos das pedaladas gravadas, sem nota nem comparação com outras pessoas. */
internal object Progress {
    private val ZONE = ZoneId.of("America/Sao_Paulo")
    /** Um pedal conta a partir de 1 km, para um toque sem querer não virar conquista. */
    private const val REAL = 1000.0
    private fun day(ms: Long): LocalDate = Instant.ofEpochMilli(ms).atZone(ZONE).toLocalDate()
    private fun monday(d: LocalDate) = d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))

    data class Week(val days: List<Double>, val today: Int, val weeksInARow: Int) { val meters get() = days.sum() }
    fun week(rides: List<RideSummary>, now: Long): Week {
        val start = monday(day(now))
        val own = rides.filter { it.startedAt <= now }
        val days = List(7) { i -> own.filter { day(it.startedAt) == start.plusDays(i.toLong()) }.sumOf { it.meters } }
        val weeks = own.filter { it.meters >= REAL }.map { monday(day(it.startedAt)) }.toSet()
        // A semana em curso ainda pode ser cumprida, então ela vazia não zera a sequência.
        var at = if (start in weeks) start else start.minusWeeks(1)
        var count = 0
        while (at in weeks) { count++; at = at.minusWeeks(1) }
        return Week(days, day(now).dayOfWeek.value - 1, count)
    }
    data class Period(val label: String, val name: String, val meters: Double, val seconds: Long, val rides: Int)
    /** As últimas 12 semanas ou meses, do mais antigo ao atual, inclusive os vazios: parar também faz parte da história. */
    fun periods(rides: List<RideSummary>, now: Long, months: Boolean, count: Int = 12): List<Period> {
        val own = rides.filter { it.startedAt <= now }
        val today = day(now)
        fun start(d: LocalDate) = if (months) d.withDayOfMonth(1) else monday(d)
        val groups = own.groupBy { start(day(it.startedAt)) }
        return List(count) { i ->
            val back = (count - 1 - i).toLong()
            val from = if (months) start(today).minusMonths(back) else start(today).minusWeeks(back)
            val mine = groups[from].orEmpty()
            fun text(pattern: String, d: LocalDate) = java.time.format.DateTimeFormatter.ofPattern(pattern, PT_BR).format(d).replace(".", "")
            val name = if (months) text("MMMM 'de' yyyy", from).replaceFirstChar { it.uppercase() } else if (back == 0L) "Esta semana" else "${text("d MMM", from)} a ${text("d MMM", from.plusDays(6))}"
            Period(if (months) text("MMM", from) else text("d/M", from), name, mine.sumOf { it.meters }, mine.sumOf { it.seconds }, mine.size)
        }
    }
    /** Compara só com o que veio antes, para a conquista continuar verdadeira ao rever um pedal antigo. */
    fun conquests(ride: RideSummary, rides: List<RideSummary>): List<String> {
        if (ride.meters < REAL) return emptyList()
        val before = rides.filter { it.id != ride.id && it.startedAt < ride.startedAt && it.meters >= REAL }
        if (before.isEmpty()) return listOf("Primeiro pedal da coleção")
        return buildList {
            if (before.all { it.meters < ride.meters }) add("Seu pedal mais longo até aqui")
            if (before.all { it.seconds < ride.seconds }) add("Seu maior tempo pedalando")
            val long = before.filter { it.meters >= 5000 }
            if (ride.meters >= 5000 && long.isNotEmpty() && long.all { it.averageKmh < ride.averageKmh }) add("Sua melhor média em 5 km ou mais")
            week(before + ride, ride.startedAt).weeksInARow.let { if (it >= 2 && before.none { b -> monday(day(b.startedAt)) == monday(day(ride.startedAt)) }) add("$it semanas seguidas pedalando") }
        }
    }
}
