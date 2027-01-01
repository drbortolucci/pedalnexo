package br.com.pedalnexo

import android.content.SharedPreferences
import android.os.Handler
import android.os.Looper
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors
import kotlinx.coroutines.launch

/** Conta e sincronização. O trabalho vai para uma fila de uma thread só; o estado muda na principal. A senha não é guardada. */
internal class Account(private val prefs: SharedPreferences, private val filesDir: File, private val changed: () -> Unit) {
    val available = BuildConfig.SUPABASE_URL.isNotEmpty()
    val testing = BuildConfig.TEST_ENVIRONMENT
    private val http = SupabaseHttp(BuildConfig.SUPABASE_URL, BuildConfig.SUPABASE_KEY)
    /** Leitura pública, sem a conta da pessoa. */
    val publicHttp: Http? get() = http.takeIf { available }
    private val auth = Auth(http)
    private val queue = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private var session by mutableStateOf(Session.load(prefs.getString("session", null)))
    var busy by mutableStateOf(false); private set
    var message by mutableStateOf(""); private set
    var failed by mutableStateOf(false); private set
    /** Sessão recusada pelo servidor: os dados da conta continuam na tela, mas é preciso entrar de novo para enviar. */
    private val expired get() = session?.refresh?.isEmpty() == true
    val email: String? get() = session?.email?.takeIf { !expired }
    val lastEmail: String get() = session?.email ?: ""
    var space = Space(filesDir, session?.userId); private set
    private var lastSync = 0L
    private var again = false

    private fun done(text: String, error: Boolean) { busy = false; message = text; failed = error }
    fun signIn(email: String, password: String) {
        if (busy) return
        busy = true; message = ""; failed = false
        queue.execute {
            val result = auth.signIn(email, password, System.currentTimeMillis())
            if (result is SignIn.Ok) Space(filesDir, result.session.userId).adopt(Space(filesDir, null))
            main.post {
                when (result) {
                    is SignIn.Fail -> done(result.message, true)
                    is SignIn.Ok -> { store(result.session); space = Space(filesDir, result.session.userId); changed(); busy = false; sync(true) }
                }
            }
        }
    }
    private fun store(s: Session?) { session = s; prefs.edit().putString("session", s?.toJson()).apply() }
    fun signOut() {
        val old = session ?: return
        if (busy) return
        store(null); space = Space(filesDir, null); done("Você saiu. Os dados da conta voltam quando você entrar de novo.", false); changed()
        queue.execute { auth.signOut(old) }
    }
    /** Exclui no servidor e, só depois da confirmação dele, apaga a cópia deste aparelho. */
    fun delete(password: String) {
        val old = session ?: return
        if (busy) return
        busy = true; message = ""; failed = false
        queue.execute {
            val problem = auth.deleteAccount(old, password, System.currentTimeMillis())
            if (problem == null) Space(filesDir, old.userId).root.deleteRecursively()
            main.post {
                if (problem != null) { done(problem, true); return@post }
                store(null); space = Space(filesDir, null); done("Conta excluída. Seus dados foram apagados.", false); changed()
            }
        }
    }
    /** [force] ignora o intervalo mínimo de 5 minutos entre sincronizações automáticas. */
    fun sync(force: Boolean = false) {
        val start = session?.takeIf { !expired } ?: return
        if (busy) { again = again || force; return }
        if (!force && System.currentTimeMillis() - lastSync < 300_000) return
        busy = true; failed = false; message = "Sincronizando"
        val target = space
        queue.execute {
            var current: Session? = start
            var text = ""
            var error = true
            try {
                val now = System.currentTimeMillis()
                if (start.expiresAt - now < 60_000) current = auth.refresh(start, now)
                val live = current
                if (live == null) text = "Sua sessão terminou. Entre de novo."
                else {
                    val result = try { SyncEngine(http, target, live.access, http).run() } catch (_: SignedOut) {
                        current = auth.refresh(live, now)
                        current?.let { SyncEngine(http, target, it.access, http).run() }
                    }
                    if (result == null) text = "Sua sessão terminou. Entre de novo."
                    else if (result.refused > 0) text = "${result.refused} ${if (result.refused == 1) "pedalada não foi aceita" else "pedaladas não foram aceitas"} pela conta. Os dados continuam neste aparelho."
                    else if (result.photosWaiting) text = "Bikes e pedaladas sincronizadas. Uma foto ainda não foi: tentaremos de novo."
                    else { error = false; text = "Tudo sincronizado às ${java.text.SimpleDateFormat("HH:mm", PT_BR).format(java.util.Date())}." }
                }
            } catch (_: IOException) { text = "Não foi possível sincronizar agora. Os dados estão salvos neste aparelho." }
            val after = current
            main.post {
                if (session != start) { busy = false; return@post }
                lastSync = System.currentTimeMillis()
                store(after ?: start.copy(access = "", refresh = "", expiresAt = 0))
                done(text, error); changed()
                if (again && after != null) { again = false; sync(true) }
            }
        }
    }
}

@Composable
internal fun AccountPage(account: Account, riding: Boolean, back: () -> Unit, openSite: () -> Unit) = Page {
    TextButton(back) { Text("Voltar") }
    Text("Sua conta", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
    if (!account.available) { Text("A conta ainda não está disponível nesta versão. Tudo continua salvo neste aparelho."); return@Page }
    if (account.testing) Text("Ambiente de homologação. Use só contas de teste.", color = MaterialTheme.colorScheme.error)
    val email = account.email
    if (email == null) {
        var user by rememberSaveable { mutableStateOf(account.lastEmail) }
        // A senha não usa rememberSaveable: não pode ir para o estado salvo pelo sistema.
        var password by remember { mutableStateOf("") }
        val ready = !account.busy && !riding && user.contains('@') && password.isNotEmpty()
        Text("Entre com a mesma conta do site. Suas bikes e pedaladas deste aparelho passam para ela.")
        OutlinedTextField(user, { user = it }, Modifier.fillMaxWidth(), label = { Text("E-mail") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Next))
        OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth(), label = { Text("Senha") }, singleLine = true, visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done), keyboardActions = KeyboardActions(onDone = { if (ready) account.signIn(user, password) }))
        if (riding) Text("Finalize o pedal antes de entrar.")
        Button({ account.signIn(user, password) }, Modifier.fillMaxWidth().heightIn(min = 52.dp), enabled = ready) { Text(if (account.busy) "Entrando" else "Entrar") }
        TextButton(openSite) { Text("Criar conta ou trocar senha no site") }
    } else {
        Text("Você entrou como $email.")
        Button({ account.sync(true) }, Modifier.fillMaxWidth().heightIn(min = 52.dp), enabled = !account.busy) { Text("Sincronizar agora") }
        Text("Bikes, manutenção e pedaladas vão para a sua conta. As fotos também, e só você vê.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (riding) Text("Finalize o pedal antes de sair.")
        TextButton({ account.signOut() }, enabled = !account.busy && !riding) { Text("Sair da conta") }
    }
    val context = androidx.compose.ui.platform.LocalContext.current
    val scope = rememberCoroutineScope()
    var exportFailed by remember { mutableStateOf(false) }
    var deleting by rememberSaveable { mutableStateOf(false) }
    Text("Seus dados", Modifier.padding(top = 16.dp).semantics { heading() }, style = MaterialTheme.typography.titleLarge)
    TextButton({ val root = account.space.root; scope.launch { exportFailed = !Export.share(context, "pedalnexo-meus-dados.zip", "application/zip", "Baixar meus dados") { f -> f.outputStream().use { Export.zip(root, it) } } } }) { Text("Baixar meus dados") }
    if (exportFailed) Text("Não foi possível criar o arquivo. Verifique o espaço do aparelho.", color = MaterialTheme.colorScheme.error)
    if (email != null) TextButton({ deleting = true }, enabled = !account.busy && !riding) { Text("Excluir minha conta", color = MaterialTheme.colorScheme.error) }
    if (deleting && email != null) {
        var password by remember { mutableStateOf("") }
        AlertDialog({ deleting = false }, title = { Text("Excluir sua conta?") },
            text = { Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("Apaga para sempre a conta, as pedaladas, as bikes, as fotos e o que você publicou no site. Também apaga deste aparelho. Não dá para desfazer.")
                OutlinedTextField(password, { password = it }, label = { Text("Sua senha") }, singleLine = true, visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password, imeAction = ImeAction.Done))
            } },
            confirmButton = { TextButton({ deleting = false; account.delete(password) }, enabled = password.isNotEmpty()) { Text("Excluir para sempre", color = MaterialTheme.colorScheme.error) } },
            dismissButton = { TextButton({ deleting = false }) { Text("Manter conta") } })
    }
    if (account.message.isNotEmpty()) Text(account.message, Modifier.semantics { liveRegion = LiveRegionMode.Polite }, color = if (account.failed) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurface)
}
