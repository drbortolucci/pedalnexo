package br.com.pedalnexo

import org.junit.Assert.assertEquals
import org.junit.Test

class RideFilterTest {
    @Test fun validSegment() = assertEquals(SegmentDecision.ACCEPT, RideFilter.decide(5.0, 20f, 5f, 5f))
    @Test fun jitter() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(5.0, 2f, 5f, 5f))
    @Test fun impossibleSpeed() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(1.0, 36f, 5f, 5f))
    @Test fun staleFix() = assertEquals(SegmentDecision.RESET, RideFilter.decide(61.0, 100f, 5f, 5f))
    @Test fun duplicateTimestamp() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(0.0, 20f, 5f, 5f))
    @Test fun poorAccuracy() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(5.0, 20f, 5f, 26f))
    @Test fun invalidDistance() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(5.0, Float.NaN, 5f, 5f))
}
