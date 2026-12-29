package br.com.pedalnexo

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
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

class MainActivity : ComponentActivity(), LocationListener {
    private val prefs by lazy { getSharedPreferences("garage", Context.MODE_PRIVATE) }
    private val manager by lazy { getSystemService(LocationManager::class.java) }
    private var active by mutableStateOf(false)
    private var meters by mutableStateOf(0.0)
    private var total by mutableStateOf(0.0)
    private var status by mutableStateOf("Pronto para pedalar")
    private var last: Location? = null
    private val permission = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) startRide()
        else status = "Autorize a localização precisa para registrar o pedal."
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        total = Double.fromBits(prefs.getLong("meters", 0L))
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFFF5555))) {
                Surface(Modifier.fillMaxSize()) {
                    Column(Modifier.safeDrawingPadding().padding(24.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
                        Text("PedalNexo", style = MaterialTheme.typography.headlineLarge)
                        Text(status)
                        Text("%.2f km".format(meters / 1000), style = MaterialTheme.typography.displayMedium)
                        Button(onClick = { if (active) finishRide() else requestRide() }, modifier = Modifier.fillMaxWidth()) {
                            Text(if (active) "Finalizar pedal" else "Iniciar pedal")
                        }
                        HorizontalDivider()
                        Text("Minha garagem", style = MaterialTheme.typography.titleLarge)
                        Text("Bike local: %.2f km acumulados".format(total / 1000))
                        Text("Protótipo: GPS em primeiro plano. Sincronização, agenda e desafios ainda não disponíveis.")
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
        if (active) return
        if (!manager.isProviderEnabled(LocationManager.GPS_PROVIDER)) { status = "Ative o GPS"; return }
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return
        meters = 0.0; last = null
        try {
            manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000L, 3f, this)
            active = true; status = "Registrando pedal"
        } catch (e: SecurityException) { status = "Permissão indisponível" }
    }
    override fun onLocationChanged(location: Location) {
        if (!active || !location.hasAccuracy() || location.accuracy > 25f) return
        val previous = last
        if (previous == null) { last = location; return }
        val seconds = (location.elapsedRealtimeNanos - previous.elapsedRealtimeNanos) / 1e9
        if (seconds <= 0) return
        if (seconds > 60) { last = location; return }
        val distance = previous.distanceTo(location)
        if (distance < maxOf(3f, (previous.accuracy + location.accuracy)/2) || distance / seconds > 35) return
        meters += distance; last = location
    }
    private fun finishRide() {
        manager.removeUpdates(this); active = false; last = null
        total += meters
        prefs.edit().putLong("meters", total.toBits()).apply()
        status = "Pedal registrado localmente"
    }
    override fun onStop() {
        if (active) finishRide()
        super.onStop()
    }
    override fun onDestroy() { manager.removeUpdates(this); super.onDestroy() }
}
