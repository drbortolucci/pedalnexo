package br.com.pedalnexo

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

internal fun Course.track() = points.map { TrackPoint(it.lat, it.lon, it.second.toLong(), 0f) }
private fun date(ms: Long) = java.text.SimpleDateFormat("d 'de' MMM yyyy", PT_BR).format(java.util.Date(ms)).replace(".", "")
private fun times(n: Int) = if (n == 1) "1 tempo" else "$n tempos"

/** Só a forma do caminho, sem mapa: leve o bastante para uma lista. */
@Composable
internal fun CourseShape(course: Course, modifier: Modifier) {
    val line = remember(course.id) { RideMetrics.outline(RideStore.thin(course.track(), 200)).firstOrNull().orEmpty() }
    Canvas(modifier.clearAndSetSemantics { }) {
        if (line.size < 2) return@Canvas
        val side = minOf(size.width, size.height) * .84f
        fun at(p: Pair<Float, Float>) = Offset((size.width - side) / 2 + p.first * side, (size.height - side) / 2 + p.second * side)
        val path = Path(); line.forEachIndexed { i, p -> at(p).let { if (i == 0) path.moveTo(it.x, it.y) else path.lineTo(it.x, it.y) } }
        drawPath(path, Cor.faixa, style = Stroke(4.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        drawCircle(Cor.asfalto, 6.dp.toPx(), at(line.first())); drawCircle(Cor.tinta, 4.dp.toPx(), at(line.first()))
    }
}

@Composable
internal fun CourseShelf(courses: List<Course>, open: (String) -> Unit) = Column(Modifier.fillMaxWidth().padding(bottom = 8.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
    Text("Seus percursos", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
    if (courses.isEmpty()) Text("Toque na bandeira durante o pedal para marcar uma volta, ou abra um cartaz e escolha repetir. Da próxima vez, você disputa com o seu melhor tempo.", color = Cor.giz)
    else Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        courses.forEach { c ->
            Column(Modifier.width(176.dp).clip(MaterialTheme.shapes.large).background(Cor.piso).clickable { open(c.id) }.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                CourseShape(c, Modifier.fillMaxWidth().height(96.dp))
                Text(c.name, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(stopwatch(c.best), color = Cor.faixa, style = MaterialTheme.typography.headlineSmall.copy(fontFeatureSettings = TABULAR))
                Text("${oneDecimal(c.meters)} km, ${times(c.attempts.size)}", color = Cor.giz, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@Composable
internal fun CoursePage(course: Course, actions: RideActions, pedal: () -> Unit, leave: () -> Unit) {
    BackHandler(onBack = leave)
    var naming by rememberSaveable { mutableStateOf(false) }
    var removing by rememberSaveable { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val track = remember(course.points) { course.track() }
    Column(Modifier.fillMaxSize().background(Cor.asfalto).statusBarsPadding().pointerInput(Unit) {}) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(leave) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Voltar") }
            Text(course.name, Modifier.weight(1f).semantics { heading() }, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
            TextButton({ naming = true }, Modifier.heightIn(min = 48.dp)) { Text("Renomear") }
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
            RideMap(track, null, false, true, "Mapa do percurso", {}, actions.credits, Modifier.fillMaxWidth().height(300.dp).clip(MaterialTheme.shapes.large)) { Box(Modifier.matchParentSize().pointerInput(Unit) {}) }
            Row(Modifier.fillMaxWidth()) {
                Stat("Melhor tempo", stopwatch(course.best), "", Modifier.weight(1.3f))
                Stat("Distância", oneDecimal(course.meters), "km", Modifier.weight(1f))
            }
            if (failed) Text("Não foi possível salvar. Verifique o espaço do aparelho.", color = MaterialTheme.colorScheme.error)
            Text("Seus tempos", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
            val slowest = course.attempts.maxOf { it.seconds }
            course.attempts.sortedByDescending { it.at }.take(30).forEach { a ->
                val best = a.seconds == course.best
                Column(Modifier.semantics(mergeDescendants = true) { }, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row { Text(date(a.at), Modifier.weight(1f)); Text(if (best) "${stopwatch(a.seconds)}, recorde" else stopwatch(a.seconds), color = if (best) Cor.faixa else Cor.tinta, style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = TABULAR)) }
                    Box(Modifier.fillMaxWidth(a.seconds.toFloat() / slowest).height(8.dp).background(if (best) Cor.faixa else Cor.pisoAlto, MaterialTheme.shapes.extraSmall))
                }
            }
            Text("O tempo conta do início ao fim, com as paradas. Respeite a sinalização: nenhum recorde vale um susto.", color = Cor.giz, style = MaterialTheme.typography.bodyMedium)
            TextButton({ removing = true }, Modifier.heightIn(min = 48.dp)) { Text("Apagar percurso", color = Cor.alerta) }
        }
        Pill("Pedalar", Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp), action = pedal)
    }
    if (naming) NameDialog("Renomear percurso", course.name, { naming = false }) { failed = !actions.saveCourse(course.copy(name = it)) }
    if (removing) AlertDialog({ removing = false }, title = { Text("Apagar percurso?") }, text = { Text("Os tempos deste percurso somem. Os pedais e os cartazes continuam.") },
        confirmButton = { TextButton({ removing = false; leave(); actions.removeCourse(course.id) }) { Text("Apagar") } }, dismissButton = { TextButton({ removing = false }) { Text("Voltar") } })
}

@Composable
internal fun NameDialog(title: String, start: String, close: () -> Unit, save: (String) -> Unit) {
    var name by rememberSaveable { mutableStateOf(start) }
    AlertDialog(close, title = { Text(title) }, text = { OutlinedTextField(name, { name = it.take(40) }, label = { Text("Nome do percurso") }, singleLine = true) },
        confirmButton = { TextButton({ save(name.trim()); close() }, enabled = name.isNotBlank()) { Text("Salvar percurso") } }, dismissButton = { TextButton(close) { Text("Voltar") } })
}
