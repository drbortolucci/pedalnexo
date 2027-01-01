package br.com.pedalnexo

import android.content.Context
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.BiasAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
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
internal fun Scene(scene: String, modifier: Modifier) {
    // Recorte no assunto da ilustração, que nem sempre está no centro.
    val focus = BiasAlignment(when (scene) { "estrada" -> .8f; "corrente" -> .7f; "pneu" -> -.6f; else -> .1f }, 0f)
    val context = LocalContext.current
    // Decorativa: o título já diz do que se trata.
    val image = remember(scene) { try { context.assets.open("revista/${scene}.webp").use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inPreferredConfig = android.graphics.Bitmap.Config.RGB_565 }) }?.asImageBitmap() } catch (_: IOException) { null } }
    if (image != null) Image(image, null, modifier, alignment = focus, contentScale = ContentScale.Crop) else Spacer(modifier)
}
@Composable
private fun Meta(a: Article, color: Color) = Text("${a.dateBr} · ${a.minutes} min de leitura", color = color, style = MaterialTheme.typography.bodyMedium)

/** Abertura da home: a matéria de capa ocupa a tela de ponta a ponta. */
@Composable
internal fun MagazineCover(lead: Article, height: androidx.compose.ui.unit.Dp, scroll: () -> Int, open: (String) -> Unit) =
    Box(Modifier.fillMaxWidth().height(height).clipToBounds().clickable { open(lead.slug) }) {
        Scene(lead.scene, Modifier.fillMaxWidth().fillMaxHeight(.74f).graphicsLayer { translationY = scroll() * .4f })
        Box(Modifier.fillMaxSize().background(Brush.verticalGradient(0f to Cor.asfalto.copy(alpha = .55f), .22f to Color.Transparent, .55f to Color.Transparent, .73f to Cor.asfalto, 1f to Cor.asfalto)))
        Column(Modifier.align(Alignment.BottomStart).padding(horizontal = 20.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Revista, ${lead.theme.lowercase(java.util.Locale.ROOT)}", color = Cor.faixa, style = MaterialTheme.typography.labelLarge)
            Text(lead.title, Modifier.semantics { heading() }, color = Color.White, style = MaterialTheme.typography.displaySmall, maxLines = 4, overflow = TextOverflow.Ellipsis)
            Text(lead.summary, color = Cor.tinta, style = MaterialTheme.typography.bodyLarge, maxLines = 3, overflow = TextOverflow.Ellipsis)
        }
    }
@Composable
internal fun MagazineShelf(articles: List<Article>, open: (String) -> Unit) =
    Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        articles.forEach { a ->
            Box(Modifier.size(210.dp, 270.dp).clip(MaterialTheme.shapes.large).clickable { open(a.slug) }) {
                Scene(a.scene, Modifier.fillMaxSize().padding(bottom = 1.dp))
                Box(Modifier.fillMaxSize().background(Brush.verticalGradient(.3f to Color.Transparent, .68f to Cor.asfalto.copy(alpha = .88f), 1f to Cor.asfalto)))
                Column(Modifier.align(Alignment.BottomStart).padding(16.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(a.theme, color = Cor.faixa, style = MaterialTheme.typography.labelMedium)
                    Text(a.title, color = Color.White, style = MaterialTheme.typography.titleMedium, maxLines = 3, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }

@Composable
internal fun ArticlePage(article: Article, others: List<Article>, back: () -> Unit, open: (String) -> Unit) = key(article.slug) {
    Page {
        TextButton(back) { Text("Voltar para a revista") }
        Scene(article.scene, Modifier.fillMaxWidth().aspectRatio(1.65f).clip(RoundedCornerShape(16.dp)))
        Text(article.theme, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.titleMedium)
        Text(article.title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineLarge)
        Text(article.summary, style = MaterialTheme.typography.titleMedium)
        Meta(article, MaterialTheme.colorScheme.onSurfaceVariant)
        val body = MaterialTheme.typography.bodyLarge.copy(fontSize = 18.sp, lineHeight = 28.sp)
        remember(article.slug) { Magazine.blocks(article.text) }.forEach { b ->
            when (b) {
                is Block.Heading -> Text(b.text, Modifier.padding(top = 8.dp).semantics { heading() }, style = MaterialTheme.typography.titleLarge)
                is Block.Paragraph -> Text(Magazine.bold(b.text), style = body)
                is Block.Item -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) { Text(b.mark, style = body, fontWeight = FontWeight.Bold); Text(Magazine.bold(b.text), Modifier.weight(1f), style = body) }
            }
        }
        Text("Texto da equipe PedalNexo, com apoio de inteligência artificial. Ilustração original PedalNexo.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text("Continue lendo", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
        others.filter { it.slug != article.slug }.take(3).forEach { a -> Card({ open(a.slug) }, Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = Cor.piso)) { Column(Modifier.padding(16.dp)) { Text(a.theme, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.labelLarge); Text(a.title, style = MaterialTheme.typography.titleMedium) } } }
    }
}
