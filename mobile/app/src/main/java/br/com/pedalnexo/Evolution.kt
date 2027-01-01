package br.com.pedalnexo

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em

/** A evolução da pessoa, comparada só com ela mesma, e a meta que ela escolhe. */
@Composable
internal fun EvolutionPage(rides: List<RideSummary>, goal: Int, setGoal: (Int) -> Unit, leave: () -> Unit) {
    BackHandler(onBack = leave)
    var months by rememberSaveable { mutableStateOf(false) }
    val now = remember { System.currentTimeMillis() }
    val periods = remember(rides, months) { Progress.periods(rides, now, months) }
    var chosen by rememberSaveable(months) { mutableIntStateOf(periods.size - 1) }
    val at = periods[chosen]
    Column(Modifier.fillMaxSize().background(Cor.asfalto).statusBarsPadding().pointerInput(Unit) {}) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(leave) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Voltar") }
            Text("Evolução", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).navigationBarsPadding().padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(!months, { months = false }, { Text("Semanas") }, Modifier.heightIn(min = 48.dp)); FilterChip(months, { months = true }, { Text("Meses") }, Modifier.heightIn(min = 48.dp))
            }
            Column(Modifier.semantics(mergeDescendants = true) { }) {
                Text(at.name, color = Cor.giz, style = MaterialTheme.typography.labelLarge)
                Row { Text(oneDecimal(at.meters), Modifier.alignByBaseline(), style = MaterialTheme.typography.displayLarge.copy(fontFeatureSettings = TABULAR)); Text(" km", Modifier.alignByBaseline(), color = Cor.giz, style = MaterialTheme.typography.titleMedium) }
                Text("${at.rides} ${if (at.rides == 1) "pedal" else "pedais"} em ${shortTime(at.seconds)}", color = Cor.giz)
            }
            val top = maxOf(periods.maxOf { it.meters }, if (months) 1.0 else goal * 1000.0, 1.0)
            Box(Modifier.fillMaxWidth().height(200.dp)) {
                Row(Modifier.fillMaxSize(), horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.Bottom) {
                    periods.forEachIndexed { i, p ->
                        Column(Modifier.weight(1f).fillMaxHeight().clickable { chosen = i }.semantics { selected = i == chosen; contentDescription = "${p.name}, ${oneDecimal(p.meters)} km" }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Bottom) {
                            Box(Modifier.fillMaxWidth(.78f).height(if (p.meters > 0) (4 + 164 * p.meters / top).dp else 3.dp).background(if (i == chosen) Cor.faixa else if (p.meters > 0) Cor.mata else Cor.pisoAlto, RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp)))
                            // Uma data a cada três: as doze não cabem em letra legível. Tocar na barra mostra a semana dela.
                            Text(if ((periods.size - 1 - i) % 3 == 0) p.label else "", Modifier.padding(top = 8.dp).wrapContentWidth(unbounded = true), color = if (i == chosen) Cor.faixa else Cor.giz, maxLines = 1, softWrap = false, style = figure(13.dp).copy(fontWeight = FontWeight.Bold, letterSpacing = 0.em))
                        }
                    }
                }
                // A linha da meta só existe nas semanas, porque a meta é semanal.
                if (!months && goal > 0) Box(Modifier.align(Alignment.BottomCenter).padding(bottom = (23 + 164 * goal * 1000.0 / top).dp).fillMaxWidth().height(2.dp).background(Cor.tinta.copy(alpha = .6f)))
            }
            Text("Meta da semana", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
            Text(if (goal == 0) "Sem meta. Arraste para escolher." else "$goal km por semana", color = if (goal == 0) Cor.giz else Cor.faixa, style = MaterialTheme.typography.titleLarge)
            Slider(goal.toFloat(), { setGoal((it / 10).let(Math::round) * 10) }, Modifier.semantics { contentDescription = "Meta da semana em quilômetros" }, valueRange = 0f..300f)
            Text("Aumente aos poucos e respeite o descanso.", color = Cor.giz, style = MaterialTheme.typography.bodyMedium)
            Spacer(Modifier.height(16.dp))
        }
    }
}
