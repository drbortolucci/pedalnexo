package br.com.pedalnexo

internal enum class SegmentDecision { ACCEPT, IGNORE, RESET }
internal object RideFilter {
    fun decide(seconds: Double, distance: Float, previousAccuracy: Float, accuracy: Float): SegmentDecision {
        if (!seconds.isFinite() || seconds <= 0 || !distance.isFinite() ||
            !previousAccuracy.isFinite() || !accuracy.isFinite() ||
            previousAccuracy !in 0f..25f || accuracy !in 0f..25f) return SegmentDecision.IGNORE
        if (seconds > 60) return SegmentDecision.RESET
        if (distance < maxOf(3f, (previousAccuracy + accuracy)/2) || distance / seconds > 35)
            return SegmentDecision.IGNORE
        return SegmentDecision.ACCEPT
    }
}
