package br.com.pedalnexo

import androidx.compose.foundation.Canvas
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke

/** As cores do site. Todos os papéis usados pelo Material são definidos, senão o lilás padrão aparece. */
private val Colors = lightColorScheme(
    primary = Color(0xFF0B6B46), onPrimary = Color.White, primaryContainer = Color(0xFFDDEEE5), onPrimaryContainer = Color(0xFF0A4A33),
    secondary = Color(0xFF2F3437), onSecondary = Color.White, secondaryContainer = Color(0xFFDDEEE5), onSecondaryContainer = Color(0xFF0A4A33),
    tertiary = Color(0xFFB5302B), onTertiary = Color.White, error = Color(0xFFB5302B),
    background = Color(0xFFF8FAF9), onBackground = Color(0xFF24292B), surface = Color.White, onSurface = Color(0xFF24292B),
    surfaceVariant = Color(0xFFE9EDEC), onSurfaceVariant = Color(0xFF586064), surfaceTint = Color.White, outline = Color(0xFF7A8488), outlineVariant = Color(0xFFCBD3D1),
    surfaceContainerLowest = Color.White, surfaceContainerLow = Color.White, surfaceContainer = Color.White, surfaceContainerHigh = Color.White, surfaceContainerHighest = Color(0xFFE9EDEC))
@Composable
internal fun PedalTheme(content: @Composable () -> Unit) = MaterialTheme(colorScheme = Colors, content = content)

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
