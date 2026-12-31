package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.time.Instant
import java.util.Locale
import java.util.UUID

internal data class TrackPoint(val lat: Double, val lon: Double, val second: Long, val speed: Float,
    val altitude: Double? = null, val segment: Int = 0)
internal data class RideSummary(val id: String, val startedAt: Long, val seconds: Long, val meters: Double,
    val bikeId: String? = null) {
    val averageKmh: Double get() = if (seconds > 0) meters / seconds * 3.6 else 0.0
}
internal fun formatDuration(seconds: Long): String =
    if (seconds >= 3600) "%dh%02d".format(seconds / 3600, seconds / 60 % 60) else "%d min %02d s".format(seconds / 60, seconds % 60)

/**
 * Rides on this device. While riding, each fix is appended to `<id>.csv`, so a killed process loses at most the last line.
 * Finishing writes `<id>.json`, the exact v1 payload of `sincronizar_pedaladas` (docs/SINCRONIZACAO.md), ready to upload.
 */
internal class RideStore(private val dir: File) {
    fun append(id: String, point: TrackPoint): Boolean {
        if (!valid(id) || !point.lat.isFinite() || !point.lon.isFinite() || !point.speed.isFinite()) return false
        return try {
            dir.mkdirs()
            File(dir, "$id.csv").appendText(
                String.format(Locale.ROOT, "%.6f,%.6f,%d,%.2f,%s,%d;\n", point.lat, point.lon, point.second, point.speed,
                    point.altitude?.takeIf { it.isFinite() }?.let { String.format(Locale.ROOT, "%.1f", it) } ?: "", point.segment))
            true
        } catch (_: IOException) { false }
    }

    /** A line without the closing `;` was cut by a crash and is skipped. */
    fun track(id: String): List<TrackPoint> {
        val file = File(dir, "$id.csv")
        if (!valid(id) || !file.exists()) return emptyList()
        return file.readLines().filter { it.endsWith(";") }.mapNotNull { line ->
            val f = line.dropLast(1).split(",")
            val lat = f.getOrNull(0)?.toDoubleOrNull()
            val lon = f.getOrNull(1)?.toDoubleOrNull()
            val second = f.getOrNull(2)?.toLongOrNull()
            val speed = f.getOrNull(3)?.toFloatOrNull()
            if (lat == null || lon == null || second == null || speed == null) null else
                TrackPoint(lat, lon, second, speed, f.getOrNull(4)?.toDoubleOrNull(), f.getOrNull(5)?.toIntOrNull() ?: 0)
        }
    }

    fun finish(id: String, startedAt: Long, endedAt: Long, meters: Double, updatedAt: Long = endedAt,
        activeSeconds: Long = (endedAt - startedAt) / 1000, bikeId: String? = null): Boolean {
        if (!valid(id) || (bikeId != null && !valid(bikeId)) || !meters.isFinite() || meters < 0) return false
        return try {
            // Paused time does not count, and the server refuses a duration longer than the period.
            val seconds = activeSeconds.coerceIn(0, maxOf(0, (endedAt - startedAt) / 1000))
            val points = track(id)
            val top = points.maxOfOrNull { it.speed }?.coerceIn(0f, 35f) ?: 0f
            val path = thin(points).joinToString(",") { String.format(Locale.ROOT, "[%.6f,%.6f,%d]", it.lat, it.lon, it.second) }
            val json = String.format(Locale.ROOT,
                "{\"versao\":1,\"id\":\"%s\",\"origem\":\"android\",\"bicicleta_id\":%s,\"inicio\":\"%s\",\"fim\":\"%s\"," +
                    "\"duracao_s\":%d,\"distancia_m\":%.1f,\"vel_max_ms\":%.2f,\"atualizado_em\":\"%s\",\"trajeto\":[%s]}",
                id, bikeId?.let { "\"$it\"" } ?: "null", Instant.ofEpochMilli(startedAt), Instant.ofEpochMilli(maxOf(startedAt, endedAt)),
                seconds, meters, top, Instant.ofEpochMilli(maxOf(startedAt, updatedAt)), path)
            write(id, json)
        } catch (_: IOException) { false }
    }
    private fun write(id: String, json: String): Boolean {
        dir.mkdirs()
        val temporary = File(dir, "$id.tmp")
        temporary.outputStream().use { it.write(json.toByteArray()); it.fd.sync() }
        return temporary.renameTo(File(dir, "$id.json"))
    }

    /** Troca a bike de um pedal terminado. Vira uma versão nova, para a conta aceitar a mudança. */
    fun setBike(id: String, bikeId: String?, now: Long): Boolean {
        if (!valid(id) || (bikeId != null && !valid(bikeId))) return false
        return try {
            val text = File(dir, "$id.json").readText()
            val cut = text.indexOf("\"trajeto\"")
            if (cut < 0) return false
            val head = text.substring(0, cut)
                .replace(Regex("\"bicicleta_id\":(null|\"[^\"]*\")"), "\"bicicleta_id\":" + (bikeId?.let { "\"$it\"" } ?: "null"))
                .replace(Regex("\"atualizado_em\":\"[^\"]*\""), "\"atualizado_em\":\"${Instant.ofEpochMilli(now)}\"")
            write(id, head + text.substring(cut))
        } catch (_: IOException) { false }
    }

    /** Newest first. An unreadable file is left out of the list, never deleted. */
    fun finished(): List<RideSummary> = (dir.listFiles { f -> f.name.endsWith(".json") } ?: emptyArray()).mapNotNull { file ->
        try {
            val head = file.readText().substringBefore("\"trajeto\"")
            fun field(name: String) = Regex("\"$name\":\"?([^\",}]+)").find(head)?.groupValues?.get(1)
            RideSummary(field("id")!!, Instant.parse(field("inicio")!!).toEpochMilli(),
                field("duracao_s")!!.toLong(), field("distancia_m")!!.toDouble(), field("bicicleta_id")?.takeIf(::valid))
        } catch (_: Exception) { null }
    }.sortedByDescending { it.startedAt }

    private fun valid(id: String) = try { UUID.fromString(id).toString() == id } catch (_: IllegalArgumentException) { false }

    companion object {
        const val MAX_POINTS = 5000
        fun thin(points: List<TrackPoint>, max: Int = MAX_POINTS): List<TrackPoint> =
            if (points.size <= max) points
            else List(max) { points[(it.toLong() * (points.size - 1) / (max - 1)).toInt()] }
    }
}
