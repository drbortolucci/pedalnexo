package br.com.pedalnexo

import android.content.ClipboardManager
import android.content.Context
import android.graphics.Bitmap
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import java.io.IOException
import java.util.UUID
import kotlinx.coroutines.launch

internal class DareActions(val save: (Dare) -> Boolean, val remove: (String) -> Unit)

internal class DareState(val list: List<Dare>, val invite: String?, val me: String, val actions: DareActions, val setInvite: (String?) -> Unit)

/** A arte do convite ou do placar, com o mesmo céu dos cartazes. */
private fun art(d: Dare, done: Double?): PosterData = PosterData(System.currentTimeMillis(), d.id.hashCode().toLong(), 0, 0.0, 0, emptyList(), emptyList(), 0.0,
    notice = PosterNotice(d.name, if (done == null) (if (d.by.isEmpty()) "Topa o desafio?" else "${d.by} desafia você") else if (d.me.isEmpty()) "Meu placar" else "Placar de ${d.me}",
        if (done == null) d.target.toString() else d.number(done), if (done == null) d.aim.unit else "de ${d.goal()}", d.dates()))
private suspend fun send(context: Context, d: Dare, done: Double?): Boolean {
    val text = if (done == null) "${if (d.name == d.goal()) "Topa um desafio?" else "Topa o desafio ${d.name}?"} ${d.goal()}, de ${d.dates()}.\n\n${d.link()}\n\nSe o endereço não abrir o aplicativo, copie esta mensagem e toque em Tenho um convite, no PedalNexo."
        else "${d.name}: já fiz ${d.amount(done)} de ${d.goal()}.\n\n${d.link(Score(d.me.ifEmpty { "Amigo" }, done, System.currentTimeMillis()))}"
    return Export.share(context, "pedalnexo-desafio.png", "image/png", "Enviar", text) { file ->
        file.outputStream().use { if (!Poster.bitmap(context, art(d, done), 1080).compress(Bitmap.CompressFormat.PNG, 100, it)) throw IOException("imagem") }
    }
}

@Composable
private fun Frame(title: String, leave: () -> Unit, bottom: @Composable ColumnScope.() -> Unit, content: @Composable ColumnScope.() -> Unit) =
    Column(Modifier.fillMaxSize().background(Cor.asfalto).statusBarsPadding().imePadding().pointerInput(Unit) {}) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            IconButton(leave) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Voltar") }
            Text(title, Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) { content(); Spacer(Modifier.height(8.dp)) }
        Column(Modifier.navigationBarsPadding().padding(horizontal = 20.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp), content = bottom)
    }

/** Na home: os desafios com amigos e a entrada para criar ou aceitar. */
@Composable
internal fun DareShelf(dares: List<Dare>, rides: List<RideSummary>, open: (String) -> Unit, create: () -> Unit, invited: (String) -> Unit) {
    val now = System.currentTimeMillis()
    val context = LocalContext.current
    var empty by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (dares.isEmpty()) Text("Crie uma meta, mande para os amigos e vejam quem chega lá.", color = Cor.giz)
        dares.forEach { d ->
            val done = d.done(rides, now)
            Column(Modifier.fillMaxWidth().clip(MaterialTheme.shapes.large).background(Cor.piso).clickable { open(d.id) }.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row { Text(d.name, Modifier.weight(1f), style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis); Text("${d.number(done)} de ${d.goal()}", color = Cor.faixa, style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = TABULAR)) }
                Bar(d, done)
                Text(d.status(done, now) + if (d.scores.isEmpty()) "" else ", com ${d.scores.size} ${if (d.scores.size == 1) "amigo" else "amigos"}", color = Cor.giz, style = MaterialTheme.typography.bodyMedium)
            }
        }
        Button(create, Modifier.fillMaxWidth().heightIn(min = 60.dp)) { Text("Criar desafio", style = MaterialTheme.typography.titleMedium) }
        TextButton({
            // Lido só no toque: o aplicativo não olha a área de transferência por conta própria.
            val clip = context.getSystemService(ClipboardManager::class.java).primaryClip
            val text = if (clip != null && clip.itemCount > 0) clip.getItemAt(0).coerceToText(context).toString() else ""
            empty = Dare.parse(text) == null
            if (!empty) invited(text)
        }, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Tenho um convite") }
        if (empty) Text("Copie a mensagem inteira do convite e toque aqui de novo.", color = Cor.alerta)
    }
}
@Composable
private fun Bar(d: Dare, done: Double, color: androidx.compose.ui.graphics.Color = if (done >= d.target) Cor.mata else Cor.faixa) =
    LinearProgressIndicator({ (done / d.target).toFloat().coerceIn(0f, 1f) }, Modifier.fillMaxWidth().height(10.dp), color = color, trackColor = Cor.pisoAlto, drawStopIndicator = {})

@Composable
internal fun CreateDare(me: String, save: (Dare) -> Boolean, leave: () -> Unit) {
    BackHandler(onBack = leave)
    val today = remember { Dare.day(System.currentTimeMillis()) }
    var aim by rememberSaveable { mutableStateOf(Aim.DISTANCE) }
    var target by rememberSaveable { mutableIntStateOf(aim.start) }
    var length by rememberSaveable { mutableIntStateOf(30) }
    var name by rememberSaveable { mutableStateOf("") }
    var by by rememberSaveable { mutableStateOf(me) }
    var failed by remember { mutableStateOf(false) }
    // Alcance do controle conforme o prazo: 300 km numa semana já é muito para quase todo mundo.
    val top = when (aim) { Aim.DISTANCE -> if (length <= 7) 300 else if (length <= 30) 1000 else 2000; Aim.DAYS -> length; Aim.HOURS -> if (length <= 7) 30 else if (length <= 30) 100 else 300 }
    val value = target.coerceIn(aim.step, top)
    Frame("Criar desafio", leave, {
        Pill("Criar", Modifier.fillMaxWidth()) {
            val d = Dare.of(UUID.randomUUID().toString(), name.ifBlank { "$value ${aim.unit}" }, by, aim, value, today, today.plusDays(length - 1L))?.copy(me = Dare.clean(by, 24))
            failed = d == null || !save(d)
        }
    }) {
        Text("O que vale", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleMedium)
        Aim.entries.forEach { a -> Choice(a.title, aim == a) { aim = a; target = a.start } }
        Text("$value ${aim.unit}", color = Cor.faixa, style = MaterialTheme.typography.displayMedium.copy(fontFeatureSettings = TABULAR))
        Slider(value.toFloat(), { target = Math.round(it / aim.step) * aim.step }, Modifier.semantics { contentDescription = "Meta do desafio" }, valueRange = aim.step.toFloat()..top.toFloat())
        Text("Prazo, a partir de hoje", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleMedium)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { listOf(7 to "7 dias", 30 to "30 dias", 90 to "90 dias").forEach { (n, t) -> FilterChip(length == n, { length = n }, { Text(t) }, Modifier.heightIn(min = 48.dp)) } }
        OutlinedTextField(name, { name = it.take(40) }, Modifier.fillMaxWidth(), label = { Text("Nome do desafio") }, placeholder = { Text("$value ${aim.unit}") }, singleLine = true)
        OutlinedTextField(by, { by = it.take(24) }, Modifier.fillMaxWidth(), label = { Text("Seu nome, como os amigos veem") }, singleLine = true)
        Text("Velocidade não conta, para ninguém correr risco. Distância e tempo somam os pedais gravados no prazo.", color = Cor.giz, style = MaterialTheme.typography.bodyMedium)
        if (failed) Text("Não foi possível salvar. Verifique o espaço do aparelho.", color = Cor.alerta)
    }
}
@Composable
private fun Choice(text: String, on: Boolean, pick: () -> Unit) = Row(Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).background(if (on) Cor.pisoAlto else Cor.piso).clickable(onClick = pick).padding(horizontal = 6.dp), verticalAlignment = Alignment.CenterVertically) { RadioButton(on, pick); Text(text, style = MaterialTheme.typography.titleMedium) }

@Composable
internal fun DarePage(d: Dare, rides: List<RideSummary>, actions: DareActions, leave: () -> Unit) {
    BackHandler(onBack = leave)
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val now = System.currentTimeMillis()
    val done = d.done(rides, now)
    var removing by rememberSaveable { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    // Sem nome, os placares de dois amigos se confundiriam.
    var asking by rememberSaveable { mutableStateOf<Boolean?>(null) }
    fun share(signed: Dare, score: Boolean) { scope.launch { failed = !send(context, signed, if (score) done else null) } }
    Frame(d.name, leave, {
        Pill("Convidar amigos", Modifier.fillMaxWidth()) { if (d.me.isEmpty()) asking = false else share(d, false) }
        TextButton({ if (d.me.isEmpty()) asking = true else share(d, true) }, Modifier.fillMaxWidth().heightIn(min = 52.dp)) { Text("Enviar meu placar", style = MaterialTheme.typography.titleMedium) }
    }) {
        Column(Modifier.semantics(mergeDescendants = true) { }) {
            Row { Text(d.number(done), Modifier.alignByBaseline(), style = MaterialTheme.typography.displayLarge.copy(fontFeatureSettings = TABULAR)); Text(" de ${d.goal()}", Modifier.alignByBaseline(), color = Cor.giz, style = MaterialTheme.typography.titleLarge) }
            Text("${d.status(done, now)}. ${d.dates()}", color = if (done >= d.target) Cor.mata else Cor.giz)
        }
        Bar(d, done)
        if (d.by.isNotEmpty()) Text("Criado por ${d.by}", color = Cor.giz)
        Text("Placar", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
        (d.scores.map { Triple(it.name, it.done, it.at as Long?) } + Triple(if (d.me.isEmpty()) "Você" else "${d.me} (você)", done, null)).sortedByDescending { it.second }.forEachIndexed { i, (name, value, at) ->
            Column(Modifier.semantics(mergeDescendants = true) { }, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row { Text("${i + 1}. $name", Modifier.weight(1f), style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis); Text(d.amount(value), style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = TABULAR)) }
                Bar(d, value, if (at == null) Cor.faixa else Cor.mata)
                if (at != null) Text("Enviado em ${java.text.SimpleDateFormat("d/M, HH:mm", PT_BR).format(java.util.Date(at))}", color = Cor.giz, style = MaterialTheme.typography.bodySmall)
            }
        }
        Text(if (d.scores.isEmpty()) "Peça para cada amigo tocar em Enviar meu placar. Ao abrir o que eles mandarem, o placar aparece aqui." else "O placar de cada amigo é o último que ele enviou.", color = Cor.giz, style = MaterialTheme.typography.bodyMedium)
        if (failed) Text("Não foi possível criar o convite. Verifique o espaço do aparelho.", color = Cor.alerta)
        TextButton({ removing = true }, Modifier.heightIn(min = 48.dp)) { Text("Sair do desafio", color = Cor.alerta) }
    }
    asking?.let { score ->
        var name by rememberSaveable { mutableStateOf("") }
        AlertDialog({ asking = null }, title = { Text("Como os amigos chamam você?") }, text = { OutlinedTextField(name, { name = it.take(24) }, label = { Text("Seu nome") }, singleLine = true) },
            confirmButton = { TextButton({
                val named = d.copy(me = Dare.clean(name, 24))
                asking = null
                if (actions.save(named)) share(named, score) else failed = true
            }, enabled = Dare.clean(name, 24).isNotEmpty()) { Text("Enviar") } }, dismissButton = { TextButton({ asking = null }) { Text("Voltar") } })
    }
    if (removing) AlertDialog({ removing = false }, title = { Text("Sair do desafio?") }, text = { Text("Ele some deste aparelho. Seus pedais continuam, e os amigos não são avisados.") },
        confirmButton = { TextButton({ removing = false; leave(); actions.remove(d.id) }) { Text("Sair") } }, dismissButton = { TextButton({ removing = false }) { Text("Ficar") } })
}

/** Convite recebido. Nada entra sem a pessoa aceitar. */
@Composable
internal fun InvitePage(d: Dare, me: String, accept: (Dare) -> Boolean, leave: () -> Unit) {
    BackHandler(onBack = leave)
    val context = LocalContext.current
    var name by rememberSaveable { mutableStateOf(me) }
    var failed by remember { mutableStateOf(false) }
    val image = remember(d.id) { Poster.bitmap(context, art(d, null), 720).asImageBitmap() }
    val over = Dare.day(System.currentTimeMillis()) > d.to
    Frame("Você foi desafiado", leave, {
        if (!over) Pill("Aceitar desafio", Modifier.fillMaxWidth()) { failed = !accept(d.copy(me = Dare.clean(name, 24))) }
        TextButton(leave, Modifier.fillMaxWidth().heightIn(min = 52.dp)) { Text(if (over) "Voltar" else "Agora não") }
    }) {
        Image(image, "Convite: ${d.name}, ${d.goal()}, de ${d.dates()}", Modifier.align(Alignment.CenterHorizontally).widthIn(max = 340.dp).aspectRatio(Poster.W / Poster.H).clip(MaterialTheme.shapes.extraLarge), contentScale = ContentScale.Crop)
        if (over) Text("Este desafio já terminou.", color = Cor.alerta)
        else OutlinedTextField(name, { name = it.take(24) }, Modifier.fillMaxWidth(), label = { Text("Seu nome, como os amigos veem") }, singleLine = true)
        Text("Contam os pedais gravados no aplicativo entre ${d.dates().replace(" a ", " e ")}. Ninguém vê seus percursos.", color = Cor.giz)
        if (failed) Text("Não foi possível salvar. Verifique o espaço do aparelho.", color = Cor.alerta)
    }
}
