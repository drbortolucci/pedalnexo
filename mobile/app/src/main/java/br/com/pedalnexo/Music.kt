package br.com.pedalnexo

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.view.KeyEvent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay

/**
 * Comanda o app de música que a pessoa já usa, com as mesmas teclas de um fone de ouvido.
 * Não pede permissão, não toca nada por conta própria e não sabe o que está tocando.
 */
private class Player(private val context: Context) {
    private val audio = context.getSystemService(AudioManager::class.java)
    val playing get() = audio.isMusicActive
    fun press(key: Int) { audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, key)); audio.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, key)) }
    /** Com mais de um app de música, o Android pergunta qual. */
    fun openApp(): Boolean = try {
        context.startActivity(Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_MUSIC).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); true
    } catch (_: ActivityNotFoundException) { false }
}

@Composable
internal fun MusicBar(voice: Boolean, setVoice: (Boolean) -> Unit, modifier: Modifier = Modifier) {
    val context = LocalContext.current
    val player = remember { Player(context.applicationContext) }
    var playing by remember { mutableStateOf(player.playing) }
    var missing by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { while (true) { delay(700); playing = player.playing } }
    Column(modifier.background(Cor.asfalto.copy(alpha = .94f), MaterialTheme.shapes.large).padding(8.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            Key(R.drawable.ic_anterior, "Música anterior") { player.press(KeyEvent.KEYCODE_MEDIA_PREVIOUS) }
            Key(if (playing) R.drawable.ic_pausar else R.drawable.ic_tocar, if (playing) "Pausar música" else "Tocar música") { player.press(KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE) }
            Key(R.drawable.ic_proxima, "Próxima música") { player.press(KeyEvent.KEYCODE_MEDIA_NEXT) }
            TextButton({ missing = !player.openApp() }, Modifier.heightIn(min = 56.dp)) { Text("Escolher") }
        }
        Row(Modifier.fillMaxWidth().padding(start = 12.dp, end = 8.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("Voz a cada quilômetro", Modifier.weight(1f), color = Color.White, style = MaterialTheme.typography.labelLarge)
            Switch(voice, setVoice, Modifier.semantics { contentDescription = "Voz a cada quilômetro" })
        }
        val hint = when { missing -> "Nenhum app de música encontrado. Abra o seu, dê o play e volte."; !playing -> "Deixe um ouvido livre para o trânsito."; else -> null }
        if (hint != null) Text(hint, Modifier.padding(horizontal = 8.dp, vertical = 4.dp), color = Cor.giz, style = figure(13.dp).copy(fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold, letterSpacing = androidx.compose.ui.unit.TextUnit.Unspecified))
    }
}
@Composable
private fun Key(icon: Int, label: String, press: () -> Unit) = IconButton(press, Modifier.size(60.dp)) { Icon(painterResource(icon), label, Modifier.size(30.dp), tint = Color.White) }
