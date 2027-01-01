package br.com.pedalnexo

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.graphics.Typeface
import android.util.LruCache
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import java.io.IOException
import java.time.Instant
import java.time.ZoneId
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** O céu do cartaz e as cores do painel, pela hora em que o pedal começou. */
internal enum class Moment(val title: String, val sky: List<Long>, val sun: Long, val far: Long, val mid: Long, val front: Long, val line: Long, val top: Long, val night: Boolean = false) {
    DAWN("Pedal do amanhecer", listOf(0xFF31497C, 0xFFE98A7A, 0xFFFFD29A), 0xFFFFF1C9, 0xFFC96F6C, 0xFF8A4A63, 0xFF33264A, 0xFFFFFAF0, 0xFFFFFFFF),
    MORNING("Pedal da manhã", listOf(0xFF4FA3B8, 0xFFA9D8CF, 0xFFF7EFC8), 0xFFFFFFFF, 0xFF6FB0A3, 0xFF2F7F74, 0xFF0C4A45, 0xFFB5302B, 0xFF0A3330),
    NOON("Pedal do meio-dia", listOf(0xFFF6C516, 0xFFF9D95A, 0xFFFDF0B8), 0xFFFFFFFF, 0xFF7FAE5B, 0xFF2F7D4F, 0xFF0A4A33, 0xFFB5302B, 0xFF0A4A33),
    AFTERNOON("Pedal da tarde", listOf(0xFFE2702F, 0xFFF3A63F, 0xFFFBDC8C), 0xFFFFF6D8, 0xFFC4572F, 0xFF8C3430, 0xFF3B1F2A, 0xFFFFFFFF, 0xFF3B1F2A),
    SUNSET("Pedal do pôr do sol", listOf(0xFF3B1D4F, 0xFFB5302B, 0xFFF58B3C), 0xFFFFD84A, 0xFF7B2346, 0xFF4B1A40, 0xFF1B0F26, 0xFFFFE9B0, 0xFFFFFFFF),
    NIGHT("Pedal da noite", listOf(0xFF06140F, 0xFF0C2C25, 0xFF17584A), 0xFFE9F2DC, 0xFF12463B, 0xFF0B3029, 0xFF071612, 0xFFF6C516, 0xFFFFFFFF, true),
    SMALL_HOURS("Pedal da madrugada", listOf(0xFF0B1030, 0xFF1F2358, 0xFF4B3A78), 0xFFF1EAD0, 0xFF3A3470, 0xFF262657, 0xFF0E1230, 0xFFFFD84A, 0xFFFFFFFF, true);
    val panel: Color get() = Color(front)

    companion object {
        fun at(hour: Double): Moment = when {
            hour < 5 -> SMALL_HOURS; hour < 7 -> DAWN; hour < 11 -> MORNING; hour < 14 -> NOON
            hour < 17 -> AFTERNOON; hour < 19 -> SUNSET; else -> NIGHT
        }
        fun hourOf(ms: Long, zone: ZoneId = ZoneId.systemDefault()): Double = Instant.ofEpochMilli(ms).atZone(zone).let { it.hour + it.minute / 60.0 }
        fun now(): Moment = at(hourOf(System.currentTimeMillis()))
    }
}

/** Texto de um convite de desafio, no lugar do percurso e dos números do pedal. */
internal class PosterNotice(val name: String, val kicker: String, val big: String, val unit: String, val dates: String)

/** Tudo o que o desenho precisa. Sem percurso nem altitude o cartaz continua valendo, só que mais quieto. */
internal class PosterData(val startedAt: Long, val seed: Long, val number: Int, val meters: Double, val seconds: Long,
    val route: List<List<Pair<Float, Float>>>, val heights: List<Float>, val rise: Double, val blank: Boolean = false, val seal: String? = null, val notice: PosterNotice? = null) {
    val hour = Moment.hourOf(startedAt)
    val moment = Moment.at(hour)
    val description get() = if (blank) "Cartaz em branco, à espera do próximo pedal"
        else "Cartaz número $number. ${moment.title}, ${oneDecimal(meters)} km em ${shortTime(seconds)}${if (seal != null) ". Recorde de percurso, $seal" else ""}"

    companion object {
        fun of(ride: RideSummary, number: Int, points: List<TrackPoint>, seal: String? = null): PosterData {
            val altitudes = points.mapNotNull { it.altitude }
            return PosterData(ride.startedAt, ride.id.hashCode().toLong(), number, ride.meters, ride.seconds,
                RideMetrics.outline(RideStore.thin(points, 400)), skyline(altitudes), if (altitudes.size > 1) altitudes.max() - altitudes.min() else 0.0, false, seal)
        }
        fun blank(number: Int, now: Long = System.currentTimeMillis()) = PosterData(now, number.toLong(), number, 0.0, 0, emptyList(), emptyList(), 0.0, true)
        /** Altitudes viram uma serra de 0 a 1, suavizada porque a altitude do GPS oscila. */
        fun skyline(altitudes: List<Double>, size: Int = 60): List<Float> {
            if (altitudes.size < 2) return emptyList()
            val smooth = altitudes.indices.map { i -> altitudes.subList(max(0, i - 4), min(altitudes.size, i + 5)).average() }
            val low = smooth.min(); val span = max(smooth.max() - low, 1.0)
            return List(size) { i ->
                val x = i * (smooth.size - 1) / (size - 1.0); val a = x.toInt(); val b = min(a + 1, smooth.size - 1)
                ((smooth[a] + (smooth[b] - smooth[a]) * (x - a) - low) / span).toFloat()
            }
        }
    }
}
/** Arredonda para baixo, como os desafios: o mesmo pedal não pode valer 0,7 num lugar e 0,6 no outro. */
internal fun oneDecimal(meters: Double): String = String.format(PT_BR, "%,.1f", Math.floor(meters / 100) / 10)
internal fun shortTime(seconds: Long): String = when {
    seconds < 60 -> "${seconds}s"
    seconds < 3600 -> "${seconds / 60}min"
    else -> String.format(PT_BR, "%dh %02dmin", seconds / 3600, seconds / 60 % 60)
}
/** O número do cartaz é a ordem em que o pedal aconteceu. */
internal fun posterNumber(ride: RideSummary, rides: List<RideSummary>): Int = rides.count { it.startedAt < ride.startedAt } + 1

/** Um desenho só para a tela, a miniatura e a imagem compartilhada. */
private const val W = 720f
/** [top] e [bottom] são as faixas que as redes cobrem com os próprios botões: nelas não entra texto. */
private class Painter(val H: Float, val top: Float, val bottom: Float, val story: Boolean) {
    /** Sobe a serra junto com o texto. */
    private val lift = if (story) .055f else 0f

    fun draw(c: Canvas, width: Float, height: Float, d: PosterData, face: Typeface, progress: Float = 1f) {
        val m = d.moment
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        c.save()
        c.scale(width / W, height / H)
        p.shader = LinearGradient(0f, 0f, 0f, H * .72f, IntArray(3) { m.sky[it].toInt() }, floatArrayOf(0f, .55f, 1f), Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, W, H, p)
        p.shader = null
        val random = java.util.Random(d.seed)
        if (m.night) repeat(70) {
            p.color = 0xFFFFFFFF.toInt(); p.alpha = 76 + random.nextInt(179)
            c.drawCircle(random.nextFloat() * W, 90 + random.nextFloat() * H * .45f, .8f + random.nextFloat() * 1.8f, p)
        }
        // O astro sobe e desce conforme a hora.
        val arc = (if (m.night) ((d.hour + 6) % 24) / 12 else (d.hour - 5) / 14).coerceIn(0.0, 1.0)
        val sx = (W * (.16 + .68 * arc)).toFloat()
        val sy = (H * (.52 - .28 * sin(PI * arc)) + (1 - progress) * 160).toFloat()
        val radius = if (m.night) 64f else 112f
        p.color = m.sun.toInt()
        p.alpha = 41; c.drawCircle(sx, sy, radius * 1.75f, p)
        p.alpha = 56; c.drawCircle(sx, sy, radius * 1.35f, p)
        p.alpha = 255; c.drawCircle(sx, sy, radius, p)
        ridge(c, p, .66f - lift, .20f, m.far, hills(random))
        ridge(c, p, .71f - lift, .15f, m.mid, hills(random))
        if (d.heights.isEmpty()) ridge(c, p, .735f - lift, .04f, m.front, hills(random))
        else ridge(c, p, .735f - lift, (.05 + .13 * min(1.0, d.rise / 400)).toFloat(), m.front) { x ->
            val at = x * (d.heights.size - 1); val a = at.toInt(); val b = min(a + 1, d.heights.size - 1)
            d.heights[a] + (d.heights[b] - d.heights[a]) * (at - a)
        }
        if (d.notice != null) Unit else if (d.blank) blankRoute(c, p, m) else route(c, p, d, m, progress)
        text(c, p, d, m, face, progress)
        if (d.seal != null && progress > .85f) seal(c, p, d.seal, m, face, ((progress - .85f) / .15f).coerceIn(0f, 1f))
        c.restore()
    }

    private fun hills(random: java.util.Random): (Float) -> Float {
        val waves = List(6) { Triple(1 + random.nextFloat() * 5, random.nextFloat() * 6.28f, .3f + random.nextFloat()) }
        val total = waves.sumOf { it.third.toDouble() }.toFloat()
        return { x -> waves.sumOf { (w, phase, weight) -> weight * (.5 + .5 * sin(x * w * 2.0 + phase)) }.toFloat() / total }
    }
    private fun ridge(c: Canvas, p: Paint, base: Float, amplitude: Float, color: Long, shape: (Float) -> Float) {
        p.style = Paint.Style.FILL; p.color = color.toInt()
        val path = Path().apply { moveTo(0f, H); for (i in 0..120) { val x = i / 120f; lineTo(x * W, H * (base - amplitude * shape(x))) }; lineTo(W, H); close() }
        c.drawPath(path, p)
    }
    private fun stroke(p: Paint, color: Long, width: Float, alpha: Int = 255) {
        p.style = Paint.Style.STROKE; p.strokeWidth = width; p.strokeCap = Paint.Cap.ROUND; p.strokeJoin = Paint.Join.ROUND; p.color = color.toInt(); p.alpha = alpha
    }
    private fun dot(c: Canvas, p: Paint, x: Float, y: Float, radius: Float, fill: Long, border: Long) {
        p.style = Paint.Style.FILL; p.color = fill.toInt(); c.drawCircle(x, y, radius, p)
        stroke(p, border, 5f); c.drawCircle(x, y, radius, p)
        p.style = Paint.Style.FILL
    }
    private fun route(c: Canvas, p: Paint, d: PosterData, m: Moment, progress: Float) {
        val all = d.route.flatten()
        if (all.size < 2) return
        val x0 = all.minOf { it.first }; val y0 = all.minOf { it.second }
        val w = max(all.maxOf { it.first } - x0, .001f); val h = max(all.maxOf { it.second } - y0, .001f)
        val boxW = W * .66f; val boxH = H * if (story) .33f else .38f
        val scale = min(boxW / w, boxH / h)
        val ox = (W - w * scale) / 2; val oy = H * .14f + top * .8f + (boxH - h * scale) / 2
        fun x(q: Pair<Float, Float>) = ox + (q.first - x0) * scale
        fun y(q: Pair<Float, Float>) = oy + (q.second - y0) * scale
        var left = (all.size * progress).toInt()
        val path = Path()
        var last = all.first()
        for (line in d.route) {
            line.take(max(left, 0)).forEachIndexed { i, q -> if (i == 0) path.moveTo(x(q), y(q)) else path.lineTo(x(q), y(q)); last = q }
            left -= line.size
        }
        stroke(p, m.front, 24f, 76); c.drawPath(path, p)
        stroke(p, m.line, 12f); c.drawPath(path, p)
        dot(c, p, x(all.first()), y(all.first()), 11f, m.front, m.line)
        dot(c, p, x(last), y(last), 15f, m.line, m.front)
    }
    /** A forma da marca em pontilhado: o lugar do percurso que ainda não existe. */
    private fun blankRoute(c: Canvas, p: Paint, m: Moment) {
        val path = Path().apply { moveTo(235f, 430f); lineTo(235f, 235f); cubicTo(235f, 195f, 270f, 190f, 292f, 220f); lineTo(430f, 400f); cubicTo(452f, 430f, 487f, 425f, 487f, 385f); lineTo(487f, 200f) }
        stroke(p, m.line, 12f)
        p.pathEffect = android.graphics.DashPathEffect(floatArrayOf(2f, 30f), 0f)
        c.drawPath(path, p)
        p.pathEffect = null
        dot(c, p, 235f, 430f, 11f, m.front, m.line)
        dot(c, p, 487f, 200f, 15f, m.line, m.front)
    }
    private fun text(c: Canvas, p: Paint, d: PosterData, m: Moment, face: Typeface, progress: Float) {
        p.style = Paint.Style.FILL; p.typeface = face
        fun font(size: Float, weight: Int, color: Long, alpha: Int = 255, align: Paint.Align = Paint.Align.LEFT) {
            p.textSize = size; p.fontVariationSettings = "'wght' $weight"; p.color = color.toInt(); p.alpha = alpha; p.textAlign = align
        }
        val white = 0xFFFFFFFF
        font(27f, 900, m.top); c.drawText(if (story) "pedalnexo.com.br" else "PedalNexo", 48f, 76f + top, p)
        font(25f, 600, m.top, 217, Paint.Align.RIGHT)
        c.drawText(java.time.format.DateTimeFormatter.ofPattern("d MMM yyyy", PT_BR).format(Instant.ofEpochMilli(d.startedAt).atZone(ZoneId.systemDefault())).replace(".", ""), W - 48, 76f + top, p)
        if (d.notice != null) {
            val n = d.notice
            // O nome ocupa o céu, em até três linhas que cabem na largura.
            font(84f, 900, m.top)
            val lines = mutableListOf<String>()
            for (word in n.name.split(" ")) { val joined = if (lines.isEmpty()) word else lines.last() + " " + word; if (lines.isNotEmpty() && p.measureText(joined) <= W - 96) lines[lines.size - 1] = joined else lines += word }
            val widest = lines.maxOf { p.measureText(it) }
            if (widest > W - 96) p.textSize = 84f * (W - 96) / widest
            lines.take(3).forEachIndexed { i, line -> c.drawText(line, 46f, 200f + i * p.textSize * 1.02f, p) }
            font(30f, 700, white); c.drawText(n.kicker, 48f, H - 182, p)
            font(128f, 900, white); val full = p.measureText(n.big); if (full > 400) p.textSize = 128f * 400 / full
            c.drawText(n.big, 42f, H - 66, p); val end = 56 + p.measureText(n.big)
            font(38f, 800, white); c.drawText(n.unit, end, H - 66, p)
            font(27f, 700, white, 217, Paint.Align.RIGHT); c.drawText(n.dates, W - 48, H - 182, p)
            return
        }
        val number = "Nº " + String.format(PT_BR, "%03d", d.number)
        if (d.blank) {
            font(62f, 900, white); c.drawText("Falta o seu", 46f, H - 130, p); c.drawText("percurso", 46f, H - 66, p)
            font(27f, 700, white, 217, Paint.Align.RIGHT); c.drawText(number, W - 48, H - 68, p)
            return
        }
        font(28f, 700, white); c.drawText(m.title, 48f, H - bottom - 182, p)
        val km = oneDecimal(d.meters * progress)
        font(128f, 900, white)
        // O tamanho é o do número final, para não pular durante a contagem.
        val room = W - 300
        val full = p.measureText(oneDecimal(d.meters))
        if (full > room) p.textSize = 128f * room / full
        c.drawText(km, 42f, H - bottom - 66, p)
        val end = 54 + p.measureText(km)
        font(38f, 800, white); c.drawText("km", end, H - bottom - 66, p)
        font(27f, 700, white, 217, Paint.Align.RIGHT)
        c.drawText(shortTime((d.seconds * progress).toLong()), W - 48, H - bottom - 108, p); c.drawText(number, W - 48, H - bottom - 68, p)
    }

    /** Carimbo de recorde, batido por último. */
    private fun seal(c: Canvas, p: Paint, time: String, m: Moment, face: Typeface, grow: Float) {
        c.save(); c.translate(W - 128, H - bottom - 262); c.rotate(-10f); c.scale(1.5f - .5f * grow, 1.5f - .5f * grow)
        p.style = Paint.Style.FILL; p.color = 0xFFF6C516.toInt(); p.alpha = (255 * grow).toInt(); c.drawCircle(0f, 0f, 84f, p)
        p.style = Paint.Style.STROKE; p.strokeWidth = 4f; p.color = 0xFF0E1412.toInt(); p.alpha = (255 * grow).toInt(); c.drawCircle(0f, 0f, 73f, p)
        p.style = Paint.Style.FILL; p.typeface = face; p.textAlign = Paint.Align.CENTER
        p.fontVariationSettings = "'wght' 900"; p.textSize = if (time.length > 5) 32f else 42f; c.drawText(time, 0f, 8f, p)
        p.fontVariationSettings = "'wght' 800"; p.textSize = 20f; c.drawText("Recorde", 0f, 36f, p)
        c.restore()
    }
}
internal object Poster {
    const val W = 720f
    const val H = 960f
    private val card = Painter(H, 0f, 0f, false)
    private val story = Painter(1280f, 130f, 170f, true)
    fun draw(c: Canvas, width: Float, height: Float, d: PosterData, face: Typeface, progress: Float = 1f, story: Boolean = false) =
        (if (story) this.story else card).draw(c, width, height, d, face, progress)

    fun bitmap(context: Context, d: PosterData, width: Int, story: Boolean = false): Bitmap {
        val out = Bitmap.createBitmap(width, if (story) width * 16 / 9 else (width * H / W).toInt(), Bitmap.Config.ARGB_8888)
        draw(Canvas(out), out.width.toFloat(), out.height.toFloat(), d, context.resources.getFont(R.font.overpass), story = story)
        return out
    }
    /** Grava a imagem e abre o compartilhamento do Android. Só sai do aparelho se a pessoa escolher para onde. */
    suspend fun share(context: Context, d: PosterData, story: Boolean): Boolean =
        Export.share(context, if (story) "pedalnexo-${d.number}-story.png" else "pedalnexo-${d.number}.png", "image/png", "Compartilhar") { file ->
            val image = bitmap(context, d, 1080, story)
            file.outputStream().use { if (!image.compress(Bitmap.CompressFormat.PNG, 100, it)) throw IOException("imagem") }
        }
    suspend fun shareVideo(context: Context, d: PosterData, step: (Int) -> Unit): Boolean {
        val face = context.resources.getFont(R.font.overpass)
        return Export.share(context, "pedalnexo-${d.number}.mp4", "video/mp4", "Compartilhar") { Video.write(it, d, face, step) }
    }
    val cache = LruCache<String, Bitmap>(40)
}

/** Cartaz desenhado na hora, para poder se desenhar diante da pessoa. */
@Composable
internal fun LivePoster(data: PosterData, modifier: Modifier = Modifier, progress: () -> Float = { 1f }) {
    val context = LocalContext.current
    val face = remember { context.resources.getFont(R.font.overpass) }
    Box(modifier.aspectRatio(Poster.W / Poster.H).semantics { contentDescription = data.description }.drawBehind {
        drawIntoCanvas { Poster.draw(it.nativeCanvas, size.width, size.height, data, face, progress()) }
    })
}

/** Miniatura: lida do arquivo e desenhada fora da tela principal, guardada na memória. */
@Composable
internal fun PosterThumb(ride: RideSummary, number: Int, track: (String) -> List<TrackPoint>, seal: String? = null, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val key = "${ride.id}/$number/${ride.meters}/$seal"
    var image by remember(key) { mutableStateOf(Poster.cache.get(key)) }
    LaunchedEffect(key) {
        if (image == null) image = withContext(Dispatchers.IO) { Poster.bitmap(context, PosterData.of(ride, number, track(ride.id), seal), 480) }.also { Poster.cache.put(key, it) }
    }
    val moment = Moment.at(Moment.hourOf(ride.startedAt))
    Box(modifier.aspectRatio(Poster.W / Poster.H).background(moment.panel).semantics { contentDescription = "Cartaz número $number. ${moment.title}, ${oneDecimal(ride.meters)} km em ${shortTime(ride.seconds)}" }) {
        image?.let { Image(it.asImageBitmap(), null, Modifier.matchParentSize(), contentScale = ContentScale.Crop) }
    }
}

/** O próximo cartaz, ainda em branco. Imagem pronta: numa lista que rola, redesenhar a cada quadro gasta à toa. */
@Composable
internal fun BlankPoster(number: Int, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val image = remember(number) { Poster.bitmap(context, PosterData.blank(number), 720).asImageBitmap() }
    Image(image, "Cartaz em branco, à espera do próximo pedal", modifier.aspectRatio(Poster.W / Poster.H), contentScale = ContentScale.Crop)
}
