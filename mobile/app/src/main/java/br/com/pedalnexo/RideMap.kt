package br.com.pedalnexo

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.os.Handler
import android.os.Looper
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import org.maplibre.android.MapLibre
import org.maplibre.android.camera.CameraPosition
import org.maplibre.android.camera.CameraUpdateFactory
import org.maplibre.android.geometry.LatLng
import org.maplibre.android.geometry.LatLngBounds
import org.maplibre.android.maps.MapLibreMap
import org.maplibre.android.maps.MapLibreMapOptions
import org.maplibre.android.maps.MapView
import org.maplibre.android.maps.Style
import org.maplibre.android.style.layers.CircleLayer
import org.maplibre.android.style.layers.LineLayer
import org.maplibre.android.style.layers.Property
import org.maplibre.android.style.layers.PropertyFactory.*
import org.maplibre.android.style.sources.GeoJsonSource
import org.maplibre.geojson.Feature
import org.maplibre.geojson.FeatureCollection
import org.maplibre.geojson.LineString
import org.maplibre.geojson.Point

/** Cartografia própria sobre os dados do OpenStreetMap: noturna, com as ciclovias em destaque. */
private const val STYLE_URL = "asset://mapa.json"
/** Sem internet na primeira abertura não há estilo salvo: fundo liso, e o traçado aparece do mesmo jeito. */
private const val BLANK_STYLE = """{"version":8,"sources":{},"layers":[{"id":"fundo","type":"background","paint":{"background-color":"#18211D"}}]}"""
private val BRAZIL = LatLng(-15.8, -47.9)

/** Mapa do pedal. [follow] centraliza na posição; [fit] enquadra o percurso inteiro (pedal terminado).
 * Com [heading] o mapa gira e se inclina para o caminho à frente ficar em cima. */
@Composable
internal fun RideMap(points: List<TrackPoint>, position: LatLng?, follow: Boolean, fit: Boolean, description: String,
    onGesture: () -> Unit, onCredits: () -> Unit, modifier: Modifier = Modifier, heading: Float? = null, course: Course? = null, ghost: LatLng? = null, overlay: @Composable androidx.compose.foundation.layout.BoxScope.(online: Boolean) -> Unit = {}) {
    val context = LocalContext.current
    val owner = LocalLifecycleOwner.current
    var map by remember { mutableStateOf<MapLibreMap?>(null) }
    var style by remember { mutableStateOf<Style?>(null) }
    var blank by remember { mutableStateOf(false) }
    val online by rememberOnline(context)
    val gesture by rememberUpdatedState(onGesture)
    var placed by remember { mutableStateOf(false) }

    fun install(builder: Style.Builder) {
        style = null
        map?.setStyle(builder) { loaded -> addRideLayers(loaded); style = loaded }
    }
    val view = remember {
        MapLibre.getInstance(context.applicationContext)
        MapView(context, MapLibreMapOptions.createFromAttributes(context).textureMode(true)).apply { onCreate(null) }
    }
    DisposableEffect(owner, view) {
        var alive = true
        var started = false
        var resumed = false
        fun up(event: Lifecycle.Event) = when (event) {
            Lifecycle.Event.ON_START -> if (!started) { view.onStart(); started = true } else Unit
            Lifecycle.Event.ON_RESUME -> if (!resumed) { view.onResume(); resumed = true } else Unit
            Lifecycle.Event.ON_PAUSE -> if (resumed) { view.onPause(); resumed = false } else Unit
            Lifecycle.Event.ON_STOP -> if (started) { view.onStop(); started = false } else Unit
            else -> Unit
        }
        val observer = LifecycleEventObserver { _, event -> up(event) }
        owner.lifecycle.addObserver(observer)
        val failed = MapView.OnDidFailLoadingMapListener { view.post { if (alive && style == null && !blank) { blank = true; install(Style.Builder().fromJson(BLANK_STYLE)) } } }
        view.addOnDidFailLoadingMapListener(failed)
        view.getMapAsync { ready ->
            if (!alive) return@getMapAsync
            ready.uiSettings.apply { isLogoEnabled = false; isAttributionEnabled = false; isTiltGesturesEnabled = false; isRotateGesturesEnabled = false; isCompassEnabled = false }
            ready.moveCamera(CameraUpdateFactory.newLatLngZoom(BRAZIL, 3.0))
            ready.addOnCameraMoveStartedListener { reason ->
                if (reason == MapLibreMap.OnCameraMoveStartedListener.REASON_API_GESTURE) gesture()
            }
            map = ready
            install(Style.Builder().fromUri(STYLE_URL))
        }
        onDispose {
            alive = false
            owner.lifecycle.removeObserver(observer)
            view.removeOnDidFailLoadingMapListener(failed)
            up(Lifecycle.Event.ON_PAUSE); up(Lifecycle.Event.ON_STOP)
            map = null; style = null
            view.onDestroy()
        }
    }
    // A internet voltou e estávamos no fundo liso: tenta o mapa de novo.
    LaunchedEffect(online, blank, map) { if (online && blank && map != null) { blank = false; install(Style.Builder().fromUri(STYLE_URL)) } }
    LaunchedEffect(style, points) {
        val s = style ?: return@LaunchedEffect
        val lines = RideMetrics.lines(RideStore.thin(points, 3000)).filter { it.size > 1 }
        s.getSourceAs<GeoJsonSource>("percurso")?.setGeoJson(FeatureCollection.fromFeatures(
            lines.map { line -> Feature.fromGeometry(LineString.fromLngLats(line.map { Point.fromLngLat(it.lon, it.lat) })) }))
        val first = points.firstOrNull()
        s.getSourceAs<GeoJsonSource>("inicio")?.setGeoJson(FeatureCollection.fromFeatures(
            if (first == null) emptyList() else listOf(Feature.fromGeometry(Point.fromLngLat(first.lon, first.lat)))))
    }
    LaunchedEffect(style, position) {
        style?.getSourceAs<GeoJsonSource>("posicao")?.setGeoJson(FeatureCollection.fromFeatures(
            if (position == null) emptyList() else listOf(Feature.fromGeometry(Point.fromLngLat(position.longitude, position.latitude)))))
    }
    LaunchedEffect(style, course?.id) {
        style?.getSourceAs<GeoJsonSource>("rota")?.setGeoJson(FeatureCollection.fromFeatures(
            if (course == null) emptyList() else listOf(Feature.fromGeometry(LineString.fromLngLats(course.points.map { Point.fromLngLat(it.lon, it.lat) })))))
    }
    LaunchedEffect(style, ghost) {
        style?.getSourceAs<GeoJsonSource>("fantasma")?.setGeoJson(FeatureCollection.fromFeatures(
            if (ghost == null) emptyList() else listOf(Feature.fromGeometry(Point.fromLngLat(ghost.longitude, ghost.latitude)))))
    }
    LaunchedEffect(map, position, heading, follow) {
        val m = map ?: return@LaunchedEffect
        if (!follow || position == null) return@LaunchedEffect
        val near = placed && m.cameraPosition.zoom >= 13
        val target = CameraPosition.Builder().target(position).zoom(if (near) m.cameraPosition.zoom else 16.5)
            .bearing(heading?.toDouble() ?: 0.0).tilt(if (heading != null) 50.0 else 0.0).build()
        if (near) m.easeCamera(CameraUpdateFactory.newCameraPosition(target), 900) else m.moveCamera(CameraUpdateFactory.newCameraPosition(target))
        placed = true
    }
    LaunchedEffect(map, fit, points) {
        val m = map ?: return@LaunchedEffect
        if (!fit || points.isEmpty()) return@LaunchedEffect
        val distinct = points.distinctBy { it.lat to it.lon }
        view.post {
            if (map == null) return@post
            if (distinct.size < 2) m.moveCamera(CameraUpdateFactory.newLatLngZoom(LatLng(distinct[0].lat, distinct[0].lon), 16.0))
            else m.moveCamera(CameraUpdateFactory.newLatLngBounds(LatLngBounds.Builder().includes(distinct.map { LatLng(it.lat, it.lon) }).build(), 140))
        }
    }
    Box(modifier) {
        AndroidView(factory = { view }, modifier = Modifier.fillMaxSize().semantics { contentDescription = description })
        overlay(online)
        Text("OpenFreeMap © OpenMapTiles · dados © OpenStreetMap", fontSize = 10.sp, lineHeight = 12.sp, color = Cor.giz,
            modifier = Modifier.align(Alignment.BottomEnd).background(Cor.asfalto.copy(alpha = .75f)).clickable(onClick = onCredits).padding(horizontal = 6.dp, vertical = 3.dp))
    }
}

private fun addRideLayers(style: Style) {
    listOf("rota", "percurso", "inicio", "fantasma", "posicao").forEach { style.addSource(GeoJsonSource(it, FeatureCollection.fromFeatures(emptyList<Feature>()))) }
    style.addLayer(LineLayer("rota-linha", "rota").withProperties(lineColor("#F4F6F1"), lineOpacity(.75f), lineWidth(5f), lineCap(Property.LINE_CAP_ROUND), lineJoin(Property.LINE_JOIN_ROUND)))
    style.addLayer(LineLayer("percurso-borda", "percurso").withProperties(lineColor("#0E1412"), lineWidth(13f), lineCap(Property.LINE_CAP_ROUND), lineJoin(Property.LINE_JOIN_ROUND)))
    style.addLayer(LineLayer("percurso-linha", "percurso").withProperties(lineColor("#F6C516"), lineWidth(7f), lineCap(Property.LINE_CAP_ROUND), lineJoin(Property.LINE_JOIN_ROUND)))
    style.addLayer(CircleLayer("inicio-ponto", "inicio").withProperties(circleColor("#0E1412"), circleRadius(6f), circleStrokeColor("#F6C516"), circleStrokeWidth(3f)))
    style.addLayer(CircleLayer("fantasma-ponto", "fantasma").withProperties(circleColor("#F4F6F1"), circleOpacity(.55f), circleRadius(10f), circleStrokeColor("#FFFFFF"), circleStrokeWidth(3f)))
    style.addLayer(CircleLayer("posicao-halo", "posicao").withProperties(circleColor("#FFFFFF"), circleOpacity(.22f), circleRadius(24f)))
    style.addLayer(CircleLayer("posicao-ponto", "posicao").withProperties(circleColor("#B5302B"), circleRadius(10f), circleStrokeColor("#FFFFFF"), circleStrokeWidth(4f)))
}

@Composable
private fun rememberOnline(context: Context): State<Boolean> {
    val manager = remember { context.getSystemService(ConnectivityManager::class.java) }
    val online = remember { mutableStateOf(manager.activeNetwork != null) }
    DisposableEffect(manager) {
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) { online.value = true }
            override fun onLost(network: Network) { online.value = false }
        }
        manager.registerDefaultNetworkCallback(callback, Handler(Looper.getMainLooper()))
        onDispose { manager.unregisterNetworkCallback(callback) }
    }
    return online
}
