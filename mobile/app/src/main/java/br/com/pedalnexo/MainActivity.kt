package br.com.pedalnexo

import android.Manifest
import android.content.*
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import android.net.Uri
import java.text.Normalizer
import java.util.Locale
import androidx.compose.runtime.*

class MainActivity : ComponentActivity() {
    private val prefs by lazy { getSharedPreferences("garage", MODE_PRIVATE) }
    private var paused by mutableStateOf(false)
    private var precise by mutableStateOf(false)
    private var permissionDenied by mutableStateOf(false)
    private var active by mutableStateOf(false)
    private var meters by mutableStateOf(0.0)
    private var bikes by mutableStateOf(emptyList<Bike>())
    private var bikeId by mutableStateOf<String?>(null)
    private val account by lazy { Account(getSharedPreferences("account", MODE_PRIVATE), filesDir, ::reload) }
    private val garage get() = account.space.garage
    private var rides by mutableStateOf(emptyList<RideSummary>())
    private val store get() = account.space.rides
    private var courses by mutableStateOf(emptyList<Course>())
    /** Segundo do pedal em que a pessoa tocou na bandeira. Nulo sem volta aberta. */
    private var lapFrom by mutableStateOf<Long?>(null)
    private fun saveCourse(c: Course): Boolean = account.space.courses.save(c).also { courses = account.space.courses.load() }
    private fun openLap(second: Long?) {
        prefs.edit().apply { if (second == null) remove("lapFrom") else putLong("lapFrom", second).putString("lapRide", prefs.getString("rideId", null)) }.apply()
    }
    /** Fecha a volta no ponto dado e já a deixa valendo para a próxima passagem. */
    private fun closeLap(points: List<TrackPoint>): Course? {
        openLap(null)
        val ride = prefs.getString("rideId", null) ?: return null
        return Course.of("Volta ${courses.size + 1}", ride, prefs.getLong("startedAt", 0), points)?.takeIf(::saveCourse)
    }
    /** Ao terminar: refaz a conta do arquivo, que tem também o que foi pedalado com a tela apagada. */
    private fun settle() {
        val ride = rides.firstOrNull() ?: return
        val points = store.track(ride.id)
        lapFrom?.let { from -> val lap = points.filter { it.second >= from }; Course.closure(lap, true)?.let { closeLap(lap.subList(0, it + 1)) } }
        openLap(null)
        Hunt(courses, ride.id).feed(points).settle(ride.startedAt).forEach(::saveCourse)
    }
    private fun reload() {
        bikes = garage.load(); rides = store.finished(); courses = account.space.courses.load(); dares = account.space.dares.load()
        // O serviço grava na pasta de quem está na conta.
        val root = account.space.root.path
        val bike = prefs.getString("bikeId", null).takeIf { id -> bikes.any { it.id == id } } ?: bikes.firstOrNull()?.id.takeIf { bikes.size == 1 }
        if (root != prefs.getString("root", null) || bike != prefs.getString("bikeId", null)) prefs.edit().putString("root", root).putString("bikeId", bike).apply()
    }
    private var dares by mutableStateOf(emptyList<Dare>())
    private var invite by mutableStateOf<String?>(null)
    private fun saveDare(d: Dare): Boolean {
        if (d.me.isNotEmpty()) prefs.edit().putString("apelido", d.me).apply()
        return account.space.dares.save(d).also { dares = account.space.dares.load() }
    }
    private fun receive(intent: Intent?) { if (intent?.action == Intent.ACTION_VIEW) intent.dataString?.let { if (Dare.parse(it) != null) invite = it } }
    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); receive(intent) }
    private var voice by mutableStateOf(true)
    private var goal by mutableIntStateOf(0)
    private var status by mutableStateOf("Pronto para pedalar")
    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ -> refresh() }
    private val permission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) { permissionDenied = false; precise = true; startRide() }
        // Sem justificativa a mostrar depois da recusa, o Android não pergunta mais: só pelas configurações.
        else permissionDenied = !shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION)
    }
    private val notices = registerForActivityResult(ActivityResultContracts.RequestPermission()) { startRide() }
    private fun refresh() {
        val wasActive = active
        precise = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val nowActive = prefs.getBoolean("active", false)
        // A lista vem antes: a tela abre o pedal recém-terminado.
        if (wasActive && !nowActive) {
            // Antes de gravar: fechar a volta avisa esta mesma função, que não pode contar o pedal duas vezes.
            active = false
            rides = store.finished(); settle(); account.sync(true)
        }
        lapFrom = if (nowActive && prefs.contains("lapFrom") && prefs.getString("lapRide", "") == prefs.getString("rideId", null)) prefs.getLong("lapFrom", 0) else null
        active = nowActive
        paused = nowActive && prefs.getLong("pausedAt", 0) > 0
        if (nowActive) prefs.getString("rideId", null)?.let { RideLive.load(it, store) }
        meters = Double.fromBits(prefs.getLong("rideMeters", 0))
        bikeId = prefs.getString("bikeId", null)
        voice = prefs.getBoolean("voz", true); goal = prefs.getInt("meta", 0)
        status = prefs.getString("status", "Pronto para pedalar") ?: "Pronto para pedalar"
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        // Ícones claros nas barras do sistema: o fundo do app é escuro.
        enableEdgeToEdge(androidx.activity.SystemBarStyle.dark(0), androidx.activity.SystemBarStyle.dark(0))
        super.onCreate(savedInstanceState)
        reload()
        prefs.registerOnSharedPreferenceChangeListener(listener)
        refresh()
        if (savedInstanceState == null) receive(intent)
        setContent {
            PedalTheme {
                PedalShell(RideState(active, paused, meters, status, precise, permissionDenied, rides, bikes, bikeId, courses, lapFrom, if (active) prefs.getString("rideId", null) else null, voice, goal) { prefs.activeSeconds(System.currentTimeMillis()) },
                    RideActions(::requestRide, { command("pause") }, { command("resume") }, { command("finish") },
                        { open(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))) },
                        { open(Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)) },
                        { open(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.openstreetmap.org/copyright"))) }, { store.track(it) },
                        { prefs.edit().putString("bikeId", it).apply() }, { id, bike -> if (store.setBike(id, bike, System.currentTimeMillis())) { rides = store.finished(); account.sync(true) } },
                        ::openLap, ::closeLap, ::saveCourse, { account.space.courses.remove(it); courses = account.space.courses.load() }, { id ->
                        store.erase(id, account.space.userId != null, System.currentTimeMillis()).also { rides = store.finished(); account.sync(true) }
                    }, { prefs.edit().putBoolean("voz", it).apply() }) { prefs.edit().putInt("meta", it).apply() },
                    DareState(dares, invite, prefs.getString("apelido", "") ?: "", DareActions(::saveDare) { account.space.dares.remove(it); dares = account.space.dares.load() }) { invite = it },
                    GarageActions(::saveBike, ::removeBike, { garage.photo(it) }, ::setPhoto), account,
                    !prefs.getBoolean("boasVindas", false), { prefs.edit().putBoolean("boasVindas", true).apply() }, ::openPortal) { open(Intent(Intent.ACTION_VIEW, Uri.parse(it))) }
            }
        }
    }
    private fun saveBike(bike: Bike): Boolean {
        val first = bikes.isEmpty()
        bikes = garage.put(bike) ?: return false
        if (first) prefs.edit().putString("bikeId", bike.id).apply()
        account.sync(true)
        return true
    }
    private fun setPhoto(bike: Bike, write: ((java.io.File) -> Boolean)?): Boolean {
        val next = bike.withPhoto(write != null, System.currentTimeMillis())
        if (write != null && !garage.setPhoto(bike.id, next.photoAt, write)) return false
        if (!saveBike(next)) return false
        if (write == null) garage.clearPhoto(bike.id)
        return true
    }
    private fun removeBike(id: String): Boolean {
        bikes = garage.remove(id) ?: return false
        if (bikeId == id) prefs.edit().putString("bikeId", bikes.firstOrNull()?.id).apply()
        account.sync(true)
        return true
    }
    override fun onResume() {
        super.onResume()
        refresh()
        account.sync()
        if (precise) permissionDenied = false
        // O sistema encerrou o serviço no meio do pedal: volta a gravar assim que a pessoa abre o app.
        if (precise && active && !paused && !RideLive.serviceRunning) startRide()
    }
    private fun command(action: String) {
        // Sem permissão o serviço não pode ir para primeiro plano, mas finalizar precisa funcionar sempre.
        if (action == "resume" && !precise) return requestRide()
        try { startService(Intent(this, RideService::class.java).setAction(action)) }
        catch (_: IllegalStateException) { status = "Não foi possível concluir. Tente novamente." }
    }
    private fun open(intent: Intent): Boolean = try { startActivity(intent); true } catch (_: ActivityNotFoundException) { false }
    private fun openPortal(path: String): Boolean = open(Intent(Intent.ACTION_VIEW, Uri.parse("https://pedalnexo.com.br$path")))
    private fun requestRide() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
            // Uma vez só: sem avisos o pedal grava igual, só não aparece na tela bloqueada.
            if (android.os.Build.VERSION.SDK_INT >= 33 && !prefs.getBoolean("avisoPedido", false) && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                prefs.edit().putBoolean("avisoPedido", true).apply(); notices.launch(Manifest.permission.POST_NOTIFICATIONS)
            } else startRide()
        } else permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
    }
    private fun startRide() {
        // Permissão devolvida durante uma pausa: a pessoa pediu para continuar, não para começar outro pedal.
        try { startForegroundService(Intent(this, RideService::class.java).setAction(if (paused) "resume" else null)) }
        catch (e: IllegalStateException) { status = "Não foi possível iniciar o registro." }
        catch (e: SecurityException) { status = "Permissão indisponível." }
    }
    override fun onDestroy() { prefs.unregisterOnSharedPreferenceChangeListener(listener); super.onDestroy() }
}

internal data class PortalDestination(val title: String, val description: String, val path: String)
internal val portalDestinations = listOf(
    PortalDestination("Trilhas", "Descobrir novos caminhos", "/trilhas"),
    PortalDestination("Agenda", "Provas, passeios e eventos", "/eventos"),
    PortalDestination("Grupos", "Pedalar em companhia", "/grupos"),
    PortalDestination("Oficinas", "Assistência e serviços", "/oficinas"),
    PortalDestination("Encontrar bike", "Perfil, altura e orçamento", "/achar-bike"),
    PortalDestination("Bikes usadas", "Comprar e anunciar", "/usadas"),
    PortalDestination("Loja", "Equipamentos e acessórios", "/loja"),
    PortalDestination("Aluguel", "Conhecer o projeto de locação", "/aluguel"),
    PortalDestination("Proteção", "Opções de seguro", "/protecao"),
    PortalDestination("Revista", "Todas as matérias", "/revista")
)
private fun foldSearch(value: String): String =
    Normalizer.normalize(value, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "").lowercase(Locale.ROOT)
internal fun searchDestinations(query: String): List<PortalDestination> {
    val terms = foldSearch(query).trim().split(Regex("\\s+")).filter { it.isNotEmpty() }
    return portalDestinations.filter { item ->
        val text = foldSearch(item.title + " " + item.description)
        terms.all { text.contains(it) }
    }
}
