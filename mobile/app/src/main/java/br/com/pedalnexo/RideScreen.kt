package br.com.pedalnexo

import androidx.activity.compose.BackHandler
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.maplibre.android.geometry.LatLng

private fun day(ms: Long) = java.text.SimpleDateFormat("d 'de' MMMM, HH:mm", PT_BR).format(java.util.Date(ms))

/** Aba Cartazes: a coleção de pedais. */
@Composable
internal fun Collection(rides: List<RideSummary>, courses: List<Course>, track: (String) -> List<TrackPoint>, openCourse: (String) -> Unit, open: (String) -> Unit) =
    LazyVerticalGrid(GridCells.Adaptive(150.dp), Modifier.fillMaxSize().statusBarsPadding(), contentPadding = PaddingValues(20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item(span = { GridItemSpan(maxLineSpan) }) {
            Column(Modifier.padding(bottom = 8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Seus cartazes", Modifier.semantics { heading() }, style = MaterialTheme.typography.displaySmall)
                Text(if (rides.isEmpty()) "Cada pedal vira um cartaz único, desenhado com o seu percurso, a subida e a hora do dia."
                    else "${rides.size} ${if (rides.size == 1) "pedal" else "pedais"}, ${oneDecimal(rides.sumOf { it.meters })} km e ${shortTime(rides.sumOf { it.seconds })} em movimento", color = Cor.giz)
            }
        }
        if (rides.isNotEmpty()) item(span = { GridItemSpan(maxLineSpan) }) { CourseShelf(courses, openCourse) }
        if (rides.isEmpty()) item(span = { GridItemSpan(maxLineSpan) }) { Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.TopCenter) { BlankPoster(1, Modifier.widthIn(max = 420.dp).fillMaxWidth().clip(MaterialTheme.shapes.extraLarge)) } }
        else items(rides, key = { it.id }) { ride -> PosterThumb(ride, posterNumber(ride, rides), track, sealOf(ride.id, courses), Modifier.clip(MaterialTheme.shapes.medium).clickable { open(ride.id) }) }
    }

/** O tempo que vai no selo do cartaz, só quando o pedal bateu um recorde. */
internal fun sealOf(rideId: String, courses: List<Course>): String? = medals(rideId, courses).firstOrNull { it.record }?.let { stopwatch(it.seconds) }

/** Um pedal: o cartaz, os números, o mapa e a altimetria. Com [celebrate], o cartaz se desenha diante da pessoa. */
@Composable
internal fun RidePage(ride: RideSummary, state: RideState, actions: RideActions, celebrate: Boolean, leave: () -> Unit) {
    BackHandler(onBack = leave)
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val scope = rememberCoroutineScope()
    val number = remember(ride.id, state.rides) { posterNumber(ride, state.rides) }
    var points by remember(ride.id) { mutableStateOf<List<TrackPoint>?>(null) }
    LaunchedEffect(ride.id) { points = withContext(Dispatchers.IO) { actions.track(ride.id) } }
    val won = remember(ride.id, state.courses) { medals(ride.id, state.courses) }
    val seal = sealOf(ride.id, state.courses)
    val data = remember(points, number, seal) { points?.let { PosterData.of(ride, number, it, seal) } }
    var naming by remember { mutableStateOf(false) }
    var sharing by remember { mutableStateOf(false) }
    var video by remember { mutableStateOf<Int?>(null) }
    var erasing by remember { mutableStateOf(false) }
    var short by remember { mutableStateOf(false) }
    val drawing = remember(ride.id) { Animatable(if (celebrate) 0f else 1f) }
    LaunchedEffect(ride.id, data != null) { if (data != null && drawing.value < 1f) { drawing.animateTo(1f, tween(2600, 250, FastOutSlowInEasing)); haptic.performHapticFeedback(HapticFeedbackType.LongPress) } }
    var failed by remember { mutableStateOf(false) }
    val conquests = remember(ride.id, state.rides) { Progress.conquests(ride, state.rides) }
    val heights = data?.heights.orEmpty()
    val gain = remember(points) { points?.let { RideMetrics.elevationGain(it) } }

    Column(Modifier.fillMaxSize().background(Cor.asfalto).statusBarsPadding().pointerInput(Unit) {}) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(leave) { if (celebrate) Icon(Icons.Filled.Close, "Fechar") else Icon(Icons.AutoMirrored.Filled.ArrowBack, "Voltar") }
            Text(if (celebrate) "Pedal salvo" else day(ride.startedAt), Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.TopCenter) {
                val shape = Modifier.widthIn(max = 420.dp).fillMaxWidth().clip(MaterialTheme.shapes.extraLarge)
                if (data == null) Box(shape.aspectRatio(Poster.W / Poster.H).background(Moment.at(Moment.hourOf(ride.startedAt)).panel)) else LivePoster(data, shape) { drawing.value }
            }
            won.filter { !it.record }.forEach { Row(Modifier.fillMaxWidth().background(Cor.pisoAlto, MaterialTheme.shapes.medium).padding(horizontal = 18.dp, vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) { Icon(painterResource(R.drawable.ic_bandeira), null, tint = Cor.faixa); Text(it.text, style = MaterialTheme.typography.titleMedium) } }
            (won.filter { it.record }.map { it.text } + conquests).forEach { Row(Modifier.fillMaxWidth().background(Cor.faixa, MaterialTheme.shapes.medium).padding(horizontal = 18.dp, vertical = 14.dp), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(painterResource(R.drawable.ic_medalha), null, tint = Cor.asfalto); Text(it, color = Cor.asfalto, style = MaterialTheme.typography.titleMedium)
            } }
            if (celebrate) Challenges.of(state.rides, System.currentTimeMillis()).first().let { c ->
                Column(Modifier.semantics(mergeDescendants = true) { }, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Desafio de ${Challenges.month(System.currentTimeMillis())}: ${RideMetrics.kmh(c.done)} de ${c.goal} km", style = MaterialTheme.typography.titleMedium)
                    LinearProgressIndicator({ (c.done / c.goal).toFloat().coerceIn(0f, 1f) }, Modifier.fillMaxWidth().height(10.dp), color = Cor.faixa, trackColor = Cor.pisoAlto, drawStopIndicator = {})
                }
            }
            if (failed) Text("Não foi possível concluir. Verifique o espaço do aparelho.", color = MaterialTheme.colorScheme.error)
            Row(Modifier.fillMaxWidth()) {
                Stat("Média", RideMetrics.kmh(ride.averageKmh), "km/h", Modifier.weight(1f))
                Stat("Máxima", if (ride.topMs > 0) RideMetrics.kmh(ride.topMs * 3.6) else "–", "km/h", Modifier.weight(1f))
                Stat("Subida", gain?.let { String.format(PT_BR, "%.0f", it) } ?: "–", "m", Modifier.weight(.8f))
            }
            if (heights.isNotEmpty()) Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                AltitudeProfile(heights)
                val altitudes = points.orEmpty().mapNotNull { it.altitude }
                Text("De ${altitudes.min().toInt()} a ${altitudes.max().toInt()} m de altitude, estimativa do GPS.", style = MaterialTheme.typography.bodyMedium, color = Cor.giz)
            }
            points?.let { track ->
                if (track.size < 2) Text("Este pedal não tem percurso: o GPS não registrou movimento.", color = Cor.giz)
                else RideMap(track, track.last().let { LatLng(it.lat, it.lon) }, false, true, "Mapa do percurso", {}, actions.credits, Modifier.fillMaxWidth().height(320.dp).clip(MaterialTheme.shapes.large)) { online ->
                    // O mapa é um retrato do pedal: arrastar aqui rola a página em vez de tirar o percurso do quadro.
                    Box(Modifier.matchParentSize().pointerInput(Unit) {})
                    if (!online) Text("Sem internet: o mapa pode faltar.", Modifier.align(Alignment.TopStart).padding(12.dp).background(Cor.asfalto, MaterialTheme.shapes.small).padding(horizontal = 12.dp, vertical = 8.dp), style = MaterialTheme.typography.labelMedium)
                }
            }
            if (won.isEmpty() && points.orEmpty().size > 1) Row(Modifier.fillMaxWidth().clip(MaterialTheme.shapes.large).background(Cor.piso).clickable { naming = true }.padding(18.dp), horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(painterResource(R.drawable.ic_bandeira), null, Modifier.size(28.dp), tint = Cor.faixa)
                Column(Modifier.weight(1f)) { Text("Repetir este percurso", style = MaterialTheme.typography.titleMedium); Text("Da próxima vez, você disputa com este tempo.", color = Cor.giz, style = MaterialTheme.typography.bodyMedium) }
            }
            if (short) Text("Este pedal é curto demais para virar percurso. São pelo menos 300 m.", color = Cor.alerta)
            if (state.bikes.isNotEmpty()) Row(verticalAlignment = Alignment.CenterVertically) { Text("Quilometragem para", Modifier.weight(1f), color = Cor.giz); BikeChoice(state.bikes, ride.bikeId) { actions.linkBike(ride.id, it) } }
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                TextButton({ scope.launch { failed = !Export.share(context, "pedalnexo-$number.gpx", "application/gpx+xml", "Exportar GPX") { it.writeText(Export.gpx("${Moment.at(Moment.hourOf(ride.startedAt)).title}, ${day(ride.startedAt)}", ride.startedAt, points.orEmpty())) } } }, enabled = points.orEmpty().size > 1) { Text("Exportar GPX") }
                TextButton({ erasing = true }) { Text("Apagar pedal", color = Cor.alerta) }
            }
            Spacer(Modifier.height(4.dp))
        }
        if (erasing) AlertDialog({ erasing = false }, title = { Text("Apagar este pedal?") }, text = { Text("O cartaz e o percurso somem daqui e da sua conta, e os quilômetros saem da bike. Não dá para desfazer.") },
            confirmButton = { TextButton({ erasing = false; if (actions.eraseRide(ride.id)) leave() else failed = true }) { Text("Apagar", color = Cor.alerta) } }, dismissButton = { TextButton({ erasing = false }) { Text("Manter") } })
        if (naming) NameDialog("Repetir este percurso", "Percurso ${state.courses.size + 1}", { naming = false }) { name -> short = Course.ofRide(name, ride, points.orEmpty())?.let(actions.saveCourse) != true }
        // Sempre à mão, sem rolar.
        if (sharing && data != null) Column(Modifier.fillMaxWidth().background(Cor.piso).navigationBarsPadding().padding(horizontal = 20.dp, vertical = 14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            val working = video
            if (working != null) { Text("Criando o vídeo, $working%", style = MaterialTheme.typography.titleMedium); LinearProgressIndicator({ working / 100f }, Modifier.fillMaxWidth().height(10.dp), color = Cor.faixa, trackColor = Cor.pisoAlto, drawStopIndicator = {}) }
            else Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Format("Cartaz", "Feed e conversas", .75f, Modifier.weight(1f)) { scope.launch { failed = !Poster.share(context, data, false) } }
                Format("Story", "Tela cheia", .5625f, Modifier.weight(1f)) { scope.launch { failed = !Poster.share(context, data, true) } }
                Format("Vídeo", "Reels e TikTok", .5625f, Modifier.weight(1f), true) { video = 0; scope.launch { failed = !Poster.shareVideo(context, data) { video = it }; video = null } }
            }
            Text("O desenho não mostra ruas nem endereço. Você confirma antes de publicar.", color = Cor.giz, style = MaterialTheme.typography.bodySmall)
        } else
        Button({ sharing = true }, Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp).heightIn(min = 60.dp), enabled = data != null) {
            Icon(painterResource(R.drawable.ic_compartilhar), null); Spacer(Modifier.width(10.dp)); Text("Compartilhar", style = MaterialTheme.typography.titleMedium)
        }
    }
}

/** Um formato de compartilhamento, com a proporção desenhada para reconhecer de relance. */
@Composable
private fun Format(title: String, detail: String, ratio: Float, modifier: Modifier, play: Boolean = false, action: () -> Unit) =
    Column(modifier.clip(MaterialTheme.shapes.medium).background(Cor.pisoAlto).clickable(onClick = action).padding(vertical = 14.dp, horizontal = 6.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Box(Modifier.height(56.dp).aspectRatio(ratio).background(Cor.faixa, MaterialTheme.shapes.extraSmall), contentAlignment = Alignment.Center) { if (play) Icon(painterResource(R.drawable.ic_tocar), null, Modifier.size(20.dp), tint = Cor.asfalto) }
        Text(title, style = MaterialTheme.typography.titleSmall); Text(detail, color = Cor.giz, style = MaterialTheme.typography.labelSmall, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    }
@Composable
private fun AltitudeProfile(heights: List<Float>) = Canvas(Modifier.fillMaxWidth().height(90.dp).semantics { contentDescription = "Perfil de altitude do pedal" }) {
    drawPath(Path().apply { moveTo(0f, size.height); heights.forEachIndexed { i, v -> lineTo(size.width * i / (heights.size - 1), size.height * (.9f - .85f * v)) }; lineTo(size.width, size.height); close() }, Color(0xFF2F7D4F))
}
@Composable
internal fun Stat(label: String, value: String, unit: String, modifier: Modifier = Modifier) = Column(modifier.semantics(mergeDescendants = true) { }) {
    Row { Text(value, Modifier.alignByBaseline(), style = MaterialTheme.typography.headlineMedium.copy(fontFeatureSettings = TABULAR), color = Color.White, maxLines = 1); Text(" $unit", Modifier.alignByBaseline(), style = MaterialTheme.typography.labelMedium, color = Cor.giz, maxLines = 1) }
    Text(label, style = MaterialTheme.typography.bodyMedium, color = Cor.giz)
}
