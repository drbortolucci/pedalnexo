package br.com.pedalnexo

import android.content.SharedPreferences
import android.location.Location
import android.os.SystemClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import java.util.Locale

internal val PT_BR = Locale("pt", "BR")

/** Contas puras do pedal, sem Android, para poderem ser testadas. */
internal object RideMetrics {
    /** Tempo pedalando: pausas não contam. Relógio atrasado nunca dá tempo negativo. */
    fun activeSeconds(startedAt: Long, pausedMs: Long, pausedAt: Long, now: Long): Long {
        if (startedAt <= 0) return 0
        val end = if (pausedAt > 0) pausedAt else now
        return maxOf(0, end - startedAt - maxOf(0, pausedMs)) / 1000
    }
    fun averageKmh(meters: Double, seconds: Long): Double = if (seconds > 0) meters / seconds * 3.6 else 0.0

    /** Ganho em metros, só com variações a partir de [step], porque a altitude do GPS oscila. Nulo sem altitude suficiente. */
    fun elevationGain(points: List<TrackPoint>, step: Double = 5.0): Double? {
        var anchor: Double? = null
        var gain = 0.0
        var count = 0
        for (p in points) {
            val altitude = p.altitude ?: continue
            count++
            val from = anchor
            if (from == null) anchor = altitude
            else if (altitude - from >= step) { gain += altitude - from; anchor = altitude }
            else if (from - altitude >= step) anchor = altitude
        }
        return if (count >= 2) gain else null
    }
    /** Um traço por trecho contínuo. Pausa e perda de sinal deixam um vão em vez de uma reta inventada. */
    fun lines(points: List<TrackPoint>): List<List<TrackPoint>> {
        val out = mutableListOf<MutableList<TrackPoint>>()
        for (p in points) if (out.isEmpty() || out.last().last().segment != p.segment) out += mutableListOf(p) else out.last() += p
        return out
    }
    /** Percurso em coordenadas de 0 a 1, norte para cima, proporção preservada. Vazio sem movimento. */
    fun outline(points: List<TrackPoint>): List<List<Pair<Float, Float>>> {
        if (points.size < 2) return emptyList()
        val cos = Math.cos(Math.toRadians((points.minOf { it.lat } + points.maxOf { it.lat }) / 2))
        val x0 = points.minOf { it.lon } * cos; val y1 = points.maxOf { it.lat }
        val w = points.maxOf { it.lon } * cos - x0; val h = y1 - points.minOf { it.lat }
        val size = maxOf(w, h)
        if (size <= 0) return emptyList()
        return lines(points).filter { it.size > 1 }.map { line -> line.map { ((it.lon * cos - x0 + (size - w) / 2) / size).toFloat() to ((y1 - it.lat + (size - h) / 2) / size).toFloat() } }
    }
    fun clock(seconds: Long): String = String.format(PT_BR, "%02d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
    fun km(meters: Double): String = String.format(PT_BR, "%.2f", meters / 1000)
    fun kmh(value: Double): String = String.format(PT_BR, "%.1f", value)
}

internal fun SharedPreferences.activeSeconds(now: Long): Long = RideMetrics.activeSeconds(
    getLong("startedAt", 0), getLong("pausedMs", 0), getLong("pausedAt", 0), now)

internal data class LiveFix(val lat: Double, val lon: Double, val accuracy: Float, val speed: Float, val at: Long, val bearing: Float? = null) {
    fun fresh(now: Long = SystemClock.elapsedRealtime()) = now - at < 6_000
}
/** O que a tela precisa ver na hora. Vive na memória do processo: a verdade é o arquivo do RideStore. Só na thread principal. */
internal object RideLive {
    var fix by mutableStateOf<LiveFix?>(null); private set
    var points by mutableStateOf(emptyList<TrackPoint>()); private set
    var serviceRunning = false
    private var rideId: String? = null
    /** Parado, a direção do GPS é ruído: vale a última em movimento. */
    fun moved(l: Location, speed: Float) { fix = LiveFix(l.latitude, l.longitude, l.accuracy, speed, SystemClock.elapsedRealtime(), if (l.hasBearing() && speed > 1.5f) l.bearing else fix?.bearing) }
    fun add(id: String, point: TrackPoint, store: RideStore) { if (rideId != id) load(id, store) else points = points + point }
    /** Lê do arquivo depois de o processo ter sido encerrado no meio do pedal. */
    fun load(id: String, store: RideStore) { if (rideId != id) { points = store.track(id); rideId = id } }
    fun stopped() { fix = fix?.copy(speed = 0f) }
    fun clear() { points = emptyList(); rideId = null; fix = fix?.copy(bearing = null) }
}
