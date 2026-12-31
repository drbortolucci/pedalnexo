package br.com.pedalnexo

import android.content.Context
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.io.IOException
import org.json.JSONArray
import org.json.JSONException

internal data class Article(val slug: String, val title: String, val summary: String, val theme: String, val date: String, val minutes: Int, val scene: String, val text: String) {
    val dateBr: String get() = date.split("-").reversed().joinToString("/")
}
internal sealed interface Block { val text: String
    data class Heading(override val text: String) : Block
    data class Paragraph(override val text: String) : Block
    data class Item(val mark: String, override val text: String) : Block }

/** A revista do site, embarcada no app por scripts/revista-app.ts. Abre sem internet. */
internal object Magazine {
    private val SCENES = setOf("estrada", "floresta", "pneu", "corrente", "quadro", "usada")
    fun parse(json: String, today: String): List<Article> = try {
        val a = JSONArray(json)
        (0 until a.length()).map { a.getJSONObject(it) }.map { Article(it.getString("slug"), it.getString("titulo"), it.getString("resumo"), it.getString("tema"),
            it.getString("data"), it.getInt("minutos"), it.getString("cena").takeIf { s -> s in SCENES } ?: "estrada", it.getString("texto")) }.filter { it.date <= today }
    } catch (_: JSONException) { emptyList() }
    fun load(context: Context): List<Article> = try {
        parse(context.assets.open("revista/revista.json").use { it.readBytes().decodeToString() }, java.time.LocalDate.now().toString())
    } catch (_: IOException) { emptyList() }

    /** Mesmas marcas de components/Texto.tsx: "## ", "- " e "1. ". */
    fun blocks(text: String): List<Block> = text.trim().split(Regex("\n\n+")).flatMap { part ->
        val lines = part.split("\n")
        when {
            part.startsWith("## ") -> listOf(Block.Heading(part.drop(3)))
            lines.all { it.startsWith("- ") } -> lines.map { Block.Item("•", it.drop(2)) }
            lines.all { Regex("^\\d+\\. .*").matches(it) } -> lines.map { Block.Item(it.substringBefore(' '), it.substringAfter(' ')) }
            else -> listOf(Block.Paragraph(part))
        }
    }
    fun bold(text: String): AnnotatedString = buildAnnotatedString {
        text.split("**").forEachIndexed { i, s -> if (i % 2 == 1) withStyle(SpanStyle(fontWeight = FontWeight.Bold)) { append(s) } else append(s) }
    }
}

@Composable
private fun Scene(article: Article, modifier: Modifier) {
    val context = LocalContext.current
    // Decorativa: o título já diz do que se trata.
    val image = remember(article.scene) { try { context.assets.open("revista/${article.scene}.webp").use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inPreferredConfig = android.graphics.Bitmap.Config.RGB_565 }) }?.asImageBitmap() } catch (_: IOException) { null } }
    if (image != null) Image(image, null, modifier, contentScale = ContentScale.Crop) else Spacer(modifier)
}
@Composable
private fun Meta(a: Article, color: Color) = Text("${a.dateBr} · ${a.minutes} min de leitura", color = color, style = MaterialTheme.typography.bodyMedium)

/** Abertura da home: matéria de capa e as demais ao lado. */
@Composable
internal fun MagazineCover(articles: List<Article>, open: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text("Revista PedalNexo", color = MaterialTheme.colorScheme.tertiary, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text("Inspiração para o seu próximo pedal", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
    }
    val lead = articles.firstOrNull()
    if (lead == null) { Text("Novas histórias em breve."); return }
    Card({ open(lead.slug) }, Modifier.fillMaxWidth(), shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = Color(0xFF172E27), contentColor = Color.White)) {
        Scene(lead, Modifier.fillMaxWidth().aspectRatio(1.65f))
        Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(lead.theme, color = Color(0xFFF6C516), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            Text(lead.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Text(lead.summary, style = MaterialTheme.typography.bodyLarge)
            Meta(lead, Color(0xFFC8D6CF))
        }
    }
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        articles.drop(1).forEach { a ->
            Card({ open(a.slug) }, Modifier.width(230.dp).height(250.dp), shape = RoundedCornerShape(14.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface), elevation = CardDefaults.cardElevation(2.dp)) {
                Scene(a, Modifier.fillMaxWidth().height(125.dp))
                Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(a.theme, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    Text(a.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, maxLines = 3, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}

@Composable
internal fun ArticlePage(article: Article, others: List<Article>, back: () -> Unit, open: (String) -> Unit) = key(article.slug) {
    Page {
        TextButton(back) { Text("Voltar para a revista") }
        Scene(article, Modifier.fillMaxWidth().aspectRatio(1.65f).clip(RoundedCornerShape(16.dp)))
        Text(article.theme, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text(article.title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.Bold)
        Text(article.summary, style = MaterialTheme.typography.titleMedium)
        Meta(article, MaterialTheme.colorScheme.onSurfaceVariant)
        val body = MaterialTheme.typography.bodyLarge.copy(fontSize = 18.sp, lineHeight = 28.sp)
        remember(article.slug) { Magazine.blocks(article.text) }.forEach { b ->
            when (b) {
                is Block.Heading -> Text(b.text, Modifier.padding(top = 8.dp).semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                is Block.Paragraph -> Text(Magazine.bold(b.text), style = body)
                is Block.Item -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) { Text(b.mark, style = body, fontWeight = FontWeight.Bold); Text(Magazine.bold(b.text), Modifier.weight(1f), style = body) }
            }
        }
        Text("Texto da equipe PedalNexo, com apoio de inteligência artificial. Ilustração original PedalNexo.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        HorizontalDivider()
        Text("Continue lendo", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
        others.filter { it.slug != article.slug }.take(3).forEach { a -> OutlinedCard({ open(a.slug) }, Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp)) { Column(Modifier.padding(16.dp)) { Text(a.theme, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelLarge); Text(a.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) } } }
    }
}
