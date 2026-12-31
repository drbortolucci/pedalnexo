package br.com.pedalnexo

import org.junit.Assert.*
import org.junit.Test

class RideFilterTest {
    @Test fun validSegment() = assertEquals(SegmentDecision.ACCEPT, RideFilter.decide(5.0, 20f, 5f, 5f))
    @Test fun jitter() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(5.0, 2f, 5f, 5f))
    @Test fun impossibleSpeed() = assertEquals(SegmentDecision.JUMP, RideFilter.decide(1.0, 36f, 5f, 5f))
    @Test fun threeCoherentJumpsConfirmNewPlace() {
        val guard = JumpGuard()
        assertFalse(guard.jumped(false)); assertFalse(guard.jumped(true)); assertTrue(guard.jumped(true))
    }
    @Test fun scatteredJumpsNeverConfirm() {
        val guard = JumpGuard()
        repeat(10) { assertFalse(guard.jumped(false)) }
        guard.jumped(true); guard.clear(); assertFalse(guard.jumped(true))
    }
    @Test fun staleFix() = assertEquals(SegmentDecision.RESET, RideFilter.decide(61.0, 100f, 5f, 5f))
    @Test fun duplicateTimestamp() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(0.0, 20f, 5f, 5f))
    @Test fun poorAccuracy() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(5.0, 20f, 5f, 26f))
    @Test fun invalidDistance() = assertEquals(SegmentDecision.IGNORE, RideFilter.decide(5.0, Float.NaN, 5f, 5f))
}
