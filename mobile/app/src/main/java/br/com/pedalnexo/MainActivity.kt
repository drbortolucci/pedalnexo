package br.com.pedalnexo

import android.Manifest
import android.content.*
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import android.net.Uri
import java.text.Normalizer
import java.util.Locale
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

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
    private fun reload() {
        bikes = garage.load(); rides = store.finished()
        // O serviço grava na pasta de quem está na conta.
        val root = account.space.root.path
        val bike = prefs.getString("bikeId", null).takeIf { id -> bikes.any { it.id == id } } ?: bikes.firstOrNull()?.id.takeIf { bikes.size == 1 }
        if (root != prefs.getString("root", null) || bike != prefs.getString("bikeId", null)) prefs.edit().putString("root", root).putString("bikeId", bike).apply()
    }
    private var status by mutableStateOf("Pronto para pedalar")
    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ -> refresh() }
    private val permission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) { permissionDenied = false; precise = true; startRide() }
        // Sem justificativa a mostrar depois da recusa, o Android não pergunta mais: só pelas configurações.
        else permissionDenied = !shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION)
    }
    private fun refresh() {
        val wasActive = active
        precise = checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val nowActive = prefs.getBoolean("active", false)
        // A lista vem antes: a tela abre o pedal recém-terminado.
        if (wasActive && !nowActive) { rides = store.finished(); account.sync(true) }
        active = nowActive
        paused = nowActive && prefs.getLong("pausedAt", 0) > 0
        if (nowActive) prefs.getString("rideId", null)?.let { RideLive.load(it, store) }
        meters = Double.fromBits(prefs.getLong("rideMeters", 0))
        bikeId = prefs.getString("bikeId", null)
        status = prefs.getString("status", "Pronto para pedalar") ?: "Pronto para pedalar"
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        // Ícones escuros nas barras do sistema: o fundo do app é claro.
        enableEdgeToEdge(androidx.activity.SystemBarStyle.light(0, 0), androidx.activity.SystemBarStyle.light(0, 0))
        super.onCreate(savedInstanceState)
        reload()
        prefs.registerOnSharedPreferenceChangeListener(listener)
        refresh()
        setContent {
            PedalTheme {
                PedalShell(RideState(active, paused, meters, status, precise, permissionDenied, rides, bikes, bikeId) { prefs.activeSeconds(System.currentTimeMillis()) },
                    RideActions(::requestRide, { command("pause") }, { command("resume") }, { command("finish") },
                        { open(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null))) },
                        { open(Intent(android.provider.Settings.ACTION_LOCATION_SOURCE_SETTINGS)) },
                        { open(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.openstreetmap.org/copyright"))) }, { store.track(it) },
                        { prefs.edit().putString("bikeId", it).apply() }, { id, bike -> if (store.setBike(id, bike, System.currentTimeMillis())) { rides = store.finished(); account.sync(true) } }),
                    GarageActions(::saveBike, ::removeBike, { garage.photo(it) }, ::setPhoto), account, ::openPortal) { open(Intent(Intent.ACTION_VIEW, Uri.parse(it))) }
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
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) startRide()
        else permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
    }
    private fun startRide() {
        // Permissão devolvida durante uma pausa: a pessoa pediu para continuar, não para começar outro pedal.
        try { startForegroundService(Intent(this, RideService::class.java).setAction(if (paused) "resume" else null)) }
        catch (e: IllegalStateException) { status = "Não foi possível iniciar o registro." }
        catch (e: SecurityException) { status = "Permissão indisponível." }
    }
    override fun onDestroy() { prefs.unregisterOnSharedPreferenceChangeListener(listener); super.onDestroy() }
}

internal enum class PedalTab(val label: String) {
    HOME("Início"), EXPLORE("Explorar"), RIDE("Pedal"), GARAGE("Garagem")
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

@Composable
private fun PedalShell(ride: RideState, actions: RideActions, garage: GarageActions, account: Account, openPortal: (String) -> Boolean, openUrl: (String) -> Boolean) {
    var tab by rememberSaveable { mutableStateOf(PedalTab.HOME.name) }
    var query by rememberSaveable { mutableStateOf("") }
    var portalError by rememberSaveable { mutableStateOf(false) }
    val context = androidx.compose.ui.platform.LocalContext.current
    val articles = remember { Magazine.load(context) }
    var article by rememberSaveable { mutableStateOf<String?>(null) }
    val reading = articles.firstOrNull { it.slug == article }
    androidx.activity.compose.BackHandler(reading != null) { article = null }
    var accountOpen by rememberSaveable { mutableStateOf(false) }
    androidx.activity.compose.BackHandler(accountOpen) { accountOpen = false }
    var place by rememberSaveable { mutableStateOf<String?>(null) }
    val kind = Kind.entries.firstOrNull { it.path == place }
    androidx.activity.compose.BackHandler(kind != null) { place = null }
    val site: (String) -> Unit = { portalError = !openPortal(it) }
    val open: (String) -> Unit = { path -> if (Kind.entries.any { it.path == path }) place = path else site(path) }
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                PedalTab.entries.forEach { item ->
                    NavigationBarItem(selected = !accountOpen && tab == item.name,
                        onClick = { tab = item.name; portalError = false; accountOpen = false; article = null; place = null },
                        icon = { Icon(when (item) {
                            PedalTab.HOME -> Icons.Filled.Home; PedalTab.EXPLORE -> Icons.Filled.Search
                            PedalTab.RIDE -> Icons.Filled.PlayArrow; PedalTab.GARAGE -> Icons.Filled.Build
                        }, null) },
                        label = { Text(item.label) })
                }
            }
        }
    ) { padding ->
        if (accountOpen) Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding()) { AccountPage(account, ride.active, { accountOpen = false }) { open("/entrar") } }
        else if (kind != null) Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding()) { DirectoryPage(kind, account.publicHttp, { place = null }, { openPortal(it) }) { openUrl(it) } }
        else if (reading != null && tab == PedalTab.HOME.name) Box(Modifier.fillMaxSize().padding(padding)) { ArticlePage(reading, articles, { article = null }) { article = it } }
        else if (tab == PedalTab.RIDE.name) Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding()) { RideTab(ride, actions) }
        else if (tab == PedalTab.GARAGE.name) Box(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding()) { GarageTab(ride.bikes, ride.rides, garage) { OutlinedButton({ accountOpen = true }, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(if (account.email == null) "Entrar para sincronizar" else "Conta e sincronização") } } }
        else Column(Modifier.fillMaxSize().padding(padding).consumeWindowInsets(padding).imePadding().verticalScroll(key(tab) { rememberScrollState() }).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                Text("PedalNexo", color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
                TextButton(onClick = { accountOpen = true }) { Text(if (account.email == null) "Entrar" else "Minha conta") }
            }
            if (portalError) Text("Não foi possível abrir o navegador. Tente novamente.",
                color = MaterialTheme.colorScheme.error)
            when (PedalTab.valueOf(tab)) {
                PedalTab.HOME -> {
                    MagazineCover(articles) { article = it }
                    Text("Bora pedalar?", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    Button(onClick = { tab = PedalTab.RIDE.name }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                        Text(if (ride.active) "Ver pedal em andamento" else "Registrar pedal")
                    }
                    val next = mostUrgent(ride.bikes, ride.rides)
                    OutlinedCard({ tab = PedalTab.GARAGE.name }, Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp)) {
                        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("Minha garagem", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            if (next == null) Text("Cadastre sua bike e receba avisos de manutenção pela quilometragem.")
                            else { Text("${next.bike.name} · ${odometer(next.bike.kmNow(ride.rides))}"); CareLine(next.state) }
                            Text(if (next == null) "Adicionar minha bike" else "Ver minha garagem", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelLarge)
                        }
                    }
                    ChallengeCard(ride.rides)
                    Text("Explore o ciclismo", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    portalDestinations.filter { it.path in listOf("/trilhas", "/grupos", "/eventos") }.forEach { DestinationCard(it, open) }
                    Text("Quando precisar, encontre ajuda", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                    OutlinedButton(onClick = { tab = PedalTab.EXPLORE.name }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Explorar serviços e equipamentos") }
                }
                PedalTab.EXPLORE -> {
                    Text("Encontre o que precisa", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
                    Text("Trilhas, agenda, grupos e oficinas abrem aqui. O restante abre no site.")
                    OutlinedTextField(value = query, onValueChange = { query = it },
                        label = { Text("Buscar serviços") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    val results = searchDestinations(query)
                    if (results.isEmpty()) {
                        Text("Nenhum serviço encontrado. Tente outro termo.")
                        TextButton(onClick = { query = "" }) { Text("Limpar busca") }
                    } else results.forEach { DestinationCard(it, open) }
                }
                PedalTab.RIDE -> Unit
                PedalTab.GARAGE -> Unit
            }
        }
    }
}
@Composable
private fun DestinationCard(item: PortalDestination, open: (String) -> Unit) {
    OutlinedCard(onClick = { open(item.path) }, modifier = Modifier.fillMaxWidth().heightIn(min = 72.dp),
        shape = RoundedCornerShape(12.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(item.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text(item.description, style = MaterialTheme.typography.bodyMedium)
            Text(if (Kind.entries.any { it.path == item.path }) "Abrir" else "Abrir no site", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
        }
    }
}
