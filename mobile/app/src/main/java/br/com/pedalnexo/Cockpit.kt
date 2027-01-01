package br.com.pedalnexo

import android.os.SystemClock
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import kotlin.math.roundToInt
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.maplibre.android.geometry.LatLng

internal data class RideState(val active: Boolean, val paused: Boolean, val meters: Double, val status: String,
    val precise: Boolean, val permissionDenied: Boolean, val rides: List<RideSummary>, val bikes: List<Bike>, val bikeId: String?,
    val courses: List<Course>, val lapFrom: Long?, val rideId: String?, val voice: Boolean, val goal: Int, val seconds: () -> Long)
internal class RideActions(val start: () -> Unit, val pause: () -> Unit, val resume: () -> Unit, val finish: () -> Unit,
    val appSettings: () -> Unit, val gpsSettings: () -> Unit, val credits: () -> Unit, val track: (String) -> List<TrackPoint>,
    val chooseBike: (String?) -> Unit, val linkBike: (String, String?) -> Unit,
    val openLap: (Long?) -> Unit, val closeLap: (List<TrackPoint>) -> Course?, val saveCourse: (Course) -> Boolean, val removeCourse: (String) -> Unit, val eraseRide: (String) -> Boolean, val setVoice: (Boolean) -> Unit, val setGoal: (Int) -> Unit)

/**
 * O pedal em tela cheia. Tudo cabe sem rolar: o mapa ocupa o que sobra, e os números têm tamanho
 * tirado da tela, não da preferência de letra, para nunca empurrar os botões para fora.
 */
@Composable
internal fun Cockpit(state: RideState, actions: RideActions, autoStart: Boolean, close: () -> Unit) {
    val haptic = LocalHapticFeedback.current
    val view = LocalView.current
    val gps = rememberGpsPreview(state.precise && !state.active)
    val fix = if (state.active) RideLive.fix else gps.fix
    var follow by rememberSaveable { mutableStateOf(true) }
    var numbers by rememberSaveable { mutableStateOf(false) }
    var confirm by rememberSaveable { mutableStateOf(false) }
    var count by rememberSaveable { mutableIntStateOf(0) }
    var auto by rememberSaveable { mutableStateOf(autoStart) }
    var now by remember { mutableLongStateOf(SystemClock.elapsedRealtime()) }
    LaunchedEffect(state.active, state.paused) { while (true) { now = SystemClock.elapsedRealtime(); delay(1000) } }
    DisposableEffect(state.active, state.paused, count) { view.keepScreenOn = count > 0 || (state.active && !state.paused); onDispose { view.keepScreenOn = false } }
    LaunchedEffect(Unit) { if (auto && !state.active && state.precise && gps.enabled) count = 3; auto = false }
    LaunchedEffect(count) {
        if (count > 0) { haptic.performHapticFeedback(HapticFeedbackType.LongPress); delay(900); if (count > 1) count-- else { count = 0; follow = true; actions.start() } }
    }
    BackHandler { if (count > 0) count = 0 else close() }

    val seconds = remember(now, state.active, state.paused) { if (state.active) state.seconds() else 0L }
    val points = if (state.active) RideLive.points else emptyList()
    val gain = remember(points) { RideMetrics.elevationGain(points) }
    val skyline = remember(points.size / 5) { PosterData.skyline(points.mapNotNull { it.altitude }) }
    val fresh = fix != null && now - fix.at < 6_000
    val moment = remember { Moment.now() }
    val (light, message) = when {
        !state.precise -> Cor.alerta to if (state.permissionDenied) "Libere a localização precisa nas configurações para gravar o percurso." else "O percurso é desenhado com a localização precisa. Ela só é usada durante o pedal."
        !gps.enabled -> Cor.alerta to "O GPS está desligado."
        state.paused -> Cor.faixa to "Pausado"
        state.active && state.status != "Registrando pedal" -> Cor.alerta to state.status
        !fresh -> Cor.faixa to "Procurando satélites. A céu aberto é mais rápido."
        fix!!.accuracy > 25f -> Cor.faixa to "Sinal fraco, margem de ${fix.accuracy.toInt()} m"
        state.active -> Cor.mata to "Gravando"
        else -> Cor.mata to "GPS pronto"
    }

    // A disputa com o próprio melhor tempo, refeita do começo se o app foi reaberto no meio.
    val hunt = remember(state.courses.map { it.id }, state.rideId) { Hunt(state.courses, state.rideId) }
    val rival = remember(hunt, points.size) { hunt.feed(points).leader?.let { Rival(it.course, it.delta.roundToInt(), it.elapsed) } }
    val marked = remember(points.size, state.lapFrom) { state.lapFrom?.let { from -> points.filter { it.second >= from } } }
    var news by remember { mutableStateOf<Pair<String, String>?>(null) }
    var toldLaps by rememberSaveable(state.rideId) { mutableIntStateOf(hunt.laps.size) }
    LaunchedEffect(hunt.laps.size) {
        val lap = hunt.laps.lastOrNull()
        if (lap != null && hunt.laps.size > toldLaps) {
            news = (if (lap.record) "Recorde! ${stopwatch(lap.seconds)}" else stopwatch(lap.seconds)) to when {
                lap.record -> "${gap(lap.previous - lap.seconds)} mais rápido em ${lap.course.name}"
                lap.seconds == lap.previous -> "Igualou o recorde em ${lap.course.name}"
                else -> "${gap(lap.seconds - lap.previous)} do recorde em ${lap.course.name}"
            }
            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
        }
        toldLaps = maxOf(toldLaps, hunt.laps.size)
    }
    // A volta se fecha sozinha quando a pessoa passa de novo por onde marcou.
    val finishLap: (List<TrackPoint>) -> Unit = { lap ->
        val c = actions.closeLap(lap)
        news = if (c != null) "${c.name} marcada" to "${RideMetrics.km(c.meters)} km em ${stopwatch(c.best)}. Agora é bater esse tempo." else "Volta curta demais" to "Marque pelo menos 300 m."
        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
    }
    LaunchedEffect(points.size, state.lapFrom) { marked?.let { lap -> Course.closure(lap, false)?.let { finishLap(lap.subList(0, it + 1)) } } }
    LaunchedEffect(news) { if (news != null) { delay(7000); news = null } }
    var music by rememberSaveable { mutableStateOf(false) }

    // Cada quilômetro cheio aparece grande por alguns segundos.
    val km = (state.meters / 1000).toInt()
    var seen by rememberSaveable { mutableIntStateOf(km) }
    var milestone by remember { mutableIntStateOf(0) }
    LaunchedEffect(km, state.active) {
        if (state.active && km > seen) { milestone = km; haptic.performHapticFeedback(HapticFeedbackType.LongPress); seen = km; delay(3500); milestone = 0 } else seen = km
    }

    BoxWithConstraints(Modifier.fillMaxSize().background(moment.panel).pointerInput(Unit) {}) {
        val w = maxWidth
        val h = maxHeight
        val short = h < 690.dp
        Column(Modifier.fillMaxSize()) {
            Row(Modifier.fillMaxWidth().statusBarsPadding().padding(start = 4.dp, end = 16.dp, top = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                IconButton({ if (count > 0) count = 0 else close() }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, if (state.active) "Voltar, o pedal continua gravando" else "Voltar", tint = Color.White) }
                Box(Modifier.size(10.dp).background(light, CircleShape))
                Text(message, Modifier.weight(1f).padding(start = 10.dp).semantics { liveRegion = LiveRegionMode.Polite }, color = Color.White, style = MaterialTheme.typography.labelLarge, maxLines = 3, overflow = TextOverflow.Ellipsis)
                if (!state.active || state.paused) BikeChoice(state.bikes, state.bikeId, actions.chooseBike)
            }
            if (state.active) {
                val size = minOf(w * .5f, h * .22f)
                val speed = if (!state.paused && fresh) (fix!!.speed * 3.6).roundToInt().toString() else "0"
                Row(Modifier.fillMaxWidth().padding(start = 24.dp, end = 24.dp, top = if (short) 6.dp else 14.dp).height(size * .8f).wrapContentHeight(unbounded = true).clearAndSetSemantics { contentDescription = "Velocidade $speed quilômetros por hora" }, horizontalArrangement = Arrangement.Center) {
                    Text(speed, Modifier.alignByBaseline(), color = if (state.paused) Color.White.copy(alpha = .45f) else Color.White, style = figure(size), maxLines = 1)
                    Text(" km/h", Modifier.alignByBaseline(), color = Cor.faixa, style = figure(size * .15f))
                }
            } else Text("Bora pedalar?", Modifier.padding(horizontal = 24.dp, vertical = 10.dp).semantics { heading() }, color = Color.White, style = MaterialTheme.typography.displaySmall)

            Box(Modifier.fillMaxWidth().weight(1f)) {
                if (numbers && state.active) Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceEvenly, horizontalAlignment = Alignment.CenterHorizontally) {
                    val big = minOf(w * .25f, h * .11f)
                    BigFigure("quilômetros", RideMetrics.km(state.meters), big * 1.1f)
                    BigFigure("tempo", stopwatch(seconds), if (seconds < 3600) big * 1.1f else big * .9f)
                } else RideMap(points, fix?.let { LatLng(it.lat, it.lon) }, follow, false,
                    if (fix == null) "Mapa, posição ainda desconhecida" else "Mapa com a sua posição e o percurso",
                    { follow = false }, actions.credits, Modifier.fillMaxSize(), if (state.active) fix?.bearing else null, rival?.course, rival?.let { r -> r.course.placeAt(r.elapsed).let { LatLng(it.first, it.second) } }) { online ->
                    Box(Modifier.align(Alignment.TopCenter).fillMaxWidth().height(36.dp).background(Brush.verticalGradient(listOf(moment.panel, moment.panel.copy(alpha = 0f)))))
                    Skyline(skyline, moment.panel, Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(if (short) 36.dp else 64.dp))
                    if (!online) Text(if (state.active) "Sem internet. O mapa pode faltar, o pedal continua gravando." else "Sem internet. Dá para gravar mesmo assim.",
                        Modifier.align(Alignment.BottomCenter).padding(start = 24.dp, end = 24.dp, bottom = 40.dp).background(Cor.asfalto, MaterialTheme.shapes.small).padding(horizontal = 14.dp, vertical = 9.dp), color = Color.White, style = MaterialTheme.typography.labelMedium)
                }
                Column(Modifier.align(Alignment.TopCenter).fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (state.active) RoundButton(R.drawable.ic_bandeira, if (marked != null) "Fechar volta" else "Marcar volta", enabled = points.isNotEmpty(), size = 56.dp, on = marked != null, solid = true) {
                            if (marked != null) finishLap(marked) else { points.lastOrNull()?.let { actions.openLap(it.second) }; haptic.performHapticFeedback(HapticFeedbackType.LongPress) }
                        }
                        Box(Modifier.weight(1f), contentAlignment = Alignment.TopCenter) {
                            val note = news
                            when {
                                note != null -> Note(note.first, note.second, Cor.faixa, Cor.asfalto)
                                rival != null -> Note(if (rival.delta == 0) "Empate" else gap(kotlin.math.abs(rival.delta).toLong()) + if (rival.delta < 0) " à frente" else " atrás", "${rival.course.name}, melhor ${stopwatch(rival.course.best)}", Cor.asfalto, if (rival.delta <= 0) Cor.mata else Cor.alerta)
                                marked != null -> Note("Volta: ${RideMetrics.km(Course.length(marked))} km", "Fecha sozinha quando você voltar aqui, ou toque na bandeira", Cor.asfalto, Cor.faixa)
                            }
                        }
                        RoundButton(R.drawable.ic_musica, if (music) "Fechar som" else "Música e voz", size = 56.dp, on = music, solid = true) { music = !music }
                    }
                    if (music) MusicBar(state.voice, actions.setVoice, Modifier.fillMaxWidth())
                }
                if (milestone > 0) Text("$milestone km", Modifier.align(Alignment.Center).background(Cor.faixa, MaterialTheme.shapes.extraLarge).padding(horizontal = 28.dp, vertical = 10.dp).semantics { liveRegion = LiveRegionMode.Polite }, color = Cor.asfalto, style = figure(w * .17f))
            }

            if (state.active) Column(Modifier.fillMaxWidth().padding(start = 24.dp, end = 24.dp, top = 10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (!numbers) Row(Modifier.fillMaxWidth()) {
                    Figure("Distância", RideMetrics.km(state.meters), "km", w * .125f, Modifier.weight(1f))
                    Figure("Tempo", stopwatch(seconds), "", if (seconds < 36000) w * .125f else w * .11f, Modifier.weight(1.1f))
                }
                if (!short || numbers) Row(Modifier.fillMaxWidth()) {
                    Figure("Média", if (seconds > 0) RideMetrics.kmh(RideMetrics.averageKmh(state.meters, seconds)) else "0,0", "km/h", w * .075f, Modifier.weight(1f))
                    Figure("Subida", String.format(PT_BR, "%.0f", gain ?: 0.0), "m", w * .075f, Modifier.weight(1.1f))
                }
            }
            Row(Modifier.fillMaxWidth().navigationBarsPadding().padding(horizontal = 24.dp, vertical = if (short) 8.dp else 16.dp).height(92.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally)) {
                when {
                    !state.active -> Pill(when { !state.precise && state.permissionDenied -> "Abrir configurações"; !state.precise -> "Permitir localização"; !gps.enabled -> "Ligar GPS"; else -> "Iniciar pedal" }, Modifier.weight(1f)) {
                        when { !state.precise && state.permissionDenied -> actions.appSettings(); !state.precise -> actions.start(); !gps.enabled -> actions.gpsSettings(); else -> count = 3 }
                    }
                    state.paused -> { Pill("Continuar", Modifier.weight(1f), action = actions.resume); HoldPill("Finalizar", Modifier.weight(1f), { confirm = true }, actions.finish) }
                    else -> {
                        RoundButton(if (numbers) R.drawable.ic_mapa else R.drawable.ic_numeros, if (numbers) "Mostrar mapa" else "Mostrar só números") { numbers = !numbers }
                        Spacer(Modifier.weight(1f))
                        Box(Modifier.size(92.dp).clip(CircleShape).background(Cor.faixa).clickable(role = Role.Button) { haptic.performHapticFeedback(HapticFeedbackType.LongPress); actions.pause() }.semantics { contentDescription = "Pausar" }, contentAlignment = Alignment.Center) {
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) { repeat(2) { Box(Modifier.size(11.dp, 34.dp).background(Cor.asfalto, MaterialTheme.shapes.extraSmall)) } }
                        }
                        Spacer(Modifier.weight(1f))
                        // Sem espaço fantasma: o botão fica, só apaga quando o mapa já está na posição.
                        RoundButton(R.drawable.ic_mirar, "Centralizar o mapa", enabled = !follow && !numbers) { follow = true }
                    }
                }
            }
        }
        if (count > 0) Column(Modifier.fillMaxSize().background(Cor.faixa).clickable(enabled = false) {}, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            Text("$count", Modifier.semantics { liveRegion = LiveRegionMode.Assertive }, color = Cor.asfalto, style = figure(w * .9f))
            TextButton({ count = 0 }, Modifier.heightIn(min = 56.dp)) { Text("Cancelar", color = Cor.asfalto, style = MaterialTheme.typography.titleLarge) }
        }
    }
    if (confirm && state.active) AlertDialog(onDismissRequest = { confirm = false }, title = { Text("Finalizar pedal?") },
        text = { Text("O percurso vira cartaz. Depois disso, não dá para continuar a mesma gravação. Da próxima vez, segure o botão para finalizar direto.") },
        confirmButton = { TextButton({ confirm = false; actions.finish() }) { Text("Salvar pedal") } },
        dismissButton = { TextButton({ confirm = false }) { Text("Voltar") } })
}

/** Como num cronômetro: a hora só aparece quando existe. */
internal fun stopwatch(seconds: Long): String = if (seconds < 3600) String.format(PT_BR, "%02d:%02d", seconds / 60, seconds % 60) else String.format(PT_BR, "%d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)

/** Número com altura em dp: não muda com o tamanho de letra do aparelho, que aqui já é enorme. */
@Composable
internal fun figure(size: Dp): TextStyle = with(LocalDensity.current) { TextStyle(fontFamily = Overpass, fontWeight = FontWeight.Black, fontSize = size.toSp(), lineHeight = (size * .84f).toSp(), letterSpacing = (-.03).em, fontFeatureSettings = TABULAR) }

@Composable
private fun Figure(label: String, value: String, unit: String, size: Dp, modifier: Modifier) = Column(modifier.semantics(mergeDescendants = true) { }) {
    Text(label, color = Color.White.copy(alpha = .78f), style = figure(14.dp).copy(fontWeight = FontWeight.SemiBold, letterSpacing = 0.em))
    Row {
        Text(value, Modifier.alignByBaseline(), color = Color.White, style = figure(size), maxLines = 1, softWrap = false)
        if (unit.isNotEmpty()) Text(" $unit", Modifier.alignByBaseline(), color = Color.White.copy(alpha = .78f), style = figure(15.dp).copy(fontWeight = FontWeight.Bold, letterSpacing = 0.em), softWrap = false)
    }
}
@Composable
private fun BigFigure(label: String, value: String, size: Dp) = Column(Modifier.semantics(mergeDescendants = true) { }, horizontalAlignment = Alignment.CenterHorizontally) {
    Text(value, color = Color.White, style = figure(size), maxLines = 1, softWrap = false)
    Text(label, color = Color.White.copy(alpha = .78f), style = figure(16.dp).copy(fontWeight = FontWeight.Bold, letterSpacing = 0.em))
}

/** A serra do cartaz se formando enquanto a pessoa pedala. Sem altitude, uma borda reta. */
@Composable
private fun Skyline(heights: List<Float>, color: Color, modifier: Modifier) = Canvas(modifier) {
    val base = size.height * .82f
    drawPath(Path().apply {
        moveTo(0f, size.height)
        if (heights.isEmpty()) { lineTo(0f, base); lineTo(size.width, base) }
        else heights.forEachIndexed { i, v -> lineTo(size.width * i / (heights.size - 1), base - v * base) }
        lineTo(size.width, size.height); close()
    }, color)
}

@Composable
internal fun Pill(text: String, modifier: Modifier = Modifier, back: Color = Cor.faixa, front: Color = Cor.asfalto, action: () -> Unit) =
    Button(action, modifier.heightIn(min = 68.dp), shape = CircleShape, contentPadding = PaddingValues(horizontal = 16.dp), colors = ButtonDefaults.buttonColors(containerColor = back, contentColor = front)) { Text(text, style = MaterialTheme.typography.titleLarge, maxLines = 1, textAlign = TextAlign.Center) }

private data class Rival(val course: Course, val delta: Int, val elapsed: Double)

/** Recado curto sobre o mapa, legível de relance. */
@Composable
private fun Note(title: String, detail: String, back: Color, front: Color) = Column(Modifier.background(back.copy(alpha = .94f), MaterialTheme.shapes.medium).padding(horizontal = 14.dp, vertical = 9.dp).semantics(mergeDescendants = true) { }, horizontalAlignment = Alignment.CenterHorizontally) {
    Text(title, color = front, style = figure(25.dp).copy(textAlign = TextAlign.Center, lineHeight = figure(30.dp).fontSize), maxLines = 2)
    Text(detail, color = if (back == Cor.faixa) Cor.asfalto else Color.White, style = figure(13.dp).copy(fontWeight = FontWeight.SemiBold, letterSpacing = 0.em, textAlign = TextAlign.Center, lineHeight = figure(17.dp).fontSize), maxLines = 3, overflow = TextOverflow.Ellipsis)
}

@Composable
private fun RoundButton(icon: Int, label: String, enabled: Boolean = true, size: Dp = 64.dp, on: Boolean = false, solid: Boolean = false, action: () -> Unit) =
    Box(Modifier.size(size).clip(CircleShape).background(if (on) Cor.faixa else if (solid) Cor.asfalto.copy(alpha = .9f) else Color.White.copy(alpha = if (enabled) .16f else .06f)).clickable(enabled, role = Role.Button, onClick = action).semantics { contentDescription = label }, contentAlignment = Alignment.Center) {
        Icon(painterResource(icon), null, Modifier.size(28.dp), tint = if (on) Cor.asfalto else Color.White.copy(alpha = if (enabled) 1f else .35f))
    }

/** Segurar finaliza direto. Um toque abre a pergunta, que também é o caminho do leitor de tela. */
@Composable
private fun HoldPill(text: String, modifier: Modifier, tap: () -> Unit, hold: () -> Unit) {
    val scope = rememberCoroutineScope()
    val haptic = LocalHapticFeedback.current
    val onTap by rememberUpdatedState(tap)
    val onHold by rememberUpdatedState(hold)
    var progress by remember { mutableFloatStateOf(0f) }
    Box(modifier.height(68.dp).clip(CircleShape).background(Color.White.copy(alpha = .16f))
        .semantics { role = Role.Button; onClick { onTap(); true } }
        .pointerInput(Unit) {
            detectTapGestures(onPress = {
                // Contado pelo relógio, não por animação: funciona igual com as animações do aparelho desligadas.
                val job = scope.launch {
                    val from = withFrameMillis { it }
                    while (progress < 1f) withFrameMillis { progress = ((it - from) / 900f).coerceIn(0f, 1f) }
                    haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    onHold()
                }
                tryAwaitRelease()
                val quick = progress < .35f
                if (progress < 1f) { job.cancel(); if (quick) onTap() }
                progress = 0f
            })
        }, contentAlignment = Alignment.Center) {
        Canvas(Modifier.matchParentSize()) { drawRect(Cor.ciclofaixa, size = size.copy(width = size.width * progress)) }
        Text(text, color = Color.White, style = MaterialTheme.typography.titleLarge, maxLines = 1)
    }
}

/** Qual bike recebe a quilometragem. Some quando a garagem está vazia. */
@Composable
internal fun BikeChoice(bikes: List<Bike>, selected: String?, choose: (String?) -> Unit) {
    if (bikes.isEmpty()) return
    var open by remember { mutableStateOf(false) }
    val name = bikes.firstOrNull { it.id == selected }?.name ?: "Sem bike"
    Box {
        TextButton({ open = true }, Modifier.heightIn(min = 48.dp).widthIn(max = 190.dp).semantics { contentDescription = "Bike do pedal: $name" }, contentPadding = PaddingValues(start = 12.dp)) {
            Text(name, Modifier.weight(1f, fill = false), maxLines = 1, overflow = TextOverflow.Ellipsis); Icon(Icons.Filled.ArrowDropDown, null)
        }
        DropdownMenu(open, { open = false }) {
            bikes.forEach { b -> DropdownMenuItem({ Text(b.name) }, { open = false; choose(b.id) }) }
            DropdownMenuItem({ Text("Sem bike") }, { open = false; choose(null) })
        }
    }
}
