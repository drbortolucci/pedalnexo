package br.com.pedalnexo

internal enum class SegmentDecision { ACCEPT, IGNORE, RESET, JUMP }
internal object RideFilter {
    const val MAX_SPEED = 35
    fun decide(seconds: Double, distance: Float, previousAccuracy: Float, accuracy: Float): SegmentDecision {
        if (!seconds.isFinite() || seconds <= 0 || !distance.isFinite() ||
            !previousAccuracy.isFinite() || !accuracy.isFinite() ||
            previousAccuracy !in 0f..25f || accuracy !in 0f..25f) return SegmentDecision.IGNORE
        if (seconds > 60) return SegmentDecision.RESET
        if (distance / seconds > MAX_SPEED) return SegmentDecision.JUMP
        if (distance < maxOf(3f, (previousAccuracy + accuracy)/2)) return SegmentDecision.IGNORE
        return SegmentDecision.ACCEPT
    }
}
/**
 * Salto impossível: ou este ponto está errado, ou o anterior estava (primeira posição ao ligar o GPS).
 * Três posições seguidas coerentes entre si confirmam o lugar novo. Antes, a âncora errada descartava até um minuto de pedal.
 */
internal class JumpGuard {
    private var count = 0
    fun jumped(coherentWithLastJump: Boolean): Boolean { count = if (coherentWithLastJump) count + 1 else 1; return count >= 3 }
    fun clear() { count = 0 }
}
