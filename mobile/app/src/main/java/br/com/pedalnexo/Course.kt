package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.util.UUID
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToLong
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** Ponto do percurso: onde, a quantos metros do início e em que segundo o melhor tempo passou ali. */
internal data class CoursePoint(val lat: Double, val lon: Double, val meters: Double, val second: Double)
internal data class Attempt(val rideId: String, val at: Long, val seconds: Long)

/**
 * Um caminho para repetir. O traçado não muda; os segundos são sempre os do melhor tempo.
 * O tempo corre do início ao fim, pausas incluídas: parar no meio não pode melhorar a marca.
 * [rideEnd] é o segundo em que o percurso foi fechado no pedal de origem, para ele não disputar consigo.
 */
internal data class Course(val id: String, val name: String, val rideId: String, val rideEnd: Long, val points: List<CoursePoint>, val attempts: List<Attempt>) {
    val meters get() = points.last().meters
    val best get() = points.last().second.roundToLong()

    fun secondAt(meters: Double): Double = between(points.binarySearchBy(meters) { it.meters }, { it.meters }, meters) { it.second }
    /** Onde o seu melhor tempo estaria depois de [second] segundos. */
    fun placeAt(second: Double): Pair<Double, Double> = points.binarySearchBy(second) { it.second }.let { i -> between(i, { it.second }, second) { it.lat } to between(i, { it.second }, second) { it.lon } }
    private fun between(found: Int, key: (CoursePoint) -> Double, at: Double, value: (CoursePoint) -> Double): Double {
        if (found >= 0) return value(points[found])
        val next = -found - 1
        if (next <= 0) return value(points.first())
        if (next >= points.size) return value(points.last())
        val a = points[next - 1]; val b = points[next]
        return value(a) + (value(b) - value(a)) * (at - key(a)) / (key(b) - key(a))
    }

    companion object {
        const val MIN_METERS = 300.0
        private const val CLOSE = 25.0
        fun distance(lat1: Double, lon1: Double, lat2: Double, lon2: Double) =
            hypot((lon2 - lon1) * cos(Math.toRadians((lat1 + lat2) / 2)), lat2 - lat1) * 111_195
        fun distance(a: TrackPoint, b: TrackPoint) = distance(a.lat, a.lon, b.lat, b.lon)
        fun length(points: List<TrackPoint>) = points.zipWithNext { a, b -> distance(a, b) }.sum()

        /** Índice em que o caminho volta ao começo, no ponto mais próximo dele. Ao vivo, só confirma quando já começou a se afastar. */
        fun closure(points: List<TrackPoint>, ended: Boolean): Int? {
            var meters = 0.0
            var best = -1
            for (i in 1 until points.size) {
                meters += distance(points[i - 1], points[i])
                if (meters < MIN_METERS) continue
                val near = distance(points[0], points[i])
                if (near <= CLOSE && (best < 0 || near < distance(points[0], points[best]))) best = i
                else if (best >= 0) return best
            }
            return if (ended && best >= 0) best else null
        }
        /** Nulo quando o caminho é curto demais para valer uma disputa. */
        fun of(name: String, rideId: String, rideStart: Long, points: List<TrackPoint>, id: String = UUID.randomUUID().toString()): Course? {
            if (points.size < 2 || length(points) < MIN_METERS) return null
            val from = points.first().second
            var meters = 0.0
            val out = mutableListOf(CoursePoint(points[0].lat, points[0].lon, 0.0, 0.0))
            var before = points[0]
            points.drop(1).forEachIndexed { i, p ->
                meters += distance(before, p); before = p
                val last = i == points.size - 2
                // Pontos muito juntos só pesam. O último entra sempre: é ele que marca a chegada.
                if (last && meters - out.last().meters < 1 && out.size > 1) out.removeAt(out.size - 1)
                if (last || meters - out.last().meters >= 8) out += CoursePoint(p.lat, p.lon, meters, (p.second - from).toDouble())
            }
            val seconds = points.last().second - from
            if (seconds <= 0) return null
            return Course(id, name, rideId, points.last().second, out, listOf(Attempt(rideId, rideStart + from * 1000, seconds)))
        }
        /** Um pedal inteiro vira percurso. Se ele volta ao começo, vale a primeira volta: cinco voltas no parque são um percurso de uma. */
        fun ofRide(name: String, ride: RideSummary, points: List<TrackPoint>): Course? =
            of(name, ride.id, ride.startedAt, closure(points, true)?.let { points.subList(0, it + 1) } ?: points)
    }
}

internal data class Lap(val course: Course, val seconds: Long, val previous: Long, val second: Long) { val record get() = seconds < previous }

/** Acompanha um percurso ponto a ponto: percebe a passagem pelo início, segue, e dá a diferença para o melhor tempo. */
internal class Chase(course: Course) {
    var course = course; private set
    var progress = 0.0; private set
    /** Segundos em relação ao melhor tempo no mesmo lugar. Negativo é à frente. */
    var delta = 0.0; private set
    var elapsed = 0.0; private set
    private var start: Double? = null
    private var moved = 0.0
    private var away = 0.0
    private var last: TrackPoint? = null
    private val log = mutableListOf<Pair<Double, Double>>()
    val running get() = start != null && progress >= 30

    fun feed(p: TrackPoint): Lap? {
        val step = last?.let { Course.distance(it, p) } ?: 0.0
        last = p
        if (start == null) { begin(p); return null }
        moved += step
        val (at, far) = project(p, progress - 10, progress + step * 2 + 60, progress + step)
        if (far <= OFF) { progress = max(progress, at); away = 0.0 } else away += max(step, 1.0)
        // Ainda na largada: o tempo começa quando a pessoa sai, não quando chega perto.
        if (progress < 15) { start = null; begin(p); return null }
        // Saiu do caminho, ou está nele no sentido contrário.
        if (away > 80 || (moved > 80 && progress < moved * .5)) { start = null; begin(p); return null }
        elapsed = p.second - start!!
        delta = elapsed - course.secondAt(progress)
        if (log.isEmpty() || progress > log.last().first) log += progress to elapsed
        if (progress < course.meters - 15) return null
        // Chegada: os últimos metros, se faltarem, contam no ritmo de referência.
        val exact = elapsed + course.points.last().second - course.secondAt(progress)
        val done = Lap(course, exact.roundToLong(), course.best, p.second)
        if (done.record && done.seconds > 0) course = course.copy(points = retimed(exact))
        start = null
        begin(p)
        return done.takeIf { it.seconds > 0 }
    }
    private fun begin(p: TrackPoint): Boolean {
        progress = 0.0; moved = 0.0; away = 0.0; delta = 0.0; elapsed = 0.0; log.clear()
        val first = course.points.first()
        if (Course.distance(p.lat, p.lon, first.lat, first.lon) > 25) return false
        progress = project(p, 0.0, 60.0, 0.0).first
        start = p.second - course.secondAt(progress)
        return true
    }
    /** Lugar do percurso mais próximo, só na janela à frente: num vai e volta, a mesma rua existe duas vezes. */
    private fun project(p: TrackPoint, from: Double, to: Double, expected: Double): Pair<Double, Double> {
        val scale = cos(Math.toRadians(p.lat))
        var bestCost = Double.MAX_VALUE
        var best = progress to Double.MAX_VALUE
        var i = course.points.binarySearchBy(max(from, 0.0)) { it.meters }.let { if (it >= 0) it else max(0, -it - 2) }
        while (i < course.points.size - 1 && course.points[i].meters <= to) {
            val a = course.points[i]; val b = course.points[i + 1]
            val ax = (a.lon - p.lon) * scale * 111_195; val ay = (a.lat - p.lat) * 111_195
            val bx = (b.lon - p.lon) * scale * 111_195; val by = (b.lat - p.lat) * 111_195
            val size = (bx - ax) * (bx - ax) + (by - ay) * (by - ay)
            val t = if (size == 0.0) 0.0 else (-(ax * (bx - ax) + ay * (by - ay)) / size).coerceIn(0.0, 1.0)
            val far = hypot(ax + (bx - ax) * t, ay + (by - ay) * t)
            val at = a.meters + (b.meters - a.meters) * t
            val cost = far + abs(at - expected) * .1
            if (cost < bestCost) { bestCost = cost; best = at to far }
            i++
        }
        return best
    }
    /** O novo melhor tempo passa a valer em cada ponto do traçado, sempre crescente. */
    private fun retimed(total: Double): List<CoursePoint> {
        val marks = listOf(0.0 to 0.0) + log.filter { it.first > 0 && it.first < course.meters && it.second > 0 && it.second < total } + (course.meters to total)
        var k = 0
        return course.points.map { p ->
            while (k < marks.size - 2 && marks[k + 1].first < p.meters) k++
            val (m0, s0) = marks[k]; val (m1, s1) = marks[k + 1]
            p.copy(second = if (m1 > m0) s0 + (s1 - s0) * ((p.meters - m0) / (m1 - m0)).coerceIn(0.0, 1.0) else s1)
        }
    }
    private companion object { const val OFF = 35.0 }
}

/** Todos os percursos ao mesmo tempo, durante um pedal. Repassar os pontos desde o começo dá sempre o mesmo resultado. */
internal class Hunt(courses: List<Course>, private val rideId: String?) {
    val chases = courses.map { Chase(it) }
    val laps = mutableListOf<Lap>()
    private var fed = 0
    /** O percurso em disputa mais adiantado, se houver. */
    val leader get() = chases.filter { it.running }.maxByOrNull { it.progress }
    fun feed(points: List<TrackPoint>): Hunt {
        while (fed < points.size) {
            val p = points[fed++]
            for (c in chases) if (c.course.rideId != rideId || p.second >= c.course.rideEnd) c.feed(p)?.let { laps += it }
        }
        return this
    }
    /** Percursos que mudaram, com as passagens deste pedal anotadas. */
    fun settle(rideStart: Long): List<Course> = chases.mapNotNull { c ->
        val mine = laps.filter { it.course.id == c.course.id }
        if (mine.isEmpty()) null else c.course.copy(attempts = c.course.attempts + mine.map { Attempt(rideId ?: "", rideStart + (it.second - it.seconds) * 1000, it.seconds) })
    }
}

/** O que um pedal fez nos percursos, comparado só com o que veio antes. */
internal data class Medal(val text: String, val record: Boolean, val seconds: Long)
internal fun medals(rideId: String, courses: List<Course>): List<Medal> = courses.mapNotNull { c ->
    val first = c.attempts.indexOfFirst { it.rideId == rideId }
    if (first < 0) return@mapNotNull null
    val own = c.attempts.filter { it.rideId == rideId }.minOf { it.seconds }
    val before = c.attempts.take(first).minOfOrNull { it.seconds } ?: c.attempts.first().seconds.takeIf { own < it }
    when {
        before == null -> Medal("${c.name}: tempo a bater ${stopwatch(own)}", false, own)
        own < before -> Medal("${c.name} em ${stopwatch(own)}, recorde por ${gap(before - own)}", true, own)
        own == before -> Medal("${c.name} em ${stopwatch(own)}, igualou o recorde", false, own)
        else -> Medal("${c.name} em ${stopwatch(own)}, a ${gap(own - before)} do recorde", false, own)
    }
}
internal fun gap(seconds: Long): String = if (seconds < 60) "$seconds s" else stopwatch(seconds)

/** Um arquivo por percurso, na pasta de quem está na conta. Fica só no aparelho. */
internal class CourseStore(private val dir: File) {
    fun load(): List<Course> = (dir.listFiles { f -> f.name.endsWith(".json") } ?: emptyArray()).mapNotNull { f ->
        try { read(JSONObject(f.readText())) } catch (_: IOException) { null } catch (_: JSONException) { null }
    }.sortedByDescending { c -> c.attempts.maxOf { it.at } }
    fun save(c: Course): Boolean = try {
        UUID.fromString(c.id)
        dir.mkdirs()
        val json = JSONObject().put("versao", 1).put("id", c.id).put("nome", c.name).put("pedal", c.rideId).put("fim", c.rideEnd)
            .put("pontos", JSONArray(c.points.map { JSONArray(listOf(it.lat, it.lon, it.meters, it.second)) }))
            .put("tempos", JSONArray(c.attempts.map { JSONObject().put("pedal", it.rideId).put("em", it.at).put("segundos", it.seconds) }))
        val temporary = File(dir, "${c.id}.tmp")
        temporary.outputStream().use { it.write(json.toString().toByteArray()); it.fd.sync() }
        temporary.renameTo(File(dir, "${c.id}.json"))
    } catch (_: IOException) { false } catch (_: IllegalArgumentException) { false }
    fun remove(id: String): Boolean = try { UUID.fromString(id); File(dir, "$id.json").delete() } catch (_: IllegalArgumentException) { false }
    private fun read(j: JSONObject): Course? {
        val p = j.getJSONArray("pontos"); val t = j.getJSONArray("tempos")
        if (p.length() < 2 || t.length() < 1) return null
        return Course(j.getString("id"), j.getString("nome"), j.getString("pedal"), j.getLong("fim"),
            List(p.length()) { i -> p.getJSONArray(i).let { CoursePoint(it.getDouble(0), it.getDouble(1), it.getDouble(2), it.getDouble(3)) } },
            List(t.length()) { i -> t.getJSONObject(i).let { Attempt(it.getString("pedal"), it.getLong("em"), it.getLong("segundos")) } })
    }
}
