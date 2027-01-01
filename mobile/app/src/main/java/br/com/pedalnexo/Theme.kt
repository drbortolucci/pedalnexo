package br.com.pedalnexo

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp

/** Asfalto, faixa amarela e as cores da placa. */
internal object Cor {
    val asfalto = Color(0xFF0E1412)
    val piso = Color(0xFF18211D)
    val pisoAlto = Color(0xFF222D28)
    val faixa = Color(0xFFF6C516)
    val tinta = Color(0xFFF4F6F1)
    val giz = Color(0xFFB3BFB8)
    val ciclofaixa = Color(0xFFB5302B)
    val alerta = Color(0xFFFF9489)
    val mata = Color(0xFF5CC08F)
}

@OptIn(ExperimentalTextApi::class)
internal val Overpass = FontFamily(listOf(400, 500, 600, 700, 800, 900).map {
    Font(R.font.overpass, FontWeight(it), variationSettings = FontVariation.Settings(FontVariation.weight(it)))
})
/** Algarismos de mesma largura: o número não dança enquanto muda. */
internal const val TABULAR = "tnum"

private fun type(size: Int, line: Int, weight: Int, tracking: Double = 0.0) =
    TextStyle(fontFamily = Overpass, fontSize = size.sp, lineHeight = line.sp, fontWeight = FontWeight(weight), letterSpacing = tracking.em)
private val Type = Typography(
    displayLarge = type(57, 58, 900, -.02), displayMedium = type(45, 47, 900, -.02), displaySmall = type(36, 39, 900, -.02),
    headlineLarge = type(34, 38, 900, -.015), headlineMedium = type(30, 34, 900, -.015), headlineSmall = type(25, 29, 800, -.01),
    titleLarge = type(21, 26, 800, -.005), titleMedium = type(17, 22, 700), titleSmall = type(15, 20, 700),
    bodyLarge = type(17, 25, 400), bodyMedium = type(15, 21, 400), bodySmall = type(13, 18, 400),
    labelLarge = type(15, 20, 700), labelMedium = type(13, 17, 600), labelSmall = type(12, 15, 600))

/** Todos os papéis usados pelo Material são definidos, senão o lilás padrão aparece. */
private val Colors = darkColorScheme(
    primary = Cor.faixa, onPrimary = Cor.asfalto, primaryContainer = Color(0xFF3A3212), onPrimaryContainer = Color(0xFFFFE48A),
    secondary = Cor.tinta, onSecondary = Cor.asfalto, secondaryContainer = Color(0xFF3A3212), onSecondaryContainer = Color(0xFFFFE48A),
    tertiary = Cor.mata, onTertiary = Cor.asfalto, error = Cor.alerta, onError = Cor.asfalto,
    background = Cor.asfalto, onBackground = Cor.tinta, surface = Cor.asfalto, onSurface = Cor.tinta,
    surfaceVariant = Cor.pisoAlto, onSurfaceVariant = Cor.giz, surfaceTint = Cor.piso, outline = Color(0xFF7D8B84), outlineVariant = Color(0xFF34413B),
    surfaceContainerLowest = Cor.asfalto, surfaceContainerLow = Cor.piso, surfaceContainer = Cor.piso, surfaceContainerHigh = Cor.pisoAlto, surfaceContainerHighest = Cor.pisoAlto)
@Composable
internal fun PedalTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Colors, typography = Type,
    shapes = Shapes(extraSmall = RoundedCornerShape(10.dp), small = RoundedCornerShape(12.dp), medium = RoundedCornerShape(20.dp), large = RoundedCornerShape(24.dp), extraLarge = RoundedCornerShape(28.dp))) { androidx.compose.runtime.CompositionLocalProvider(androidx.compose.material3.LocalContentColor provides Cor.tinta, content = content) }

/** Bike original PedalNexo, no lugar da foto que a pessoa ainda não colocou. */
@Composable
internal fun BikeDrawing(modifier: Modifier) = Canvas(modifier) {
    val u = minOf(size.width / 620f, size.height / 400f)
    val x = size.width / 2 - 180 * u
    val y = size.height / 2 + 75 * u
    fun p(a: Float, b: Float) = Offset(x + a * u, y + b * u)
    fun line(color: Color, width: Float, vararg xy: Float) = drawPath(Path().apply { for (i in xy.indices step 2) p(xy[i], xy[i + 1]).let { if (i == 0) moveTo(it.x, it.y) else lineTo(it.x, it.y) } }, color, style = Stroke(width * u, cap = StrokeCap.Round, join = StrokeJoin.Round))
    val light = Color(0xFFF8FAF9)
    for (c in listOf(0f, 360f)) { drawCircle(light, 110 * u, p(c, 0f), style = Stroke(13 * u)); drawCircle(light, 9 * u, p(c, 0f)) }
    val red = Color(0xFFF6C516)
    line(red, 15f, 0f, 0f, 150f, 12f, 110f, -168f, 0f, 0f); line(red, 15f, 110f, -168f, 291f, -182f); line(red, 15f, 150f, 12f, 303f, -140f); line(red, 15f, 289f, -190f, 306f, -132f, 360f, 0f)
    line(light, 11f, 110f, -168f, 102f, -200f); line(light, 17f, 70f, -204f, 138f, -204f); line(light, 11f, 289f, -190f, 284f, -214f, 334f, -216f, 346f, -190f, 320f, -166f)
    drawCircle(light, 28 * u, p(150f, 12f), style = Stroke(8 * u))
}
