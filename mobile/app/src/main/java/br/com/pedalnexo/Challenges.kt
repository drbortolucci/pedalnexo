package br.com.pedalnexo

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId

internal data class Challenge(val name: String, val unit: String, val done: Double, val goal: Int, val complete: Boolean)
/** Desafios pessoais do mês. Mesma regra de lib/desafios.ts: sem ranking, sem prêmio e sem pontuar velocidade. */
internal object Challenges {
    private val ZONE = ZoneId.of("America/Sao_Paulo")
    private fun day(ms: Long): LocalDate = Instant.ofEpochMilli(ms).atZone(ZONE).toLocalDate()
    fun month(now: Long): String = java.time.format.DateTimeFormatter.ofPattern("MMMM", PT_BR).format(day(now))
    fun of(rides: List<RideSummary>, now: Long): List<Challenge> {
        val month = YearMonth.from(day(now))
        val mine = rides.distinctBy { it.id }.filter { it.startedAt <= now && it.meters > 0 && YearMonth.from(day(it.startedAt)) == month }
        fun build(name: String, unit: String, done: Double, goals: List<Int>) = Challenge(name, unit, done, goals.firstOrNull { done < it } ?: goals.last(), done >= goals.last())
        return listOf(build("Distância", "km", Math.floor(mine.sumOf { it.meters } / 100) / 10, listOf(50, 100, 200, 400)),
            // Um dia conta a partir de 1 km, para um toque sem querer não virar pedal.
            build("Dias pedalando", "dias", mine.filter { it.meters >= 1000 }.map { day(it.startedAt) }.distinct().size.toDouble(), listOf(4, 8, 12, 20)))
    }
}
@Composable
internal fun ChallengeRings(rides: List<RideSummary>) {
    val now = System.currentTimeMillis()
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(20.dp)) {
        Challenges.of(rides, now).forEachIndexed { i, c ->
            val color = if (i == 0) Cor.faixa else Cor.mata
            Column(Modifier.weight(1f).semantics(mergeDescendants = true) { }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(contentAlignment = Alignment.Center) {
                    CircularProgressIndicator({ (c.done / c.goal).toFloat().coerceIn(0f, 1f) }, Modifier.size(132.dp), color = color, trackColor = Cor.pisoAlto, strokeWidth = 13.dp, strokeCap = StrokeCap.Round, gapSize = 0.dp)
                    Text(if (c.unit == "km") String.format(PT_BR, if (c.done < 100) "%.1f" else "%.0f", c.done) else c.done.toInt().toString(), color = Color.White, style = figure(32.dp))
                }
                Text("de ${c.goal} ${c.unit}${if (c.complete) ", mês completo" else ""}", style = MaterialTheme.typography.titleSmall)
            }
        }
    }
}
