package br.com.pedalnexo

import android.Manifest
import android.content.*
import android.content.pm.PackageManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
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
    private var status by mutableStateOf("Pronto para pedalar")
    private val listener = SharedPreferences.OnSharedPreferenceChangeListener { _, _ -> refresh() }
    private val permission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) startRide()
        else status = "Autorize a localização precisa para registrar o pedal."
    }
    private fun refresh() {
        active = prefs.getBoolean("active", false)
        meters = Double.fromBits(prefs.getLong("rideMeters", 0))
        total = Double.fromBits(prefs.getLong("meters", 0))
        status = prefs.getString("status", "Pronto para pedalar") ?: "Pronto para pedalar"
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs.registerOnSharedPreferenceChangeListener(listener)
        refresh()
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFFF5555))) {
                Surface(Modifier.fillMaxSize()) {
                    Column(Modifier.safeDrawingPadding().padding(24.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                        Text("PedalNexo", style = MaterialTheme.typography.headlineLarge)
                        Text(status)
                        Text("%.2f km".format(meters / 1000), style = MaterialTheme.typography.displayMedium)
                        if (active) {
                            Button(onClick = { startService(Intent(this@MainActivity, RideService::class.java).setAction("finish")) }) { Text("Finalizar pedal") }
                            OutlinedButton(onClick = { requestRide() }) { Text("Retomar registro") }
                        } else Button(onClick = { requestRide() }) { Text("Iniciar pedal") }
                        HorizontalDivider()
                        Text("Minha garagem", style = MaterialTheme.typography.titleLarge)
                        Text("Bike local: %.2f km acumulados".format(total / 1000))
                        Text("Registro local. Sincronização com a conta ainda não disponível.")
                    }
                }
            }
        }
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
