package br.com.pedalnexo

import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import androidx.core.content.FileProvider
import java.io.File
import java.io.IOException
import java.io.OutputStream
import java.time.Instant
import java.util.Locale
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Os dados são da pessoa: saem em formatos que outros aplicativos abrem. */
internal object Export {
    private fun xml(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    /** GPX 1.1. Cada pausa ou perda de sinal abre outro trecho, para ninguém ligar os pontos com uma reta. */
    fun gpx(name: String, startedAt: Long, points: List<TrackPoint>): String = buildString {
        append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<gpx version=\"1.1\" creator=\"PedalNexo\" xmlns=\"http://www.topografix.com/GPX/1/1\">\n<trk><name>").append(xml(name)).append("</name><type>cycling</type>\n")
        RideMetrics.lines(points).forEach { line ->
            append("<trkseg>\n")
            line.forEach { p ->
                append(String.format(Locale.ROOT, "<trkpt lat=\"%.6f\" lon=\"%.6f\">", p.lat, p.lon))
                p.altitude?.let { append(String.format(Locale.ROOT, "<ele>%.1f</ele>", it)) }
                append("<time>").append(Instant.ofEpochMilli(startedAt + p.second * 1000)).append("</time></trkpt>\n")
            }
            append("</trkseg>\n")
        }
        append("</trk>\n</gpx>\n")
    }
    /** Só as pastas da pessoa. Sem conta, a raiz também guarda as pastas de outras contas, que não entram. */
    fun zip(root: File, out: OutputStream) = ZipOutputStream(out).use { zip ->
        for (folder in listOf("rides", "garage", "percursos", "desafios")) File(root, folder).listFiles()?.filter { it.isFile && !it.name.endsWith(".tmp") }?.sortedBy { it.name }?.forEach { f ->
            zip.putNextEntry(ZipEntry("$folder/${f.name}")); f.inputStream().use { it.copyTo(zip) }; zip.closeEntry()
        }
    }
    suspend fun share(context: Context, name: String, type: String, title: String, text: String? = null, write: (File) -> Unit): Boolean {
        val uri = withContext(Dispatchers.IO) {
            try {
                val file = File(File(context.cacheDir, "cartazes").apply { mkdirs() }, name)
                write(file)
                FileProvider.getUriForFile(context, "${context.packageName}.cartazes", file)
            } catch (_: IOException) { null }
        } ?: return false
        val send = Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        if (text != null) send.putExtra(Intent.EXTRA_TEXT, text)
        send.clipData = ClipData.newRawUri(title, uri)
        return try { context.startActivity(Intent.createChooser(send, title)); true } catch (_: ActivityNotFoundException) { false }
    }
}
