package br.com.pedalnexo

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Typeface
import android.media.Image
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import java.io.File
import java.io.IOException

/** Vídeo em pé de poucos segundos, com o percurso se desenhando. Feito no aparelho, sem enviar nada. Sem som, para a pessoa pôr a música dela na rede. */
internal object Video {
    const val W = 720
    const val H = 1280
    private const val FPS = 30
    private const val HOLD = 8
    private const val DRAW = 90
    private const val TOTAL = 165

    /** Quanto do percurso aparece em cada quadro: sai devagar, chega devagar e segura o resultado. */
    fun progress(frame: Int): Float {
        val t = ((frame - HOLD).toFloat() / DRAW).coerceIn(0f, 1f)
        return t * t * (3 - 2 * t)
    }

    @Throws(IOException::class)
    fun write(file: File, data: PosterData, face: Typeface, step: (Int) -> Unit) {
        val format = MediaFormat.createVideoFormat("video/avc", W, H).apply {
            setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
            setInteger(MediaFormat.KEY_BIT_RATE, 5_000_000); setInteger(MediaFormat.KEY_FRAME_RATE, FPS); setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
            setInteger(MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT709); setInteger(MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED)
            setInteger(MediaFormat.KEY_COLOR_TRANSFER, MediaFormat.COLOR_TRANSFER_SDR_VIDEO)
        }
        val bitmap = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val pixels = IntArray(W * H)
        val luma = ByteArray(W * H); val cb = ByteArray(W * H / 4); val cr = ByteArray(W * H / 4)
        var codec: MediaCodec? = null
        var muxer: MediaMuxer? = null
        var track = -1
        try {
            val encoder = MediaCodec.createEncoderByType("video/avc").also { codec = it }
            encoder.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
            encoder.start()
            val out = MediaMuxer(file.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4).also { muxer = it }
            val info = MediaCodec.BufferInfo()
            var frame = 0
            var drawn = -1f
            var ended = false
            var idle = 0
            while (!ended) {
                if (frame <= TOTAL) {
                    val slot = encoder.dequeueInputBuffer(10_000)
                    if (slot >= 0) {
                        val time = frame * 1_000_000L / FPS
                        if (frame == TOTAL) encoder.queueInputBuffer(slot, 0, 0, time, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                        else {
                            val at = progress(frame)
                            if (at != drawn) { Poster.draw(canvas, W.toFloat(), H.toFloat(), data, face, at, story = true); bitmap.getPixels(pixels, 0, W, 0, 0, W, H); planes(pixels, luma, cb, cr); drawn = at }
                            val image = encoder.getInputImage(slot) ?: throw IOException("sem imagem de entrada")
                            fill(image.planes[0], luma, W, H); fill(image.planes[1], cb, W / 2, H / 2); fill(image.planes[2], cr, W / 2, H / 2)
                            encoder.queueInputBuffer(slot, 0, W * H * 3 / 2, time, 0)
                            step(frame * 100 / TOTAL)
                        }
                        frame++
                    }
                }
                while (true) {
                    val slot = encoder.dequeueOutputBuffer(info, if (frame > TOTAL) 10_000 else 0)
                    if (slot == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { track = out.addTrack(encoder.outputFormat); out.start(); continue }
                    if (slot < 0) { if (++idle > 2_000) throw IOException("codificador parado"); break }
                    idle = 0
                    if (info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0 && info.size > 0) out.writeSampleData(track, encoder.getOutputBuffer(slot)!!, info)
                    encoder.releaseOutputBuffer(slot, false)
                    if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) { ended = true; break }
                }
            }
            out.stop()
        } catch (e: IllegalStateException) { throw IOException(e) } catch (e: IllegalArgumentException) { throw IOException(e) } finally {
            // Liberar pode falhar quando o codificador já morreu: o erro que importa é o primeiro.
            try { codec?.release() } catch (_: IllegalStateException) { }
            try { muxer?.release() } catch (_: IllegalStateException) { }
            bitmap.recycle()
        }
    }
    /** RGB para YCbCr BT.709, faixa limitada, com a cor na metade da resolução. */
    fun planes(rgb: IntArray, luma: ByteArray, cb: ByteArray, cr: ByteArray, w: Int = W, h: Int = H) {
        var i = 0
        for (y in 0 until h) for (x in 0 until w) {
            val c = rgb[i]; val r = c shr 16 and 255; val g = c shr 8 and 255; val b = c and 255
            luma[i++] = (16 + ((47 * r + 157 * g + 16 * b + 128) shr 8)).toByte()
            if (x and 1 == 0 && y and 1 == 0) {
                val k = y / 2 * (w / 2) + x / 2
                cb[k] = (128 + ((-26 * r - 86 * g + 112 * b + 128) shr 8)).toByte()
                cr[k] = (128 + ((112 * r - 102 * g - 10 * b + 128) shr 8)).toByte()
            }
        }
    }
    /** Cada fabricante arruma a memória do seu jeito: respeita o passo de linha e de ponto informados. */
    private fun fill(plane: Image.Plane, from: ByteArray, w: Int, h: Int) {
        val to = plane.buffer
        if (plane.pixelStride == 1) for (y in 0 until h) { to.position(y * plane.rowStride); to.put(from, y * w, w) }
        else for (y in 0 until h) { var at = y * plane.rowStride; val row = y * w; for (x in 0 until w) { to.put(at, from[row + x]); at += plane.pixelStride } }
    }
}
