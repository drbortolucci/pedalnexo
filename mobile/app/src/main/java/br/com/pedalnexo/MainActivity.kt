package br.com.pedalnexo

import android.Manifest
import android.content.*
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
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
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

class MainActivity : ComponentActivity() {
    private val prefs by lazy { getSharedPreferences("garage", MODE_PRIVATE) }
    private var active by mutableStateOf(false)
    private var meters by mutableStateOf(0.0)
    private var total by mutableStateOf(0.0)
    private var rides by mutableStateOf(emptyList<RideSummary>())
    private val store by lazy { RideStore(java.io.File(filesDir, "rides")) }
    private var status by mutableStateOf("Pronto para pedalar")
    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ -> refresh() }
    private val permission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) startRide()
        else status = "Autorize a localização precisa para registrar o pedal."
    }
    private fun refresh() {
        val wasActive = active
        active = prefs.getBoolean("active", false)
        if (wasActive && !active) rides = store.finished()
        meters = Double.fromBits(prefs.getLong("rideMeters", 0))
        total = Double.fromBits(prefs.getLong("meters", 0))
        status = prefs.getString("status", "Pronto para pedalar") ?: "Pronto para pedalar"
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs.registerOnSharedPreferenceChangeListener(listener)
        refresh()
        rides = store.finished()
        setContent {
            MaterialTheme(colorScheme = lightColorScheme(
                primary = Color(0xFF0B6B46), onPrimary = Color.White,
                secondary = Color(0xFF2F3437), background = Color(0xFFF8FAF9),
                surface = Color.White, onSurface = Color(0xFF24292B),
                surfaceVariant = Color(0xFFE9EDEC), onSurfaceVariant = Color(0xFF586064)
            )) {
                PedalShell(active, meters, total, status, rides, ::requestRide,
                    { startService(Intent(this@MainActivity, RideService::class.java).setAction("finish")) },
                    ::openPortal)
            }
        }
    }
    private fun openPortal(path: String): Boolean {
        return try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://pedalnexo.com.br" + path)))
            true
        } catch (_: ActivityNotFoundException) { false }
    }
    private fun requestRide() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) startRide()
        else permission.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
    }
    private fun startRide() {
        try { startForegroundService(Intent(this, RideService::class.java)) }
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
    PortalDestination("Encontrar bike", "Perfil, altura e orçamento", "/achar-bike"),
    PortalDestination("Oficinas", "Assistência e serviços", "/oficinas"),
    PortalDestination("Shopping", "Equipamentos e acessórios", "/loja"),
    PortalDestination("Bikes usadas", "Comprar e anunciar", "/usadas"),
    PortalDestination("Trilhas", "Descobrir novos caminhos", "/trilhas"),
    PortalDestination("Grupos", "Pedalar em companhia", "/grupos"),
    PortalDestination("Eventos", "Provas e passeios", "/eventos"),
    PortalDestination("Aluguel", "Conhecer o projeto de locação", "/aluguel"),
    PortalDestination("Proteção", "Opções de seguro", "/protecao"),
    PortalDestination("Revista", "Aprender sobre ciclismo", "/revista")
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
private fun PedalShell(active: Boolean, meters: Double, total: Double, status: String, rides: List<RideSummary>,
    onStart: () -> Unit, onFinish: () -> Unit, openPortal: (String) -> Boolean) {
    var tab by rememberSaveable { mutableStateOf(PedalTab.HOME.name) }
    var query by rememberSaveable { mutableStateOf("") }
    var portalError by rememberSaveable { mutableStateOf(false) }
    val open: (String) -> Unit = { portalError = !openPortal(it) }
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                PedalTab.entries.forEach { item ->
                    NavigationBarItem(selected = tab == item.name,
                        onClick = { tab = item.name; portalError = false },
                        icon = { Text(when (item) {
                            PedalTab.HOME -> "⌂"; PedalTab.EXPLORE -> "⌕"
                            PedalTab.RIDE -> "▶"; PedalTab.GARAGE -> "◇"
                        }, style = MaterialTheme.typography.titleLarge) },
                        label = { Text(item.label) })
                }
            }
        }
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("PedalNexo", color = MaterialTheme.colorScheme.primary,
                    style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
                TextButton(onClick = { open("/entrar") }) { Text("Conta no site") }
            }
            if (portalError) Text("Não foi possível abrir o navegador. Tente novamente.",
                color = MaterialTheme.colorScheme.error)
            when (PedalTab.valueOf(tab)) {
                PedalTab.HOME -> {
                    Card(colors = CardDefaults.cardColors(containerColor = Color(0xFF172E27),
                        contentColor = Color.White), shape = RoundedCornerShape(24.dp)) {
                        Column(Modifier.fillMaxWidth().padding(24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("REVISTA PEDALNEXO", color = Color(0xFF76E8A0),
                                style = MaterialTheme.typography.labelMedium)
                            Text("Inspiração para o seu próximo pedal", Modifier.semantics { heading() },
                                style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                            Text("Segurança · 15/12/2026")
                            Text("Cinco minutos de checagem antes da trilha", style = MaterialTheme.typography.titleLarge)
                            Text("Uma volta ao redor da bike evita a maior parte dos problemas que encerram o pedal cedo.")
                            Button(onClick = { open("/revista") },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFF6C516),
                                    contentColor = Color(0xFF24292B)), modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                                Text("Ler na revista · site")
                            }
                        }
                    }
                    Text("Bora pedalar?", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
                    Button(onClick = { tab = PedalTab.RIDE.name }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                        Text(if (active) "Ver pedal em andamento" else "Registrar pedal")
                    }
                    MetricCard("Minha garagem · quilometragem local", total, "Ver minha garagem") { tab = PedalTab.GARAGE.name }
                    Text("Explore o ciclismo", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
                    portalDestinations.filter { it.path in listOf("/trilhas", "/grupos", "/eventos") }.forEach { DestinationCard(it, open) }
                    Text("Quando precisar, encontre ajuda", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
                    OutlinedButton(onClick = { tab = PedalTab.EXPLORE.name }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Explorar serviços e equipamentos") }
                }
                PedalTab.EXPLORE -> {
                    Text("Encontre o que precisa", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
                    Text("Busque serviços do portal. Os resultados abrem no navegador.")
                    OutlinedTextField(value = query, onValueChange = { query = it },
                        label = { Text("Buscar serviços") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    val results = searchDestinations(query)
                    if (results.isEmpty()) {
                        Text("Nenhum serviço encontrado. Tente outro termo.")
                        TextButton(onClick = { query = "" }) { Text("Limpar busca") }
                    } else results.forEach { DestinationCard(it, open) }
                }
                PedalTab.RIDE -> {
                    Text("Seu pedal", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
                    Text(status)
                    MetricCard("Distância registrada", meters)
                    if (active) {
                        Button(onClick = onFinish, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Finalizar pedal") }
                        OutlinedButton(onClick = onStart, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Retomar registro") }
                    } else Button(onClick = onStart, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Iniciar pedal com GPS") }
                    Text("O registro usa a localização precisa e continua com a tela bloqueada. O trajeto fica só neste aparelho: mapa e sincronização com a conta ainda não estão disponíveis.")
                    if (rides.isNotEmpty()) {
                        Text("Pedaladas neste aparelho", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
                        rides.take(30).forEach { RideCard(it) }
                    }
                }
                PedalTab.GARAGE -> {
                    Text("Minha garagem", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
                    MetricCard("Bike local · distância acumulada", total)
                    Text("Registro neste dispositivo. A garagem da conta ainda não está sincronizada.")
                    Button(onClick = { open("/garagem") }, modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Abrir garagem no site") }
                    Text("Cadastro de várias bikes, fotos e manutenção integrada ainda não disponíveis no app.")
                }
            }
        }
    }
}
@Composable
private fun RideCard(ride: RideSummary) {
    OutlinedCard(Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp)) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(java.text.SimpleDateFormat("dd/MM/yyyy 'às' HH:mm", Locale("pt", "BR")).format(java.util.Date(ride.startedAt)),
                style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text("%.2f km · %s · média %.1f km/h".format(ride.meters / 1000, formatDuration(ride.seconds), ride.averageKmh))
        }
    }
}
@Composable
private fun MetricCard(label: String, meters: Double, action: String? = null, onAction: () -> Unit = {}) {
    OutlinedCard(Modifier.fillMaxWidth(), shape = RoundedCornerShape(16.dp)) {
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(label, style = MaterialTheme.typography.titleMedium)
            Text("%.2f km".format(meters / 1000), style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Bold)
            if (action != null) TextButton(onClick = onAction) { Text(action) }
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
            Text("Abrir no site", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelMedium)
        }
    }
}
