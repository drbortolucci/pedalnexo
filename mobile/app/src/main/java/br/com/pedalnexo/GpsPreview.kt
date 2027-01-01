package br.com.pedalnexo

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.SystemClock
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner

internal class GpsPreview { var fix by mutableStateOf<LiveFix?>(null); var enabled by mutableStateOf(true) }
/** Mostra a posição antes de iniciar, só com a tela aberta e a permissão dada. Nada é gravado. */
@SuppressLint("MissingPermission")
@Composable
internal fun rememberGpsPreview(locate: Boolean): GpsPreview {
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
