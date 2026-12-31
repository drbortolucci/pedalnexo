package br.com.pedalnexo

import org.junit.Assert.*
import org.junit.Test

class RideMetricsTest {
    private fun p(alt: Double?, segment: Int = 0) = TrackPoint(-23.3, -45.9, 0, 0f, alt, segment)
    @Test fun pausesDoNotCount() = assertEquals(50L, RideMetrics.activeSeconds(1_000, 10_000, 0, 61_000))
    @Test fun clockStopsWhilePaused() {
        assertEquals(20L, RideMetrics.activeSeconds(1_000, 0, 21_000, 61_000))
        assertEquals(20L, RideMetrics.activeSeconds(1_000, 0, 21_000, 999_000))
    }
    @Test fun neverNegative() {
        assertEquals(0L, RideMetrics.activeSeconds(10_000, 0, 0, 5_000))
        assertEquals(0L, RideMetrics.activeSeconds(0, 0, 0, 5_000))
    }
    @Test fun gainIgnoresGpsNoise() = assertEquals(0.0, RideMetrics.elevationGain(listOf(p(600.0), p(603.0), p(599.0), p(602.0)))!!, 0.01)
    @Test fun gainAddsOnlyClimbs() = assertEquals(30.0, RideMetrics.elevationGain(listOf(p(600.0), p(620.0), p(605.0), p(615.0)))!!, 0.01)
    @Test fun gainUnknownWithoutAltitude() { assertNull(RideMetrics.elevationGain(listOf(p(null), p(null)))); assertNull(RideMetrics.elevationGain(listOf(p(600.0)))) }
    @Test fun gapSplitsLine() = assertEquals(listOf(2, 1), RideMetrics.lines(listOf(p(null), p(null), p(null, 1))).map { it.size })
    @Test fun outlineKeepsNorthUpAndFits() {
        fun at(lat: Double, lon: Double, s: Int = 0) = TrackPoint(lat, lon, 0, 0f, null, s)
        val o = RideMetrics.outline(listOf(at(-23.30, -45.90), at(-23.32, -45.90), at(-23.33, -45.89, 1), at(-23.34, -45.89, 1)))
        assertEquals(2, o.size); assertTrue(o[0][0].second < o[1][1].second)
        o.flatten().forEach { (x, y) -> assertTrue(x in 0f..1f && y in 0f..1f) }
        assertTrue(RideMetrics.outline(listOf(at(1.0, 1.0), at(1.0, 1.0))).isEmpty()); assertTrue(RideMetrics.outline(emptyList()).isEmpty())
    }
    @Test fun formatsInPortuguese() {
        assertEquals("01:02:03", RideMetrics.clock(3723)); assertEquals("12,35", RideMetrics.km(12_346.0)); assertEquals("0,0", RideMetrics.kmh(RideMetrics.averageKmh(10.0, 0)))
    }
}
