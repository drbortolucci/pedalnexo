package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.time.Instant
import java.util.Locale
import java.util.UUID

internal data class TrackPoint(val lat: Double, val lon: Double, val second: Long, val speed: Float,
    val altitude: Double? = null, val segment: Int = 0)
internal data class RideSummary(val id: String, val startedAt: Long, val seconds: Long, val meters: Double,
    val bikeId: String? = null, val topMs: Double = 0.0) {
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
            if ("\"excluida\":true" in head) return@mapNotNull null
            fun field(name: String) = Regex("\"$name\":\"?([^\",}]+)").find(head)?.groupValues?.get(1)
            RideSummary(field("id")!!, Instant.parse(field("inicio")!!).toEpochMilli(),
                field("duracao_s")!!.toLong(), field("distancia_m")!!.toDouble(), field("bicicleta_id")?.takeIf(::valid),
                field("vel_max_ms")?.toDoubleOrNull() ?: 0.0)
        } catch (_: Exception) { null }
    }.sortedByDescending { it.startedAt }

    /** Pedaladas prontas para enviar, com a versão que cada arquivo tem agora. */
    fun payloads(): List<Payload> = (dir.listFiles { f -> f.name.endsWith(".json") } ?: emptyArray()).mapNotNull { file ->
        try {
            val json = file.readText()
            val version = Regex("\"atualizado_em\":\"([^\"]+)").find(json.substringBefore("\"trajeto\""))?.groupValues?.get(1) ?: return@mapNotNull null
            org.json.JSONObject(json)
            Payload(file.name.removeSuffix(".json"), version, instant(version), json)
        } catch (_: IOException) { null } catch (_: org.json.JSONException) { null } catch (_: java.time.DateTimeException) { null }
    }
    /** Apaga o pedal. Com conta fica uma marca sem percurso nem distância, que apaga também lá e some depois de enviada. */
    fun erase(id: String, account: Boolean, now: Long): Boolean {
        if (!valid(id)) return false
        if (!account) { delete(id); return !File(dir, "$id.json").exists() }
        return try {
            val head = File(dir, "$id.json").readText().substringBefore("\"trajeto\"")
            fun field(name: String) = Regex("\"$name\":\"?([^\",}]+)").find(head)!!.groupValues[1]
            write(id, "{\"versao\":1,\"id\":\"$id\",\"origem\":\"${field("origem")}\",\"bicicleta_id\":null,\"inicio\":\"${field("inicio")}\",\"fim\":\"${field("fim")}\"," +
                "\"duracao_s\":${field("duracao_s")},\"distancia_m\":0,\"excluida\":true,\"atualizado_em\":\"${Instant.ofEpochMilli(now)}\",\"trajeto\":null}") && (File(dir, "$id.csv").delete() || !File(dir, "$id.csv").exists())
        } catch (_: IOException) { false } catch (_: NullPointerException) { false }
    }
    fun delete(id: String) { if (valid(id)) listOf("json", "csv").forEach { File(dir, "$id.$it").delete() } }

    /** Grava uma pedalada vinda da conta e devolve a versão. O trajeto recebido só substitui o daqui se este não existir: o daqui tem altitude e velocidade. */
    fun receive(row: org.json.JSONObject): String? = try {
        val id = row.getString("id")
        val bike = if (row.isNull("bicicleta_id")) null else row.getString("bicicleta_id")
        val version = Instant.ofEpochMilli(instant(row.getString("atualizado_em"))).toString()
        val path = row.optJSONArray("trajeto") ?: org.json.JSONArray()
        if (!valid(id) || (bike != null && !valid(bike))) null else {
            val json = String.format(Locale.ROOT, "{\"versao\":1,\"id\":\"%s\",\"origem\":\"%s\",\"bicicleta_id\":%s,\"inicio\":\"%s\",\"fim\":\"%s\"," +
                "\"duracao_s\":%d,\"distancia_m\":%.1f,\"vel_max_ms\":%.2f,\"atualizado_em\":\"%s\",\"trajeto\":%s}", id, if (row.optString("origem") == "web") "web" else "android",
                bike?.let { "\"$it\"" } ?: "null", Instant.ofEpochMilli(instant(row.getString("inicio"))), Instant.ofEpochMilli(instant(row.getString("fim"))), row.getLong("duracao_s"),
                row.getDouble("distancia_m"), row.optDouble("vel_max_ms", 0.0).let { if (it.isFinite()) it else 0.0 }, version, path)
            val csv = File(dir, "$id.csv")
            if (!csv.exists() && path.length() > 0) {
                dir.mkdirs()
                var segment = 0
                var before = 0L
                csv.writeText((0 until path.length()).joinToString("") { i ->
                    val p = path.getJSONArray(i)
                    val second = p.getLong(2)
                    // O contrato não marca pausas: mais de um minuto sem ponto vira um vão.
                    if (i > 0 && second - before > 60) segment++
                    before = second
                    String.format(Locale.ROOT, "%.6f,%.6f,%d,0.00,,%d;\n", p.getDouble(0), p.getDouble(1), second, segment)
                })
            }
            if (write(id, json)) version else null
        }
    } catch (_: IOException) { null } catch (_: org.json.JSONException) { null } catch (_: java.time.DateTimeException) { null }

    private fun valid(id: String) = try { UUID.fromString(id).toString() == id } catch (_: IllegalArgumentException) { false }

    internal class Payload(val id: String, val version: String, val updatedAt: Long, val json: String)

    companion object {
        fun instant(s: String): Long = java.time.OffsetDateTime.parse(s).toInstant().toEpochMilli()
        const val MAX_POINTS = 5000
        fun thin(points: List<TrackPoint>, max: Int = MAX_POINTS): List<TrackPoint> =
            if (points.size <= max) points
            else List(max) { points[(it.toLong() * (points.size - 1) / (max - 1)).toInt()] }
    }
}
