package br.com.pedalnexo

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.location.LocationListener
import android.location.LocationManager
import android.location.Location
import android.os.Bundle
import android.os.SystemClock
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.ArrowDropDown
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import org.maplibre.android.geometry.LatLng

internal data class RideState(val active: Boolean, val paused: Boolean, val meters: Double, val status: String,
    val precise: Boolean, val permissionDenied: Boolean, val rides: List<RideSummary>, val bikes: List<Bike>, val bikeId: String?, val seconds: () -> Long)
internal class RideActions(val start: () -> Unit, val pause: () -> Unit, val resume: () -> Unit, val finish: () -> Unit,
    val appSettings: () -> Unit, val gpsSettings: () -> Unit, val credits: () -> Unit, val track: (String) -> List<TrackPoint>,
    val chooseBike: (String?) -> Unit, val linkBike: (String, String?) -> Unit)

/** Aba Pedal: mapa ao vivo, histórico e pedal terminado. */
@Composable
internal fun RideTab(state: RideState, actions: RideActions) {
    var screen by rememberSaveable { mutableStateOf("mapa") }
    var wasActive by rememberSaveable { mutableStateOf(state.active) }
    LaunchedEffect(state.active) {
        if (wasActive && !state.active) state.rides.firstOrNull()?.let { screen = it.id }
        wasActive = state.active
    }
    val ride = state.rides.firstOrNull { it.id == screen }
    BackHandler(screen != "mapa") { screen = if (screen == "historico") "mapa" else "historico" }
    when {
        screen == "historico" -> RideHistory(state.rides, actions.track, { screen = "mapa" }) { screen = it }
        ride != null -> RideDetail(ride, state.bikes, actions) { screen = "historico" }
        else -> LiveRide(state, actions) { screen = "historico" }
    }
}

@Composable
private fun LiveRide(state: RideState, actions: RideActions, openHistory: () -> Unit) {
    val gps = rememberGpsPreview(state.precise && !state.active)
    val fix = if (state.active) RideLive.fix else gps.fix
    var follow by rememberSaveable { mutableStateOf(true) }
    var confirm by rememberSaveable { mutableStateOf(false) }
    var now by remember { mutableLongStateOf(SystemClock.elapsedRealtime()) }
    LaunchedEffect(state.active, state.paused) { while (true) { now = SystemClock.elapsedRealtime(); delay(1000) } }
    val seconds = remember(now, state.active, state.paused) { if (state.active) state.seconds() else 0L }
    val points = if (state.active) RideLive.points else emptyList()
    val gain = remember(points) { RideMetrics.elevationGain(points) }
    val fresh = fix != null && now - fix.at < 6_000
    val message = when {
        !state.precise -> if (state.permissionDenied) "Localização precisa negada. Libere nas configurações para gravar." else "Toque em iniciar e permita a localização precisa."
        !gps.enabled -> "GPS desligado. Ligue para gravar o pedal."
        state.paused -> "Pedal pausado"
        state.active && state.status != "Registrando pedal" -> state.status
        !fresh -> "Procurando sinal do GPS. Vá para um lugar aberto."
        fix!!.accuracy > 25f -> "Sinal fraco, margem de ${fix.accuracy.toInt()} m."
        state.active -> "Gravando, margem de ${fix.accuracy.toInt()} m"
        else -> "GPS pronto, margem de ${fix.accuracy.toInt()} m"
    }
    Column(Modifier.fillMaxSize()) {
        RideMap(points, fix?.let { LatLng(it.lat, it.lon) }, follow, false,
            if (fix == null) "Mapa, posição ainda desconhecida" else "Mapa com a sua posição e o percurso",
            { follow = false }, actions.credits, Modifier.fillMaxWidth().weight(1f)) { online ->
            Column(Modifier.align(Alignment.TopStart).fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Notice(message)
                if (!online) Notice("Sem internet: o mapa pode ficar incompleto. ${if (state.active) "O pedal continua sendo gravado." else "Dá para gravar mesmo assim."}")
            }
            if (!follow && fix != null) FilledTonalButton(onClick = { follow = true }, Modifier.align(Alignment.BottomStart).padding(12.dp).heightIn(min = 48.dp)) {
                Icon(Icons.Filled.LocationOn, null); Spacer(Modifier.width(6.dp)); Text("Centralizar")
            }
        }
        Surface(color = MaterialTheme.colorScheme.surface, shadowElevation = 8.dp) {
            Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(Modifier.fillMaxWidth()) {
                    Metric("Velocidade", if (state.active && !state.paused && fresh) RideMetrics.kmh(fix!!.speed * 3.6) else "–", "km/h", true, Modifier.weight(1f))
                    Metric("Distância", RideMetrics.km(if (state.active) state.meters else 0.0), "km", true, Modifier.weight(1f))
                }
                Row(Modifier.fillMaxWidth()) {
                    Metric("Tempo", RideMetrics.clock(seconds), "", false, Modifier.weight(1.2f))
                    Metric("Média", if (state.active && seconds > 0) RideMetrics.kmh(RideMetrics.averageKmh(state.meters, seconds)) else "–", "km/h", false, Modifier.weight(1f))
                    Metric("Subida", if (state.active && gain != null) String.format(PT_BR, "%.0f", gain) else "–", "m", false, Modifier.weight(.8f))
                }
                BikeChoice(state.bikes, state.bikeId, actions.chooseBike)
                if (state.active) Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Button(if (state.paused) actions.resume else actions.pause, Modifier.weight(1f).heightIn(min = 56.dp)) { Text(if (state.paused) "Continuar" else "Pausar") }
                    OutlinedButton({ confirm = true }, Modifier.weight(1f).heightIn(min = 56.dp)) { Text("Finalizar") }
                } else Button(when {
                    !state.precise && state.permissionDenied -> actions.appSettings
                    state.precise && !gps.enabled -> actions.gpsSettings
                    else -> { { follow = true; actions.start() } }
                }, Modifier.fillMaxWidth().heightIn(min = 56.dp)) {
                    Text(when { !state.precise && state.permissionDenied -> "Abrir configurações"; state.precise && !gps.enabled -> "Ligar GPS"; else -> "Iniciar pedal" })
                }
                TextButton(openHistory, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Suas pedaladas (${state.rides.size})") }
            }
        }
    }
    if (confirm && state.active) AlertDialog(onDismissRequest = { confirm = false }, title = { Text("Finalizar pedal?") },
        text = { Text("O percurso será salvo. Depois de finalizar, não dá para continuar a mesma gravação.") },
        confirmButton = { TextButton({ confirm = false; actions.finish() }) { Text("Salvar pedal") } },
        dismissButton = { TextButton({ confirm = false }) { Text("Voltar") } })
}

/** Qual bike recebe a quilometragem. Some quando a garagem está vazia. */
@Composable
private fun BikeChoice(bikes: List<Bike>, selected: String?, choose: (String?) -> Unit) {
    if (bikes.isEmpty()) return
    var open by remember { mutableStateOf(false) }
    val name = bikes.firstOrNull { it.id == selected }?.name ?: "Nenhuma"
    Box {
        TextButton({ open = true }, Modifier.heightIn(min = 48.dp), contentPadding = PaddingValues(0.dp)) { Text("Bike: $name"); Icon(Icons.Filled.ArrowDropDown, null) }
        DropdownMenu(open, { open = false }) {
            bikes.forEach { b -> DropdownMenuItem({ Text(b.name) }, { open = false; choose(b.id) }) }
            DropdownMenuItem({ Text("Nenhuma") }, { open = false; choose(null) })
        }
    }
}

@Composable
private fun Notice(text: String) = Surface(color = Color(0xFF172E27), contentColor = Color.White, shape = RoundedCornerShape(10.dp), shadowElevation = 3.dp) {
    Text(text, Modifier.padding(horizontal = 14.dp, vertical = 10.dp), style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
}

@Composable
private fun Metric(label: String, value: String, unit: String, large: Boolean, modifier: Modifier = Modifier) =
    Column(modifier.semantics(mergeDescendants = true) { }) {
        Text(label, style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Row(verticalAlignment = Alignment.Bottom) {
            Text(value, Modifier.alignByBaseline(), style = if (large) MaterialTheme.typography.displaySmall else MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold, maxLines = 1)
            if (unit.isNotEmpty()) Text(" $unit", Modifier.alignByBaseline(), style = MaterialTheme.typography.bodyMedium)
        }
    }

@Composable
private fun TopLine(title: String, back: () -> Unit) = Row(Modifier.fillMaxWidth().padding(end = 20.dp), verticalAlignment = Alignment.CenterVertically) {
    IconButton(back) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Voltar") }
    Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
}
private fun day(ms: Long) = java.text.SimpleDateFormat("dd/MM/yyyy 'às' HH:mm", PT_BR).format(java.util.Date(ms))

@Composable
private fun RideHistory(rides: List<RideSummary>, track: (String) -> List<TrackPoint>, back: () -> Unit, open: (String) -> Unit) = Column(Modifier.fillMaxSize()) {
    TopLine("Suas pedaladas", back)
    if (rides.isEmpty()) Text("Nenhuma pedalada ainda. Ao finalizar a primeira, ela aparece aqui com o mapa.", Modifier.padding(20.dp))
    LazyColumn(contentPadding = PaddingValues(horizontal = 20.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        items(rides, key = { it.id }) { ride ->
            OutlinedCard({ open(ride.id) }, Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp)) {
                Row(Modifier.padding(14.dp), horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
                    RideThumbnail(ride.id, track)
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("${RideMetrics.km(ride.meters)} km", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                        Text("${formatDuration(ride.seconds)} · média ${RideMetrics.kmh(ride.averageKmh)} km/h")
                        Text(day(ride.startedAt), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

/** Desenho do percurso, lido do arquivo fora da tela principal. Decorativo: os números estão ao lado. */
@Composable
private fun RideThumbnail(id: String, track: (String) -> List<TrackPoint>) {
    val lines by produceTrack(id, track)
    val line = MaterialTheme.colorScheme.tertiary
    Canvas(Modifier.size(84.dp).background(MaterialTheme.colorScheme.primaryContainer, RoundedCornerShape(10.dp)).padding(12.dp)) {
        lines.forEach { l -> drawPath(Path().apply { l.forEachIndexed { i, (x, y) -> if (i == 0) moveTo(x * size.width, y * size.height) else lineTo(x * size.width, y * size.height) } }, line, style = Stroke(3.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)) }
    }
}
@Composable
private fun produceTrack(id: String, track: (String) -> List<TrackPoint>): State<List<List<Pair<Float, Float>>>> {
    val state = remember(id) { mutableStateOf(emptyList<List<Pair<Float, Float>>>()) }
    LaunchedEffect(id) { state.value = withContext(Dispatchers.IO) { RideMetrics.outline(RideStore.thin(track(id), 400)) } }
    return state
}

@Composable
private fun RideDetail(ride: RideSummary, bikes: List<Bike>, actions: RideActions, back: () -> Unit) {
    val points = remember(ride.id) { actions.track(ride.id) }
    val gain = remember(points) { RideMetrics.elevationGain(points) }
    val top = ride.topMs
    val end = points.lastOrNull()
    Column(Modifier.fillMaxSize()) {
        TopLine("Pedal de ${day(ride.startedAt)}", back)
        RideMap(points, end?.let { LatLng(it.lat, it.lon) }, false, true, "Mapa do percurso", {}, actions.credits, Modifier.fillMaxWidth().weight(1f)) { online ->
            Column(Modifier.align(Alignment.TopStart).fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (points.size < 2) Notice("Este pedal não tem percurso: o GPS não registrou movimento.")
                if (!online) Notice("Sem internet: o mapa pode ficar incompleto.")
            }
        }
        Column(Modifier.fillMaxWidth().heightIn(max = 260.dp).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(Modifier.fillMaxWidth()) {
                Metric("Distância", RideMetrics.km(ride.meters), "km", true, Modifier.weight(1f))
                Metric("Tempo", RideMetrics.clock(ride.seconds), "", false, Modifier.weight(1f))
            }
            Row(Modifier.fillMaxWidth()) {
                Metric("Média", RideMetrics.kmh(ride.averageKmh), "km/h", false, Modifier.weight(1f))
                Metric("Máxima", if (top > 0) RideMetrics.kmh(top * 3.6) else "–", "km/h", false, Modifier.weight(1f))
                Metric("Subida", gain?.let { String.format(PT_BR, "%.0f", it) } ?: "–", "m", false, Modifier.weight(1f))
            }
            BikeChoice(bikes, ride.bikeId) { actions.linkBike(ride.id, it) }
            Text("Subida estimada pela altitude do GPS.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

private class GpsPreview { var fix by mutableStateOf<LiveFix?>(null); var enabled by mutableStateOf(true) }
/** Mostra a posição antes de iniciar, só com a tela aberta e a permissão dada. Nada é gravado. */
@SuppressLint("MissingPermission")
@Composable
private fun rememberGpsPreview(locate: Boolean): GpsPreview {
    val context = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val preview = remember { GpsPreview() }
    DisposableEffect(owner, locate) {
        val manager = context.getSystemService(LocationManager::class.java)
        val listener = object : LocationListener {
            override fun onLocationChanged(l: Location) { preview.fix = LiveFix(l.latitude, l.longitude, l.accuracy, 0f, SystemClock.elapsedRealtime()) }
            override fun onProviderEnabled(provider: String) { preview.enabled = true }
            override fun onProviderDisabled(provider: String) { preview.enabled = false }
            @Deprecated("Exigido até o Android 10") override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
        }
        var on = false
        fun start() {
            preview.enabled = manager.isProviderEnabled(LocationManager.GPS_PROVIDER)
            if (on || !locate || context.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return
            try {
                if (preview.fix == null) manager.getLastKnownLocation(LocationManager.GPS_PROVIDER)?.let { preview.fix = LiveFix(it.latitude, it.longitude, it.accuracy, 0f, 0) }
                manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, listener); on = true
            } catch (_: SecurityException) { } catch (_: IllegalArgumentException) { preview.enabled = false }
        }
        fun stop() { if (on) { manager.removeUpdates(listener); on = false } }
        val observer = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_RESUME) start() else if (e == Lifecycle.Event.ON_PAUSE) stop() }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer); stop() }
    }
    return preview
}
