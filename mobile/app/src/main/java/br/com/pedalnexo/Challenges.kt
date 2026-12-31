package br.com.pedalnexo

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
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
internal fun ChallengeCard(rides: List<RideSummary>) {
    val now = System.currentTimeMillis()
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer, contentColor = MaterialTheme.colorScheme.onPrimaryContainer)) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Desafios de ${Challenges.month(now)}", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Challenges.of(rides, now).forEach { c ->
                Column(Modifier.semantics(mergeDescendants = true) { }, verticalArrangement = Arrangement.spacedBy(5.dp)) {
                    Text(c.name, fontWeight = FontWeight.Bold)
                    LinearProgressIndicator({ (c.done / c.goal).toFloat().coerceIn(0f, 1f) }, Modifier.fillMaxWidth().height(10.dp), trackColor = MaterialTheme.colorScheme.surface, drawStopIndicator = {})
                    Text("${if (c.unit == "km") RideMetrics.kmh(c.done) else c.done.toInt().toString()} de ${c.goal} ${c.unit}${if (c.complete) ", desafio do mês completo" else ""}")
                }
            }
            Text("Só seus: ninguém mais vê.", style = MaterialTheme.typography.bodyMedium)
        }
    }
}
