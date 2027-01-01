package br.com.pedalnexo

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener

/** O que a voz diz. Frases curtas, para entender com vento. */
internal object Speech {
    private fun count(n: Long, one: String, many: String) = if (n == 1L) "1 $one" else "$n $many"
    fun time(seconds: Long): String {
        val h = seconds / 3600; val m = seconds / 60 % 60; val s = seconds % 60
        val parts = listOfNotNull(if (h > 0) count(h, "hora", "horas") else null, if (m > 0) count(m, "minuto", "minutos") else null, if (h == 0L && (s > 0 || m == 0L)) count(s, "segundo", "segundos") else null)
        return parts.joinToString(" e ").ifEmpty { "0 segundos" }
    }
    fun kilometer(km: Int, seconds: Long, averageKmh: Double, delta: Int?): String = buildString {
        append(count(km.toLong(), "quilômetro", "quilômetros")).append(". ").append(time(seconds)).append(". Média de ").append(Math.round(averageKmh)).append(" por hora.")
        when { delta == null -> Unit; delta == 0 -> append(" Empatado com o seu melhor."); delta < 0 -> append(" ${time(-delta.toLong())} à frente do seu melhor."); else -> append(" ${time(delta.toLong())} atrás do seu melhor.") }
    }
    fun lap(lap: Lap): String = when {
        lap.record -> "Recorde em ${lap.course.name}! ${time(lap.seconds)}. ${time(lap.previous - lap.seconds)} mais rápido."
        lap.seconds == lap.previous -> "${lap.course.name} em ${time(lap.seconds)}. Igualou o recorde."
        else -> "${lap.course.name} em ${time(lap.seconds)}. ${time(lap.seconds - lap.previous)} acima do recorde."
    }
}

/** Fala por cima da música, baixando o volume dela só durante a frase. Sem voz em português no aparelho, fica em silêncio. */
internal class Voice(context: Context) {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val attributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
    private val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attributes).build()
    private var ready = false
    private var waiting: String? = null
    private val engine: TextToSpeech = TextToSpeech(context.applicationContext) { status -> if (status == TextToSpeech.SUCCESS) start() }
    private fun start() {
        ready = engine.setLanguage(PT_BR) >= TextToSpeech.LANG_AVAILABLE
        if (!ready) return
        engine.setAudioAttributes(attributes)
        engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) = Unit
            override fun onDone(id: String?) { if (!engine.isSpeaking) audio.abandonAudioFocusRequest(focus) }
            @Deprecated("Exigido pela classe") override fun onError(id: String?) { audio.abandonAudioFocusRequest(focus) }
        })
        waiting?.let(::say); waiting = null
    }
    fun say(text: String) {
        if (!ready) { waiting = text; return }
        audio.requestAudioFocus(focus)
        engine.speak(text, TextToSpeech.QUEUE_ADD, Bundle(), text.hashCode().toString())
    }
    fun close() { audio.abandonAudioFocusRequest(focus); engine.shutdown() }
}
