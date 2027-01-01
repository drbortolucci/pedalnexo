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
    /** A tela informa a pasta de quem está na conta; entrar e sair ficam bloqueados durante o pedal. */
    private val store get() = RideStore(java.io.File(prefs.getString("root", null) ?: filesDir.path, "rides"))
    private var last: Location? = null
    private var tracking = false
    private var segment = -1
    private val guard = JumpGuard()
    private var jump: Location? = null
    private var voice: Voice? = null
    private val worker = java.util.concurrent.Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private var hunt: Hunt? = null
    private var huntKey = ""
    private var told = 0
    private var noticeAt = 0L

    /** Disputa acompanhada aqui também, para a voz avisar com a tela apagada. Só a fila mexe em [hunt]. */
    private fun announce(points: List<TrackPoint>, km: Int?) {
        if (!prefs.getBoolean("voz", true)) return
        val id = prefs.getString("rideId", null) ?: return
        val dir = java.io.File(prefs.getString("root", null) ?: filesDir.path, "percursos")
        val seconds = prefs.activeSeconds(System.currentTimeMillis())
        val meters = Double.fromBits(prefs.getLong("rideMeters", 0))
        try { worker.execute {
            val key = "$id/${dir.lastModified()}"
            if (key != huntKey) { huntKey = key; hunt = Hunt(CourseStore(dir).load(), id).feed(points); told = hunt!!.laps.size }
            val h = hunt!!.feed(points)
            val lap = h.laps.drop(told).lastOrNull()
            told = h.laps.size
            val text = when {
                lap != null -> Speech.lap(lap)
                km != null -> Speech.kilometer(km, seconds, RideMetrics.averageKmh(meters, seconds), h.leader?.delta?.let { Math.round(it).toInt() })
                else -> null
            }
            if (text != null) main.post { if (prefs.getBoolean("active", false)) (voice ?: Voice(this).also { voice = it }).say(text) }
        } } catch (_: java.util.concurrent.RejectedExecutionException) { }
    }
    private fun notice(paused: Boolean): Notification {
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val action = if (paused) "resume" else "pause"
        val press = PendingIntent.getService(this, if (paused) 2 else 1, Intent(this, RideService::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE)
        val meters = if (prefs.getBoolean("active", false)) Double.fromBits(prefs.getLong("rideMeters", 0)) else 0.0
        val now = System.currentTimeMillis()
        val seconds = prefs.activeSeconds(now)
        return Notification.Builder(this, "ride").setSmallIcon(R.drawable.ic_pedal).setColor(0xFFF6C516.toInt())
            .setContentTitle(if (paused) "Pedal pausado, ${RideMetrics.km(meters)} km" else "${RideMetrics.km(meters)} km")
            .setContentText(if (paused) stopwatch(seconds) else "Média de ${RideMetrics.kmh(RideMetrics.averageKmh(meters, seconds))} km/h")
            .setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC).setCategory(Notification.CATEGORY_WORKOUT)
            // O relógio anda sozinho no sistema, sem o app acordar a cada segundo.
            .setShowWhen(!paused).setUsesChronometer(!paused).setWhen(now - seconds * 1000)
            .addAction(Notification.Action.Builder(android.graphics.drawable.Icon.createWithResource(this, if (paused) R.drawable.ic_tocar else R.drawable.ic_pausar), if (paused) "Continuar" else "Pausar", press).build()).build()
    }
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
                val now = System.currentTimeMillis()
                if (rideId != null && startedAt > 0 &&
                    !store.finish(rideId, startedAt, now, ride, activeSeconds = prefs.activeSeconds(now),
                        bikeId = prefs.getString("bikeId", null))) {
                    prefs.edit().putString("status", "Falha ao salvar. Tente finalizar novamente.").commit()
                    return START_NOT_STICKY
                }
                val saved = prefs.edit().putLong("meters", (total + ride).toBits()).putBoolean("active", false)
                    .putLong("pausedAt", 0).putLong("pausedMs", 0).putString("status", "Pedal registrado localmente").commit()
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
            RideLive.clear()
            stopSelf(startId)
            return START_NOT_STICKY
        }
        if (intent == null && !prefs.getBoolean("active", false)) { stopSelf(); return START_NOT_STICKY }
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            prefs.edit().putString("status", "Permissão revogada; sessão preservada").commit()
            stopSelf(); return START_NOT_STICKY
        }
        val active = prefs.getBoolean("active", false)
        if (intent?.action == "pause" && active && prefs.getLong("pausedAt", 0) == 0L) {
            if (!prefs.edit().putLong("pausedAt", System.currentTimeMillis()).commit()) {
                prefs.edit().putLong("pausedAt", 0).putString("status", "Não foi possível pausar. Tente novamente.").commit()
            }
        } else if (intent?.action == "resume" && active) {
            val pausedAt = prefs.getLong("pausedAt", 0)
            if (pausedAt > 0) prefs.edit().putLong("pausedMs", prefs.getLong("pausedMs", 0) +
                maxOf(0, System.currentTimeMillis() - pausedAt)).putLong("pausedAt", 0).commit()
        }
        val paused = active && prefs.getLong("pausedAt", 0) > 0
        try {
            startForeground(41, notice(paused))
            RideLive.serviceRunning = true
        } catch (e: SecurityException) {
            prefs.edit().putString("status", "Não foi possível iniciar GPS; sessão preservada.").commit()
            stopSelf()
            return START_NOT_STICKY
        }
        if (paused) {
            // Also reached when Android restarts the service: a paused ride stays paused.
            try { if (tracking) manager.removeUpdates(this) } catch (_: SecurityException) { }
            tracking = false
            last = null
            RideLive.stopped()
            prefs.edit().putString("status", "Pedal pausado").commit()
            return START_STICKY
        }
        if (!prefs.getBoolean("active", false)) {
            last = null
            segment = -1
            RideLive.clear()
            val oldMeters = prefs.getLong("rideMeters", 0)
            val oldId = prefs.getString("rideId", null)
            val oldStart = prefs.getLong("startedAt", 0)
            val saved = prefs.edit().putBoolean("active", true).putLong("rideMeters", 0)
                .putLong("pausedAt", 0).putLong("pausedMs", 0)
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
                manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this)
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
        if (previous == null) { last = location; record(location, speedOf(location, null), true); return }
        val seconds = (location.elapsedRealtimeNanos - previous.elapsedRealtimeNanos) / 1e9
        val distance = previous.distanceTo(location)
        val speed = speedOf(location, previous)
        RideLive.moved(location, speed)
        val decision = RideFilter.decide(seconds, distance, previous.accuracy, location.accuracy)
        if (decision != SegmentDecision.JUMP) { guard.clear(); jump = null }
        when (decision) {
            SegmentDecision.JUMP -> {
                val before = jump
                val gap = if (before == null) 0.0 else (location.elapsedRealtimeNanos - before.elapsedRealtimeNanos) / 1e9
                jump = location
                if (!guard.jumped(before != null && gap > 0 && gap <= 60 && before.distanceTo(location) / gap <= RideFilter.MAX_SPEED)) return
                guard.clear(); jump = null
                // Nada foi percorrido desde o ponto errado: ele sai do percurso.
                val id = prefs.getString("rideId", null)
                if (id != null && prefs.getLong("rideMeters", 0) == 0L && store.track(id).size <= 1) { store.delete(id); RideLive.clear(); segment = -1 }
                last = location
                record(location, speed, true)
                return
            }
            SegmentDecision.IGNORE -> return
            SegmentDecision.RESET -> {
                last = location
                // Standing still for a minute only refreshes the anchor. Moving during a gap breaks the line: the path is unknown.
                if (distance >= STILL_METERS) record(location, speed, true)
                return
            }
            SegmentDecision.ACCEPT -> Unit
        }
        val previousMeters = Double.fromBits(prefs.getLong("rideMeters", 0))
        val meters = previousMeters + distance
        if (prefs.edit().putLong("rideMeters", meters.toBits()).commit()) {
            last = location
            record(location, speed, false)
            val km = (meters / 1000).toInt()
            announce(RideLive.points, km.takeIf { it > (previousMeters / 1000).toInt() })
            // A cada 5 segundos basta para a tela bloqueada e poupa bateria.
            if (SystemClock.elapsedRealtime() - noticeAt > 5_000) { noticeAt = SystemClock.elapsedRealtime(); getSystemService(NotificationManager::class.java).notify(41, notice(false)) }
        } else {
            // A failed disk write can still mutate the in-memory preference.
            // Restore the previous total and retain the anchor for retry.
            prefs.edit().putLong("rideMeters", previousMeters.toBits())
                .putString("status", "Falha ao salvar distância; registro precisa de atenção.").commit()
        }
    }
    /** Without a speed from the chip, uses the movement since the last accepted point. */
    private fun speedOf(location: Location, previous: Location?): Float {
        if (location.hasSpeed() && location.speed.isFinite() && location.speed in 0f..35f) return location.speed
        val seconds = if (previous == null) 0.0 else (location.elapsedRealtimeNanos - previous.elapsedRealtimeNanos) / 1e9
        return if (previous == null || seconds <= 0) 0f else (previous.distanceTo(location) / seconds).toFloat().coerceIn(0f, 35f)
    }
    private fun record(location: Location, speed: Float, newSegment: Boolean) {
        val id = prefs.getString("rideId", null) ?: return
        val startedAt = prefs.getLong("startedAt", 0)
        if (startedAt <= 0) return
        if (segment < 0) segment = store.track(id).lastOrNull()?.segment ?: -1
        if (newSegment || segment < 0) segment++
        val altitude = if (location.hasAltitude() && (!location.hasVerticalAccuracy() || location.verticalAccuracyMeters <= 15f)) location.altitude else null
        val point = TrackPoint(location.latitude, location.longitude, maxOf(0, (location.time - startedAt) / 1000), speed, altitude, segment)
        if (store.append(id, point)) RideLive.add(id, point, store)
        RideLive.moved(location, speed)
    }
    override fun onProviderDisabled(provider: String) {
        if (provider != LocationManager.GPS_PROVIDER || !tracking || !prefs.getBoolean("active", false)) return
        last = null
        RideLive.stopped()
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
            RideLive.serviceRunning = false
            worker.shutdown(); voice?.close(); voice = null
            RideLive.stopped()
            super.onDestroy()
        }
    }
    private companion object { const val STILL_METERS = 15f }
}
