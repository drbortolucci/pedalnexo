package br.com.pedalnexo

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em

internal enum class PedalTab(val label: String, val icon: Int) {
    HOME("Início", R.drawable.ic_inicio), EXPLORE("Explorar", R.drawable.ic_explorar),
    POSTERS("Cartazes", R.drawable.ic_cartazes), GARAGE("Garagem", R.drawable.ic_garagem)
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
internal fun PedalShell(ride: RideState, actions: RideActions, dares: DareState, garage: GarageActions, account: Account, firstTime: Boolean, welcomed: () -> Unit,
    openPortal: (String) -> Boolean, openUrl: (String) -> Boolean) {
    var tab by rememberSaveable { mutableStateOf(PedalTab.HOME.name) }
    var portalError by rememberSaveable { mutableStateOf(false) }
    val context = LocalContext.current
    val articles = remember { Magazine.load(context) }
    var article by rememberSaveable { mutableStateOf<String?>(null) }
    var accountOpen by rememberSaveable { mutableStateOf(false) }
    var place by rememberSaveable { mutableStateOf<String?>(null) }
    var welcome by rememberSaveable { mutableStateOf(firstTime) }
    var cockpit by rememberSaveable { mutableStateOf(ride.active) }
    var shown by rememberSaveable { mutableStateOf<String?>(null) }
    var course by rememberSaveable { mutableStateOf<String?>(null) }
    var evolution by rememberSaveable { mutableStateOf(false) }
    var dare by rememberSaveable { mutableStateOf<String?>(null) }
    var creating by rememberSaveable { mutableStateOf(false) }
    val invited = remember(dares.invite) { dares.invite?.let(Dare::parse) }
    val known = invited?.let { (d, _) -> dares.list.firstOrNull { it.id == d.id } }
    // Placar de um desafio que já está aqui entra direto na lista; convite novo pergunta antes.
    LaunchedEffect(dares.invite) { if (invited != null && known != null) { invited.second?.let { dares.actions.save(known.with(it)) }; dares.setInvite(null); shown = null; course = null; evolution = false; dare = known.id } }
    var celebrate by rememberSaveable { mutableStateOf(false) }
    var wasActive by rememberSaveable { mutableStateOf(ride.active) }
    LaunchedEffect(ride.active) {
        if (wasActive && !ride.active) { ride.rides.firstOrNull()?.let { shown = it.id; celebrate = true }; cockpit = false }
        wasActive = ride.active
    }
    val reading = articles.firstOrNull { it.slug == article }
    val kind = Kind.entries.firstOrNull { it.path == place }
    val site: (String) -> Unit = { portalError = !openPortal(it) }
    val open: (String) -> Unit = { path -> if (Kind.entries.any { it.path == path }) place = path else site(path) }
    val showRide: (String) -> Unit = { celebrate = false; shown = it }
    val scrolls = PedalTab.entries.associateWith { rememberSaveable(it.name, saver = ScrollState.Saver) { ScrollState(0) } }
    val holder = rememberSaveableStateHolder()

    Box(Modifier.fillMaxSize().background(Cor.asfalto)) {
        AnimatedContent(when { welcome -> "boas-vindas"; cockpit -> "pedal"; invited != null && known == null -> "convite"; shown != null -> "cartaz:$shown"; creating -> "criar-desafio"; dare != null -> "desafio:$dare"; course != null -> "percurso:$course"; evolution -> "evolucao"; else -> "casa" }, Modifier.fillMaxSize(),
            transitionSpec = { (fadeIn() + slideInVertically { it / 8 }) togetherWith fadeOut() }, label = "tela") { screen ->
            when {
                screen == "boas-vindas" -> Welcome { welcome = false; welcomed() }
                screen == "pedal" -> Cockpit(ride, actions, !ride.active) { cockpit = false }
                screen.startsWith("cartaz:") -> ride.rides.firstOrNull { it.id == screen.removePrefix("cartaz:") }.let { r ->
                    if (r != null) RidePage(r, ride, actions, celebrate) { if (celebrate) tab = PedalTab.POSTERS.name; shown = null }
                    else LaunchedEffect(Unit) { shown = null }
                }
                screen.startsWith("percurso:") -> ride.courses.firstOrNull { it.id == screen.removePrefix("percurso:") }.let { c ->
                    if (c != null) CoursePage(c, actions, { course = null; cockpit = true }) { course = null } else LaunchedEffect(Unit) { course = null }
                }
                screen == "convite" -> invited?.let { (d, score) -> InvitePage(d, dares.me, { dares.actions.save(if (score == null) it else it.with(score)).also { ok -> if (ok) { dares.setInvite(null); shown = null; dare = d.id } } }) { dares.setInvite(null) } }
                screen == "criar-desafio" -> CreateDare(dares.me, { dares.actions.save(it).also { ok -> if (ok) { creating = false; dare = it.id } } }) { creating = false }
                screen.startsWith("desafio:") -> dares.list.firstOrNull { it.id == screen.removePrefix("desafio:") }.let { d -> if (d != null) DarePage(d, ride.rides, dares.actions) { dare = null } else LaunchedEffect(Unit) { dare = null } }
                screen == "evolucao" -> EvolutionPage(ride.rides, ride.goal, actions.setGoal) { evolution = false }
                else -> holder.SaveableStateProvider("casa") {
                    BackHandler(tab != PedalTab.HOME.name) { tab = PedalTab.HOME.name }
                    BackHandler(reading != null) { article = null }
                    BackHandler(kind != null) { place = null }
                    BackHandler(accountOpen) { accountOpen = false }
                    Column(Modifier.fillMaxSize().imePadding()) {
                        Box(Modifier.fillMaxWidth().weight(1f)) {
                            when {
                                accountOpen -> AccountPage(account, ride.active, { accountOpen = false }) { open("/entrar") }
                                kind != null -> DirectoryPage(kind, account.publicHttp, { place = null }, { openPortal(it) }) { openUrl(it) }
                                reading != null -> ArticlePage(reading, articles, { article = null }) { article = it }
                                tab == PedalTab.HOME.name -> Home(ride, actions, account, articles, scrolls.getValue(PedalTab.HOME), { accountOpen = true }, { article = it }, showRide, { cockpit = true }, { evolution = true }, { DareShelf(dares.list, ride.rides, { dare = it }, { creating = true }, dares.setInvite) }, { tab = it.name })
                                tab == PedalTab.EXPLORE.name -> Explore(scrolls.getValue(PedalTab.EXPLORE), open)
                                tab == PedalTab.POSTERS.name -> Collection(ride.rides, ride.courses, actions.track, { course = it }, showRide)
                                else -> GarageTab(ride.bikes, ride.rides, garage) { TextButton({ accountOpen = true }, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(if (account.email == null) "Entrar para guardar na sua conta" else "Conta e sincronização") } }
                            }
                            if (portalError) Text("Não foi possível abrir o navegador. Tente novamente.", Modifier.align(Alignment.BottomCenter).padding(20.dp).background(Cor.alerta, MaterialTheme.shapes.small).clickable { portalError = false }.padding(16.dp), color = Cor.asfalto)
                        }
                        if (!WindowInsets.isImeVisible) {
                            if (ride.active) LiveBar(ride) { cockpit = true }
                            BottomBar(if (accountOpen) null else tab, ride.active, { tab = it.name; portalError = false; accountOpen = false; article = null; place = null }) { cockpit = true }
                        }
                    }
                }
            }
        }
    }
}

/** O pedal está sempre a um toque, no alcance do polegar, em qualquer aba. */
@Composable
private fun BottomBar(current: String?, active: Boolean, select: (PedalTab) -> Unit, ride: () -> Unit) {
    val haptic = LocalHapticFeedback.current
    val label = figure(12.dp).copy(fontWeight = FontWeight.Bold, letterSpacing = 0.em)
    Box(Modifier.fillMaxWidth().background(Cor.piso).navigationBarsPadding()) {
        Row(Modifier.fillMaxWidth().height(68.dp)) {
            PedalTab.entries.forEachIndexed { i, item ->
                if (i == 2) Spacer(Modifier.width(92.dp))
                val on = current == item.name
                Column(Modifier.weight(1f).fillMaxHeight().clickable(role = Role.Tab) { select(item) }.semantics { selected = on }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(5.dp, Alignment.CenterVertically)) {
                    Icon(painterResource(item.icon), null, Modifier.size(25.dp), tint = if (on) Cor.faixa else Cor.giz)
                    Text(item.label, color = if (on) Cor.faixa else Cor.giz, style = label, maxLines = 1)
                }
            }
        }
        Column(Modifier.align(Alignment.TopCenter).offset(y = (-22).dp).clickable(null, null, role = Role.Button) { haptic.performHapticFeedback(HapticFeedbackType.LongPress); ride() }, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(1.dp)) {
            Box(Modifier.size(72.dp).background(Cor.asfalto, CircleShape).padding(5.dp).background(Cor.faixa, CircleShape), contentAlignment = Alignment.Center) {
                Icon(painterResource(R.drawable.ic_pedal), null, Modifier.size(38.dp), tint = Cor.asfalto)
            }
            Text(if (active) "Gravando" else "Pedalar", color = Cor.tinta, style = label.copy(fontWeight = FontWeight.Black), maxLines = 1)
        }
    }
}
@Composable
private fun LiveBar(ride: RideState, open: () -> Unit) =
    Row(Modifier.fillMaxWidth().clickable(onClick = open).background(Cor.faixa).padding(start = 20.dp, end = 20.dp, top = 14.dp, bottom = 32.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(if (ride.paused) "Pedal pausado" else "Gravando seu pedal", Modifier.weight(1f), color = Cor.asfalto, style = MaterialTheme.typography.titleMedium)
        Text("${RideMetrics.km(ride.meters)} km", color = Cor.asfalto, style = MaterialTheme.typography.titleMedium.copy(fontFeatureSettings = TABULAR, fontWeight = FontWeight.Black))
    }

@Composable
private fun Welcome(start: () -> Unit) {
    Column(Modifier.fillMaxSize().background(Cor.asfalto).statusBarsPadding().navigationBarsPadding().padding(horizontal = 24.dp, vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Box(Modifier.fillMaxWidth().weight(1f).padding(vertical = 12.dp), contentAlignment = Alignment.Center) { BlankPoster(1, Modifier.rotate(-3f).clip(MaterialTheme.shapes.extraLarge)) }
        Text("Todo pedal merece um cartaz", Modifier.semantics { heading() }, color = Color.White, style = MaterialTheme.typography.displaySmall)
        Text("Pedale com o PedalNexo gravando. No fim, o seu percurso, a subida e a hora do dia viram uma arte que é só sua.", color = Color.White, style = MaterialTheme.typography.bodyLarge)
        Text("Nada é publicado. Você decide o que compartilhar.", color = Color.White.copy(alpha = .8f), style = MaterialTheme.typography.bodyMedium)
        Pill("Começar", Modifier.fillMaxWidth(), action = start)
    }
}

@Composable
private fun Title(text: String, modifier: Modifier = Modifier) = Text(text, modifier.padding(horizontal = 20.dp).semantics { heading() }, style = MaterialTheme.typography.headlineSmall)

@Composable
private fun Home(ride: RideState, actions: RideActions, account: Account, articles: List<Article>, scroll: ScrollState, openAccount: () -> Unit, read: (String) -> Unit, showRide: (String) -> Unit, pedal: () -> Unit, evolve: () -> Unit, friends: @Composable () -> Unit, go: (PedalTab) -> Unit) = BoxWithConstraints(Modifier.fillMaxSize()) {
    val cover = (maxHeight * .46f).coerceAtLeast(240.dp)
    Column(Modifier.fillMaxSize().verticalScroll(scroll), verticalArrangement = Arrangement.spacedBy(18.dp)) {
        articles.firstOrNull()?.let { MagazineCover(it, cover, { scroll.value }, read) } ?: Spacer(Modifier.statusBarsPadding().height(56.dp))
        WeekStrip(ride.rides, ride.goal, evolve)
        Spacer(Modifier.height(6.dp))
        Title(if (ride.rides.isEmpty()) "O primeiro cartaz é seu" else "Seus cartazes")
        Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            ride.rides.take(8).forEach { r -> PosterThumb(r, posterNumber(r, ride.rides), actions.track, sealOf(r.id, ride.courses), Modifier.width(198.dp).clip(MaterialTheme.shapes.medium).clickable { showRide(r.id) }) }
            BlankPoster(ride.rides.size + 1, Modifier.width(if (ride.rides.isEmpty()) 260.dp else 198.dp).clip(MaterialTheme.shapes.medium).clickable(onClickLabel = "Pedalar", onClick = pedal))
        }
        Spacer(Modifier.height(6.dp))
        Title("Desafios de ${Challenges.month(System.currentTimeMillis())}")
        Box(Modifier.padding(horizontal = 20.dp)) { ChallengeRings(ride.rides) }
        Spacer(Modifier.height(6.dp))
        Title("Desafie seus amigos")
        friends()
        Spacer(Modifier.height(6.dp))
        Title("Garagem")
        val next = mostUrgent(ride.bikes, ride.rides)
        Row(Modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(MaterialTheme.shapes.large).background(Cor.piso).clickable { go(PedalTab.GARAGE) }.padding(18.dp), horizontalArrangement = Arrangement.spacedBy(16.dp), verticalAlignment = Alignment.CenterVertically) {
            BikeDrawing(Modifier.size(104.dp, 76.dp).background(Color(0xFF0B6B46), MaterialTheme.shapes.small).padding(6.dp))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (next == null) { Text("Adicione sua bike", style = MaterialTheme.typography.titleMedium); Text("Ela soma os quilômetros e avisa a hora de cada cuidado.", color = Cor.giz, style = MaterialTheme.typography.bodyMedium) }
                else { Text(next.bike.name, style = MaterialTheme.typography.titleMedium); Text(odometer(next.bike.kmNow(ride.rides)), color = Cor.faixa, style = MaterialTheme.typography.titleLarge); CareLine(next.state) }
            }
        }
        if (articles.size > 1) { Spacer(Modifier.height(6.dp)); Title("Mais da revista"); MagazineShelf(articles.drop(1), read) }
        Spacer(Modifier.height(40.dp))
    }
    Row(Modifier.fillMaxWidth().offset { IntOffset(0, -scroll.value) }.statusBarsPadding().padding(start = 20.dp, end = 12.dp, top = 6.dp, bottom = 18.dp), verticalAlignment = Alignment.CenterVertically) {
        Text("PedalNexo", Modifier.weight(1f), color = Color.White, style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Black))
        TextButton(openAccount, colors = ButtonDefaults.textButtonColors(contentColor = Color.White)) { Icon(painterResource(R.drawable.ic_conta), null, Modifier.size(20.dp)); Spacer(Modifier.width(6.dp)); Text(if (account.email == null) "Entrar" else "Minha conta") }
    }
    // Os ícones do sistema continuam legíveis quando o conteúdo passa por baixo.
    Box(Modifier.fillMaxWidth().windowInsetsTopHeight(WindowInsets.statusBars).background(Cor.asfalto.copy(alpha = .6f)))
}

@Composable
private fun WeekStrip(rides: List<RideSummary>, goal: Int, open: () -> Unit) = Column(Modifier.fillMaxWidth().clickable(onClick = open).padding(vertical = 4.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
    val week = remember(rides) { Progress.week(rides, System.currentTimeMillis()) }
    val top = maxOf(week.days.max(), 1.0)
    Row(Modifier.fillMaxWidth().padding(horizontal = 20.dp), verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(20.dp)) {
        Column(Modifier.weight(1f).semantics(mergeDescendants = true) { }, verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("Sua semana", color = Cor.giz, style = MaterialTheme.typography.labelLarge)
            Row { Text(oneDecimal(week.meters), Modifier.alignByBaseline(), color = Color.White, style = MaterialTheme.typography.displayMedium); Text(" km", Modifier.alignByBaseline(), color = Cor.giz, style = MaterialTheme.typography.titleMedium) }
            if (week.weeksInARow > 1) Text("${week.weeksInARow} semanas seguidas", color = Cor.faixa, style = MaterialTheme.typography.labelLarge)
        }
        Row(Modifier.width(168.dp).clearAndSetSemantics { }, horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Bottom) {
            week.days.forEachIndexed { i, meters ->
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Box(Modifier.fillMaxWidth().height(if (meters > 0) (12 + 52 * meters / top).dp else 6.dp).background(if (meters > 0) Cor.faixa else Cor.pisoAlto, CircleShape))
                    Text("STQQSSD"[i].toString(), color = if (i == week.today) Cor.faixa else Cor.giz, style = figure(13.dp).copy(fontWeight = FontWeight.Bold, letterSpacing = 0.em))
                }
            }
        }
    }
    if (goal > 0) LinearProgressIndicator({ (week.meters / (goal * 1000.0)).toFloat().coerceIn(0f, 1f) }, Modifier.fillMaxWidth().padding(horizontal = 20.dp).height(10.dp), color = if (week.meters >= goal * 1000) Cor.mata else Cor.faixa, trackColor = Cor.pisoAlto, drawStopIndicator = {})
    Text(when { goal == 0 -> "Ver evolução e escolher uma meta"; week.meters >= goal * 1000 -> "Meta de $goal km cumprida"; else -> "Faltam ${oneDecimal(goal * 1000 - week.meters + 99)} km para a meta de $goal" }, Modifier.padding(horizontal = 20.dp), color = Cor.faixa, style = MaterialTheme.typography.labelLarge)
}

@Composable
private fun Explore(scroll: ScrollState, open: (String) -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    Column(Modifier.fillMaxSize().verticalScroll(scroll).statusBarsPadding().padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("Para onde vamos?", Modifier.semantics { heading() }, style = MaterialTheme.typography.displaySmall)
        TextField(query, { query = it }, Modifier.fillMaxWidth(), label = { Text("Buscar serviços") }, singleLine = true, shape = CircleShape, leadingIcon = { Icon(painterResource(R.drawable.ic_explorar), null, Modifier.size(22.dp)) },
            colors = TextFieldDefaults.colors(focusedContainerColor = Cor.pisoAlto, unfocusedContainerColor = Cor.piso, focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent))
        val results = searchDestinations(query)
        val tiles = mapOf("/trilhas" to "floresta", "/eventos" to "estrada", "/grupos" to "", "/oficinas" to "corrente")
        if (query.isBlank()) portalDestinations.filter { it.path in tiles }.chunked(2).forEachIndexed { i, pair ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                pair.forEachIndexed { j, item -> Tile(item, tiles.getValue(item.path), Modifier.weight(if (i % 2 == j) 1.35f else 1f), open) }
            }
        }
        val rest = results.filter { query.isNotBlank() || it.path !in tiles }
        if (rest.isEmpty()) { Text("Nenhum serviço encontrado. Tente outro termo."); TextButton({ query = "" }) { Text("Limpar busca") } }
        else {
            if (query.isBlank()) Text("No site", Modifier.padding(top = 10.dp).semantics { heading() }, style = MaterialTheme.typography.headlineSmall)
            rest.forEach { item ->
                Row(Modifier.fillMaxWidth().clip(MaterialTheme.shapes.small).clickable { open(item.path) }.heightIn(min = 64.dp).padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) { Text(item.title, style = MaterialTheme.typography.titleMedium); Text(item.description, color = Cor.giz, style = MaterialTheme.typography.bodyMedium) }
                    Text(if (Kind.entries.any { it.path == item.path }) "Abrir" else "Abrir no site", color = Cor.faixa, style = MaterialTheme.typography.labelMedium)
                }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}
@Composable
private fun Tile(item: PortalDestination, scene: String, modifier: Modifier, open: (String) -> Unit) = Box(modifier.height(206.dp).clip(MaterialTheme.shapes.large).clickable { open(item.path) }) {
    if (scene.isEmpty()) BikeDrawing(Modifier.fillMaxSize().padding(bottom = 1.dp).background(Cor.ciclofaixa).padding(bottom = 50.dp)) else Scene(scene, Modifier.fillMaxSize().padding(bottom = 1.dp))
    Box(Modifier.fillMaxSize().background(Brush.verticalGradient(.38f to Color.Transparent, .78f to Cor.asfalto.copy(alpha = .88f), 1f to Cor.asfalto)))
    Column(Modifier.align(Alignment.BottomStart).padding(16.dp)) {
        Text(item.title, color = Color.White, style = MaterialTheme.typography.titleLarge)
        Text(item.description, color = Cor.tinta, style = MaterialTheme.typography.bodySmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
    }
}
