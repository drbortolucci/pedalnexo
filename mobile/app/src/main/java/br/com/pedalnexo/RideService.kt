package br.com.pedalnexo

import android.Manifest
import android.app.*
import android.content.*
import android.content.pm.PackageManager
import android.location.*
import android.os.*

class RideService : Service(), LocationListener {
    private val prefs by lazy { getSharedPreferences("garage", MODE_PRIVATE) }
    private val manager by lazy { getSystemService(LocationManager::class.java) }
    private val store by lazy { RideStore(java.io.File(filesDir, "rides")) }
    private var last: Location? = null
    private var tracking = false
    override fun onBind(intent: Intent?): IBinder? = null
    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannel(
            NotificationChannel("ride", "Pedalada em andamento", NotificationManager.IMPORTANCE_LOW))
    }
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == "finish") {
            if (prefs.getBoolean("active", false)) {
                val total = Double.fromBits(prefs.getLong("meters", 0))
                val ride = Double.fromBits(prefs.getLong("rideMeters", 0))
                // The file is keyed by ride id, so repeating a failed finish rewrites the same ride.
                val rideId = prefs.getString("rideId", null)
                val startedAt = prefs.getLong("startedAt", 0)
                if (rideId != null && startedAt > 0 &&
                    !store.finish(rideId, startedAt, System.currentTimeMillis(), ride)) {
                    prefs.edit().putString("status", "Falha ao salvar. Tente finalizar novamente.").commit()
                    return START_NOT_STICKY
                }
                val saved = prefs.edit().putLong("meters", (total + ride).toBits()).putBoolean("active", false)
                    .putString("status", "Pedal registrado localmente").commit()
                if (!saved) {
                    // SharedPreferences may update memory even when disk write fails.
                    prefs.edit().putLong("meters", total.toBits()).putBoolean("active", true)
                        .putString("status", "Falha ao salvar. Tente finalizar novamente.").commit()
                    return START_NOT_STICKY
                }
            }
            // Stop callbacks before another start command can reuse this service instance.
            try {
                if (tracking) manager.removeUpdates(this)
            } catch (_: SecurityException) {
                // Revocation must not prevent a successfully saved ride from finishing.
            } finally {
                tracking = false
            }
            last = null
            stopSelf(startId)
            return START_NOT_STICKY
        }
        if (intent == null && !prefs.getBoolean("active", false)) { stopSelf(); return START_NOT_STICKY }
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            prefs.edit().putString("status", "Permissão revogada; sessão preservada").commit()
            stopSelf(); return START_NOT_STICKY
        }
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        try {
            startForeground(41, Notification.Builder(this, "ride").setSmallIcon(android.R.drawable.ic_menu_mylocation)
                .setContentTitle("PedalNexo").setContentText("Registrando pedal").setContentIntent(open).setOngoing(true).build())
        } catch (e: SecurityException) {
            prefs.edit().putString("status", "Não foi possível iniciar GPS; sessão preservada.").commit()
            stopSelf()
            return START_NOT_STICKY
        }
        if (!prefs.getBoolean("active", false)) {
            last = null
            val oldMeters = prefs.getLong("rideMeters", 0)
            val oldId = prefs.getString("rideId", null)
            val oldStart = prefs.getLong("startedAt", 0)
            val saved = prefs.edit().putBoolean("active", true).putLong("rideMeters", 0)
                .putLong("startedAt", System.currentTimeMillis())
                .putString("rideId", java.util.UUID.randomUUID().toString()).commit()
            if (!saved) {
                prefs.edit().putBoolean("active", false).putLong("rideMeters", oldMeters)
                    .putString("rideId", oldId).putLong("startedAt", oldStart)
                    .putString("status", "Falha ao iniciar sessão; tente novamente.").commit()
                stopSelf()
                return START_NOT_STICKY
            }
        }
        if (!tracking) {
            try {
                manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000L, 3f, this)
                tracking = true
                prefs.edit().putString("status", if (manager.isProviderEnabled(LocationManager.GPS_PROVIDER)) "Registrando pedal" else "Aguardando GPS").commit()
            } catch (e: IllegalArgumentException) {
                prefs.edit().putString("status", "Provedor GPS indisponível; sessão preservada").commit()
                stopSelf(); return START_NOT_STICKY
            } catch (e: SecurityException) {
                prefs.edit().putString("status", "Permissão indisponível; sessão preservada").commit()
                stopSelf(); return START_NOT_STICKY
            }
        }
        return START_STICKY
    }
    override fun onLocationChanged(location: Location) {
        if (!tracking || !prefs.getBoolean("active", false) || !location.hasAccuracy() ||
            !location.accuracy.isFinite() || location.accuracy !in 0f..25f) return
        val previous = last
        if (previous == null) { last = location; record(location); return }
        val seconds = (location.elapsedRealtimeNanos - previous.elapsedRealtimeNanos) / 1e9
        val distance = previous.distanceTo(location)
        when (RideFilter.decide(seconds, distance, previous.accuracy, location.accuracy)) {
            SegmentDecision.IGNORE -> return
            SegmentDecision.RESET -> { last = location; record(location); return }
            SegmentDecision.ACCEPT -> Unit
        }
        val previousMeters = Double.fromBits(prefs.getLong("rideMeters", 0))
        val meters = previousMeters + distance
        if (prefs.edit().putLong("rideMeters", meters.toBits()).commit()) {
            last = location
            record(location)
        } else {
            // A failed disk write can still mutate the in-memory preference.
            // Restore the previous total and retain the anchor for retry.
            prefs.edit().putLong("rideMeters", previousMeters.toBits())
                .putString("status", "Falha ao salvar distância; registro precisa de atenção.").commit()
        }
    }
    private fun record(location: Location) {
        val id = prefs.getString("rideId", null) ?: return
        val startedAt = prefs.getLong("startedAt", 0)
        if (startedAt <= 0) return
        store.append(id, TrackPoint(location.latitude, location.longitude,
            maxOf(0, (location.time - startedAt) / 1000), if (location.hasSpeed()) location.speed else 0f))
    }
    override fun onProviderDisabled(provider: String) {
        if (provider != LocationManager.GPS_PROVIDER || !tracking || !prefs.getBoolean("active", false)) return
        last = null
        prefs.edit().putString("status", "Aguardando GPS").apply()
    }
    override fun onProviderEnabled(provider: String) {
        if (provider != LocationManager.GPS_PROVIDER || !tracking || !prefs.getBoolean("active", false)) return
        last = null
        prefs.edit().putString("status", "Registrando pedal").apply()
    }
    override fun onDestroy() {
        try {
            if (tracking) manager.removeUpdates(this)
        } catch (_: SecurityException) {
            // Permission may have been revoked while the service was active.
        } finally {
            tracking = false
            last = null
            super.onDestroy()
        }
    }
}
