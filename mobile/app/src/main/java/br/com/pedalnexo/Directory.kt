package br.com.pedalnexo

import android.content.Context
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import java.io.IOException
import java.text.Normalizer
import java.util.Locale
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal data class Place(val id: Long?, val name: String, val region: String, val detail: String, val text: String, val url: String?)
internal enum class Kind(val key: String, val path: String, val title: String, val intro: String, val empty: String) {
    TRAIL("trilha", "/trilhas", "Trilhas", "Condições mudam com chuva, obra e temporada. Confirme o acesso antes de sair.", "Ainda não há trilhas publicadas. Só entram rotas percorridas por alguém e com acesso permitido."),
    EVENT("evento", "/eventos", "Agenda", "Provas, passeios e cicloturismo. A inscrição é feita na página do organizador.", "Nenhum evento na agenda agora."),
    GROUP("grupo", "/grupos", "Grupos de pedal", "Grupos abertos a novos ciclistas, cadastrados por quem organiza.", "Ainda não há grupos publicados."),
    SHOP("oficina", "/oficinas", "Oficinas", "Cada cadastro é conferido antes de aparecer aqui.", "Ainda não há oficinas publicadas.");
}

/** O que a PedalNexo publicou (lido na hora, sem conta) e as referências públicas do site, embarcadas. Texto externo é só texto. */
internal object Directory {
    fun parse(json: String): List<Place> = try {
        val a = JSONArray(json)
        (0 until a.length()).mapNotNull { a.optJSONObject(it) }.map { o ->
            val d = o.optJSONObject("detalhes") ?: JSONObject()
            fun text(k: String) = if (d.isNull(k)) "" else d.optString(k)
            val date = if (o.isNull("data_evento")) "" else o.optString("data_evento").split("-").reversed().joinToString("/")
            val km = d.optDouble("km", 0.0).let { if (it.isFinite() && it > 0) String.format(PT_BR, "%.1f km", it) else "" }
            Place(o.getLong("id"), o.getString("nome"), "${o.optString("cidade")}, ${o.optString("uf")}", listOf(date, km, text("modalidade"), text("especialidades")).filter { it.isNotBlank() }.joinToString(" · "),
                if (o.isNull("descricao")) "" else o.optString("descricao"), safe(if (o.isNull("site")) null else o.optString("site")))
        }
    } catch (_: JSONException) { emptyList() }
    fun references(json: String, kind: Kind): List<Place> = try {
        val a = JSONObject(json).optJSONArray(kind.key) ?: JSONArray()
        (0 until a.length()).map { a.getJSONArray(it) }.map { Place(null, it.getString(0), it.getString(1), "", "", safe(it.getString(2))) }.filter { it.url != null }
    } catch (_: JSONException) { emptyList() }
    fun safe(url: String?): String? = url?.takeIf { Regex("^https?://[^\\s]+$").matches(it) }
    fun load(context: Context, kind: Kind): List<Place> = try { references(context.assets.open("referencias.json").use { it.readBytes().decodeToString() }, kind) } catch (_: IOException) { emptyList() }
    fun fetch(http: Http, kind: Kind): List<Place>? = try {
        val order = if (kind == Kind.EVENT) "data_evento.asc" else "nota.desc.nullslast,nome.asc"
        http.send("GET", "/rest/v1/locais?empresa_id=eq.pedalnexo&ativo=eq.true&tipo=eq.${kind.key}&select=id,nome,cidade,uf,descricao,site,detalhes,data_evento&order=$order&limit=1000", null, null, null).takeIf { it.ok }?.let { parse(it.body) }
    } catch (_: IOException) { null }
    private fun fold(s: String) = Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "").lowercase(Locale.ROOT)
    fun search(list: List<Place>, query: String): List<Place> { val terms = fold(query).split(Regex("[\\s,]+")).filter { it.isNotEmpty() }; return list.filter { p -> val t = fold("${p.name} ${p.region} ${p.detail}"); terms.all { it in t } } }
}

@Composable
internal fun DirectoryPage(kind: Kind, http: Http?, back: () -> Unit, openSite: (String) -> Unit, openUrl: (String) -> Unit) = key(kind) {
    val context = LocalContext.current
    var query by rememberSaveable { mutableStateOf("") }
    var attempt by remember { mutableIntStateOf(0) }
    var loading by remember { mutableStateOf(http != null) }
    var places by remember { mutableStateOf<List<Place>?>(null) }
    val references = remember { Directory.load(context, kind) }
    LaunchedEffect(attempt) { if (http != null) { loading = true; places = withContext(Dispatchers.IO) { Directory.fetch(http, kind) }; loading = false } }
    Page {
        TextButton(back) { Text("Voltar") }
        Text(kind.title, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Text(kind.intro)
        val published = places
        if (!published.isNullOrEmpty() || references.isNotEmpty()) OutlinedTextField(query, { query = it }, Modifier.fillMaxWidth(), label = { Text("Nome, cidade ou estado") }, singleLine = true)
        when {
            loading -> Text("Carregando")
            http == null -> Unit
            published == null -> { Text("Não foi possível carregar o que está publicado. Verifique a internet."); OutlinedButton({ attempt++ }) { Text("Tentar de novo") } }
            published.isEmpty() -> Text(kind.empty)
            else -> Directory.search(published, query).let { found -> if (found.isEmpty()) Text("Nada encontrado. Tente outra cidade.") else found.forEach { PlaceCard(it) { it.id?.let { id -> openSite("/local/$id") } } } }
        }
        if (references.isNotEmpty()) {
            Text("Referências públicas", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text("Páginas de terceiros, que não conferimos. Veja datas e regras com quem organiza.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            Directory.search(references, query).let { found -> if (found.isEmpty()) Text("Nenhuma referência com esse nome ou lugar.") else found.forEach { p -> PlaceCard(p) { p.url?.let(openUrl) } } }
        }
        OutlinedButton({ openSite(kind.path) }, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Cadastrar ou buscar mais no site") }
    }
}
@Composable
private fun PlaceCard(p: Place, open: () -> Unit) = OutlinedCard(open, Modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp)) {
    Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Text(p.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        Text(listOf(p.region, p.detail).filter { it.isNotBlank() }.joinToString(" · "))
        if (p.text.isNotBlank()) Text(p.text, maxLines = 3, overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
    }
}
