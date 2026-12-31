package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.time.Instant
import java.util.UUID
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal data class Care(val id: String, val name: String, val everyKm: Int, val tip: String)
/** Mesmos cuidados e intervalos do site (REVISOES em lib/calculos.ts). */
internal val CARES = listOf(
    Care("corrente-lub", "Limpar e lubrificar a corrente", 200, "Antes disso se pegou chuva ou lama."),
    Care("corrente-med", "Medir o desgaste da corrente", 500, "Com um medidor de corrente, leva um minuto."),
    Care("freios", "Conferir pastilhas e cabos", 1000, "Pastilha fina demais estraga o disco."),
    Care("revisao", "Revisão geral na oficina", 2500, "Centragem das rodas, folgas e apertos."),
    Care("rolamentos", "Rolamentos, cubos e movimento central", 5000, "Antes se houver ruído ou folga."))
internal data class CareState(val care: Care, val left: Double) {
    val due: Boolean get() = left <= 0
    val near: Boolean get() = !due && left <= care.everyKm * 0.2
}
internal val BIKE_TYPES = listOf("MTB", "Speed", "Gravel", "Urbana", "Elétrica", "Infantil")

/** Uma bike no formato de `bicicletas.dados` do site. O JSON original é mantido: campo que o app não conhece volta intacto. */
internal class Bike(private val json: JSONObject) {
    val id: String get() = json.getString("id")
    val name: String get() = json.optString("nome")
    val type: String get() = json.optString("tipo")
    val serial: String get() = json.optString("serie")
    val km: Double get() = json.optDouble("km", 0.0).let { if (it.isFinite() && it >= 0) it else 0.0 }
    val updatedAt: String get() = json.optString("em")
    /** Versão da foto, vazia quando não há. O arquivo viaja à parte: aqui vai só a data dela. */
    val photoAt: String get() = json.optString("fotoEm")
    /** Quando o odômetro foi lido. Sem leitura conhecida, nenhuma pedalada soma (igual a kmAtual no site). */
    val readAt: Long get() = millis(json.optString("kmEm")) ?: millis(updatedAt) ?: Long.MAX_VALUE
    val history: List<Triple<String, Double, String>> get() = (json.optJSONArray("historico") ?: JSONArray()).let { a ->
        (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { Triple(it.optString("quando"), it.optDouble("km", 0.0), it.optString("o")) } }

    /** Leitura do odômetro mais as pedaladas desta bike iniciadas depois dela. Conta, não soma gravada. */
    fun kmNow(rides: List<RideSummary>): Double {
        val meters = rides.distinctBy { it.id }.filter { it.bikeId == id && it.startedAt >= readAt && it.meters > 0 }.sumOf { it.meters }
        return Math.round((km + meters / 1000) * 10) / 10.0
    }
    fun cares(kmNow: Double): List<CareState> {
        val done = json.optJSONObject("feitas") ?: JSONObject()
        return CARES.map { CareState(it, done.optDouble(it.id, 0.0).let { d -> if (d.isFinite()) d else 0.0 } + it.everyKm - kmNow) }.sortedBy { it.left }
    }
    private fun edit(now: Long, change: JSONObject.() -> Unit) = Bike(JSONObject(json.toString()).apply {
        if (!has("kmEm")) put("kmEm", updatedAt)
        change(); put("em", stamp(now))
    })
    fun withKm(value: Double, now: Long) = edit(now) { put("km", value); put("kmEm", stamp(now)) }
    fun withDetails(name: String, type: String, serial: String, now: Long) = edit(now) { put("nome", name.trim().take(60)); put("tipo", type); put("serie", serial.trim().take(60)) }
    fun withPhoto(exists: Boolean, now: Long) = edit(now) { put("fotoEm", if (exists) stamp(now) else "") }
    fun withCareDone(care: Care, kmNow: Double, now: Long) = edit(now) {
        put("feitas", (optJSONObject("feitas") ?: JSONObject()).put(care.id, kmNow))
        val old = optJSONArray("historico") ?: JSONArray()
        put("historico", JSONArray().put(JSONObject().put("quando", stamp(now)).put("km", kmNow).put("o", care.name)).also { new ->
            for (i in 0 until minOf(old.length(), 199)) new.put(old.get(i)) })
    }
    fun toJson() = JSONObject(json.toString())

    companion object {
        /** Milissegundos sempre presentes, como no site: as versões são comparadas como texto. */
        fun stamp(ms: Long): String = java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'").withZone(java.time.ZoneOffset.UTC).format(Instant.ofEpochMilli(ms))
        private fun millis(s: String) = try { java.time.OffsetDateTime.parse(s).toInstant().toEpochMilli() } catch (_: java.time.DateTimeException) { null }
        /** Bike que já rodou conta a partir de agora: não sabemos quando foi a última revisão. */
        fun create(name: String, type: String, km: Double, serial: String, now: Long, id: String = UUID.randomUUID().toString()) = Bike(JSONObject()
            .put("id", id).put("nome", name.trim().take(60)).put("tipo", type).put("km", km).put("kmEm", stamp(now)).put("serie", serial.trim().take(60))
            .put("feitas", JSONObject().apply { CARES.forEach { put(it.id, km) } }).put("historico", JSONArray()).put("em", stamp(now)))
        fun parse(o: JSONObject?): Bike? = try {
            if (o == null || UUID.fromString(o.getString("id")).toString() != o.getString("id")) null else Bike(o)
        } catch (_: JSONException) { null } catch (_: IllegalArgumentException) { null }
    }
}

/** Garagem deste aparelho: um arquivo com as bikes e uma foto por bike. */
internal class GarageStore(private val dir: File) {
    private val file = File(dir, "garagem.json")
    fun load(): List<Bike> = try {
        val a = JSONArray(file.readText())
        (0 until a.length()).mapNotNull { Bike.parse(a.optJSONObject(it)) }
    } catch (_: IOException) { emptyList() } catch (_: JSONException) { emptyList() }

    fun save(bikes: List<Bike>): Boolean = try {
        dir.mkdirs()
        val temporary = File(dir, "garagem.tmp")
        temporary.outputStream().use { out -> out.write(JSONArray(bikes.map { it.toJson() }).toString().toByteArray()); out.fd.sync() }
        temporary.renameTo(file)
    } catch (_: IOException) { false }

    @Synchronized fun putIfNewer(bike: Bike): Boolean { val mine = load().firstOrNull { it.id == bike.id }; return (mine == null || bike.updatedAt > mine.updatedAt) && put(bike) != null }
    @Synchronized fun put(bike: Bike): List<Bike>? { val all = load(); val list = if (all.any { it.id == bike.id }) all.map { if (it.id == bike.id) bike else it } else all + bike; return if (save(list)) list else null }
    @Synchronized fun remove(id: String): List<Bike>? { val list = load().filter { it.id != id }; return if (save(list)) list.also { clearPhoto(id) } else null }
    fun photo(id: String) = File(dir, "$id.jpg")
    private fun photoMark(id: String) = File(dir, "$id.foto")
    /** Versão do arquivo que está neste aparelho. */
    fun photoVersion(id: String): String = try { if (photo(id).exists()) photoMark(id).readText() else "" } catch (_: IOException) { "" }
    @Synchronized fun setPhoto(id: String, version: String, write: (File) -> Boolean): Boolean = try {
        dir.mkdirs()
        val temporary = File(dir, "$id.novo.tmp")
        // A marca sai antes e volta depois: uma queda no meio deixa a foto sem versão, nunca com a versão errada.
        if (!write(temporary)) false else { photoMark(id).delete(); temporary.renameTo(photo(id)) && photoMark(id).let { it.writeText(version); true } }
    } catch (_: IOException) { false }
    @Synchronized fun clearPhoto(id: String) { photoMark(id).delete(); photo(id).delete() }
}

internal data class NextCare(val bike: Bike, val state: CareState)
internal fun mostUrgent(bikes: List<Bike>, rides: List<RideSummary>): NextCare? =
    bikes.map { NextCare(it, it.cares(it.kmNow(rides)).first()) }.minByOrNull { it.state.left }
internal fun careText(left: Double): String = when {
    Math.round(left) == 0L -> "Fazer agora"
    left < 0 -> "Passou ${String.format(PT_BR, "%,.0f", -left)} km"
    else -> "Em ${String.format(PT_BR, "%,.0f", left)} km"
}
