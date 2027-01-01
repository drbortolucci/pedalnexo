package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.net.URLDecoder
import java.net.URLEncoder
import java.time.DateTimeException
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.UUID
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** O que dá para desafiar. Velocidade fica de fora: incentivaria risco na rua. */
internal enum class Aim(val code: String, val title: String, val unit: String, val max: Int, val step: Int, val start: Int) {
    DISTANCE("km", "Distância", "km", 2000, 10, 100), DAYS("dias", "Dias pedalando", "dias", 366, 1, 8), HOURS("horas", "Tempo pedalando", "horas", 300, 1, 10)
}
/** Placar que um amigo mandou. É a palavra dele: não passa por servidor. */
internal data class Score(val name: String, val done: Double, val at: Long)
/** Um desafio entre amigos. O convite leva tudo, então cada aparelho faz a própria conta, sem servidor e sem conta. */
internal data class Dare(val id: String, val name: String, val by: String, val aim: Aim, val target: Int, val from: LocalDate, val to: LocalDate, val me: String = "", val scores: List<Score> = emptyList()) {
    fun done(rides: List<RideSummary>, now: Long): Double {
        val mine = rides.distinctBy { it.id }.filter { it.startedAt <= now && it.meters > 0 && day(it.startedAt) in from..to }
        return when (aim) {
            Aim.DISTANCE -> Math.floor(mine.sumOf { it.meters } / 100) / 10
            Aim.DAYS -> mine.filter { it.meters >= 1000 }.map { day(it.startedAt) }.distinct().size.toDouble()
            Aim.HOURS -> Math.floor(mine.sumOf { it.seconds } / 360.0) / 10
        }
    }
    fun goal() = "$target ${if (target == 1) aim.unit.dropLast(1).ifEmpty { aim.unit }.let { if (aim == Aim.DISTANCE) "km" else it } else aim.unit}"
    fun dates(): String { val f = DateTimeFormatter.ofPattern("d MMM", PT_BR); return "${f.format(from)} a ${f.format(to)}".replace(".", "") }
    fun status(done: Double, now: Long): String {
        val today = day(now)
        val left = target - done
        val days = ChronoUnit.DAYS.between(today, to) + 1
        return when {
            left <= 0 -> "Desafio cumprido"
            today < from -> "Começa em ${ChronoUnit.DAYS.between(today, from)} ${if (ChronoUnit.DAYS.between(today, from) == 1L) "dia" else "dias"}"
            today > to -> "Terminou. Faltaram ${amount(left)}"
            days == 1L -> "Último dia. Faltam ${amount(left)}"
            else -> "Faltam ${amount(left)} em $days dias"
        }
    }
    fun amount(v: Double) = "${number(v)} ${aim.unit}"
    fun number(v: Double): String = if (aim == Aim.DAYS) v.toInt().toString() else String.format(PT_BR, if (v % 1.0 == 0.0) "%.0f" else "%.1f", v)
    /** Depois do # nada é enviado ao site quando alguém abre o endereço: nome e placar ficam entre os amigos. */
    fun link(score: Score? = null): String {
        val parts = mutableListOf("v" to "1", "id" to id, "t" to aim.code, "m" to target.toString(), "i" to from.toString(), "f" to to.toString(), "n" to name, "c" to by)
        if (score != null) parts += listOf("p" to score.name, "s" to score.done.toString(), "e" to (score.at / 1000).toString())
        return SITE + parts.joinToString("&") { (k, v) -> k + "=" + URLEncoder.encode(v, "UTF-8") }
    }
    /** O placar mais novo de cada amigo vale. */
    fun with(score: Score): Dare {
        val old = scores.firstOrNull { it.name.equals(score.name, true) }
        return if (old != null && old.at >= score.at) this else copy(scores = (scores.filterNot { it === old } + score).takeLast(50))
    }

    companion object {
        const val SITE = "https://pedalnexo.com.br/desafio#"
        private val ZONE = ZoneId.of("America/Sao_Paulo")
        fun day(ms: Long): LocalDate = Instant.ofEpochMilli(ms).atZone(ZONE).toLocalDate()
        /** Texto de convite vem de fora: sem controle, sem inversão de escrita, tamanho limitado. */
        fun clean(s: String, max: Int = 40) = s.replace(Regex("[\\p{C}\\s]+"), " ").trim().take(max)
        fun of(id: String, name: String, by: String, aim: Aim, target: Int, from: LocalDate, to: LocalDate): Dare? {
            val length = ChronoUnit.DAYS.between(from, to) + 1
            val title = clean(name)
            return if (title.isEmpty() || length !in 1..366 || from.year !in 2026..2100 || target !in 1..aim.max || (aim == Aim.DAYS && target > length)) null
                else try { Dare(UUID.fromString(id).toString(), title, clean(by, 24), aim, target, from, to) } catch (_: IllegalArgumentException) { null }
        }
        /** Acha um convite num endereço ou no meio de uma mensagem colada. */
        fun parse(text: String): Pair<Dare, Score?>? {
            val data = Regex("(?:https?://(?:www\\.)?pedalnexo\\.com\\.br/desafio/?|pedalnexo://desafio/?)[#?](\\S{1,1500})").find(text)?.groupValues?.get(1) ?: return null
            return try {
                val m = data.split("&").mapNotNull { p -> val i = p.indexOf('='); if (i < 1) null else p.substring(0, i) to URLDecoder.decode(p.substring(i + 1), "UTF-8") }.toMap()
                if (m["v"] != "1") return null
                val dare = of(m["id"] ?: "", m["n"] ?: "", m["c"] ?: "", Aim.entries.first { it.code == m["t"] }, m["m"]!!.toInt(), LocalDate.parse(m["i"]), LocalDate.parse(m["f"])) ?: return null
                val who = clean(m["p"] ?: "", 24)
                val done = m["s"]?.toDoubleOrNull()
                val at = m["e"]?.toLongOrNull()
                dare to if (who.isEmpty() || done == null || !done.isFinite() || done !in 0.0..100_000.0 || at == null || at !in 0..4_102_444_800) null else Score(who, done, at * 1000)
            } catch (_: IllegalArgumentException) { null } catch (_: DateTimeException) { null } catch (_: NullPointerException) { null } catch (_: NoSuchElementException) { null }
        }
    }
}

internal class DareStore(private val dir: File) {
    fun load(): List<Dare> = (dir.listFiles { f -> f.name.endsWith(".json") } ?: emptyArray()).mapNotNull { f ->
        try {
            val j = JSONObject(f.readText())
            val (dare, _) = Dare.parse(j.getString("convite")) ?: return@mapNotNull null
            val s = j.optJSONArray("placar") ?: JSONArray()
            dare.copy(me = j.optString("eu"), scores = List(s.length()) { i -> s.getJSONObject(i).let { Score(it.getString("nome"), it.getDouble("feito"), it.getLong("em")) } })
        } catch (_: IOException) { null } catch (_: JSONException) { null }
    }.sortedWith(compareBy({ it.to }, { it.id }))
    fun save(d: Dare): Boolean = try {
        UUID.fromString(d.id)
        dir.mkdirs()
        val json = JSONObject().put("versao", 1).put("convite", d.link()).put("eu", d.me)
            .put("placar", JSONArray(d.scores.map { JSONObject().put("nome", it.name).put("feito", it.done).put("em", it.at) }))
        val temporary = File(dir, "${d.id}.tmp")
        temporary.outputStream().use { it.write(json.toString().toByteArray()); it.fd.sync() }
        temporary.renameTo(File(dir, "${d.id}.json"))
    } catch (_: IOException) { false } catch (_: IllegalArgumentException) { false }
    fun remove(id: String): Boolean = try { UUID.fromString(id); File(dir, "$id.json").delete() } catch (_: IllegalArgumentException) { false }
}
