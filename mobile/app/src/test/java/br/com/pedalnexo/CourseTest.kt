package br.com.pedalnexo

import java.util.Random
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class CourseTest {
    @get:Rule val folder = TemporaryFolder()
    private val a = "10000000-0000-4000-8000-000000000001"
    private val b = "10000000-0000-4000-8000-000000000002"
    private fun point(x: Double, y: Double, second: Double) = TrackPoint(-23.3 + y / 111_195, -45.9 + x / (111_195 * cos(Math.toRadians(23.3))), second.toLong(), 5f)
    /** Volta circular de 200 m de raio (1257 m), a [speed] m/s, com ruído de GPS. */
    private fun circle(laps: Double, speed: Double, from: Long = 0, noise: Double = 0.0, back: Boolean = false, seed: Long = 1): List<TrackPoint> {
        val r = Random(seed); val seconds = (laps * 2 * Math.PI * 200 / speed).toInt()
        return List(seconds + 1) { s -> val t = s * speed / 200 * if (back) -1 else 1
            point(200 * sin(t) + r.nextGaussian() * noise, 200 * cos(t) + r.nextGaussian() * noise, (from + s).toDouble()) }
    }
    private fun line(from: Double, to: Double, speed: Double, at: Long = 0): List<TrackPoint> { val n = (kotlin.math.abs(to - from) / speed).toInt(); return List(n + 1) { point(from + (to - from) * it / n, 0.0, (at + it).toDouble()) } }
    private fun course(points: List<TrackPoint>, id: String = a) = Course.ofRide("Volta", RideSummary(id, 0, points.last().second, Course.length(points)), points)!!

    @Test fun fiveLapsBecomeACourseOfOne() {
        val c = course(circle(5.0, 5.0))
        assertEquals(1257.0, c.meters, 15.0); assertEquals(251.0, c.best.toDouble(), 3.0)
    }
    @Test fun openPathKeepsItsWholeLength() { assertEquals(2000.0, course(line(0.0, 2000.0, 5.0)).meters, 1.0) }
    @Test fun tooShortIsNotACourse() { assertNull(Course.ofRide("x", RideSummary(a, 0, 40, 200.0), line(0.0, 200.0, 5.0))) }
    @Test fun fasterLapIsAheadAllTheWayAndBecomesTheRecord() {
        val c = course(circle(1.0, 5.0)); val hunt = Hunt(listOf(c), b); val run = circle(1.0, 6.25, noise = 2.0)
        hunt.feed(run.take(run.size / 2))
        assertEquals(-25.0, hunt.leader!!.delta, 5.0)
        hunt.feed(run)
        val lap = hunt.laps.single()
        assertTrue(lap.record); assertEquals(201.0, lap.seconds.toDouble(), 4.0); assertEquals(251.0, lap.previous.toDouble(), 3.0)
        val saved = hunt.settle(1000).single()
        assertEquals(2, saved.attempts.size); assertEquals(lap.seconds, saved.best)
        assertTrue(saved.points.zipWithNext().all { (p, q) -> q.second >= p.second })
        assertEquals(100.0, saved.secondAt(saved.meters / 2), 5.0)
    }
    @Test fun slowerLapDoesNotChangeTheBestTime() {
        val c = course(circle(1.0, 5.0)); val hunt = Hunt(listOf(c), b).feed(circle(1.0, 4.0, noise = 2.0))
        assertFalse(hunt.laps.single().record); assertEquals(c.best, hunt.settle(0).single().best)
    }
    @Test fun everyLapOfALongRideCounts() {
        val c = course(circle(1.0, 5.0)); val hunt = Hunt(listOf(c), b).feed(circle(3.02, 5.5, noise = 2.0))
        assertEquals(3, hunt.laps.size); hunt.laps.forEach { assertEquals(228.0, it.seconds.toDouble(), 6.0) }
    }
    @Test fun oppositeDirectionAndOtherRoadsDoNotCount() {
        val c = course(circle(1.0, 5.0))
        assertTrue(Hunt(listOf(c), b).feed(circle(2.0, 6.0, back = true)).laps.isEmpty())
        val cut = circle(.4, 6.0); val leave = cut.last().second
        val out = List(200) { point(-900.0 - it * 6, 900.0, (leave + 1 + it).toDouble()) }
        val hunt = Hunt(listOf(c), b).feed(cut + out)
        assertTrue(hunt.laps.isEmpty()); assertNull(hunt.leader)
    }
    @Test fun waitingAtTheStartIsFreeAndStoppingInTheMiddleIsNot() {
        val c = course(circle(1.0, 5.0))
        val wait = List(60) { point(0.0, 200.0, it.toDouble()) }
        assertEquals(251.0, Hunt(listOf(c), b).feed(wait + circle(1.0, 5.0, 60)).laps.single().seconds.toDouble(), 5.0)
        val half = circle(.5, 5.0); val all = half + circle(1.0, 5.0).drop(half.size).map { it.copy(second = it.second + 90, segment = 1) }
        assertEquals(341.0, Hunt(listOf(c), b).feed(all).laps.single().seconds.toDouble(), 5.0)
    }
    @Test fun outAndBackOnTheSameStreetIsNotCutShort() {
        val go = line(0.0, 1000.0, 5.0); val all = go + line(995.0, 0.0, 5.0, go.last().second + 1)
        val c = course(all); assertEquals(2000.0, c.meters, 30.0)
        assertTrue(Hunt(listOf(c), b).feed(go).laps.isEmpty())
        assertEquals(400.0, Hunt(listOf(c), b).feed(all).laps.single().seconds.toDouble(), 12.0)
    }
    @Test fun sourceRideDoesNotRaceItself() {
        val ride = circle(2.02, 5.0); val c = course(ride)
        assertEquals(1, Hunt(listOf(c), a).feed(ride).laps.size)
    }
    @Test fun markedLapClosesOnlyWhenTheRiderComesBack() {
        assertNull(Course.closure(circle(.9, 5.0), false)); assertNotNull(Course.closure(circle(1.05, 5.0), false)); assertNull(Course.closure(line(0.0, 3000.0, 5.0), true))
    }
    @Test fun ghostFollowsTheBestTime() {
        val c = course(line(0.0, 2000.0, 5.0)); val (lat, lon) = c.placeAt(100.0); val p = point(500.0, 0.0, 0.0)
        assertEquals(0.0, hypot(lat - p.lat, lon - p.lon) * 111_195, 2.0)
    }
    @Test fun medalsCompareWithThePast() {
        val c = course(line(0.0, 2000.0, 5.0)).copy(attempts = listOf(Attempt("x", 0, 500), Attempt("y", 1, 488), Attempt("z", 2, 490)))
        assertEquals("Volta: tempo a bater 08:20", medals("x", listOf(c)).single().text)
        assertEquals("Volta em 08:08, recorde por 12 s", medals("y", listOf(c)).single().text)
        assertEquals("Volta em 08:10, a 2 s do recorde", medals("z", listOf(c)).single().text); assertTrue(medals("w", listOf(c)).isEmpty())
    }
    @Test fun survivesTheDiskAndIgnoresBrokenFiles() {
        val store = CourseStore(folder.root); val c = course(circle(1.0, 5.0)).copy(name = "Volta \"do\" lago")
        assertTrue(store.save(c)); folder.newFile("ruim.json").writeText("{"); assertEquals(listOf(c), store.load())
        assertTrue(store.remove(c.id)); assertTrue(store.load().isEmpty()); assertFalse(store.save(c.copy(id = "../x")))
    }
    @Test fun coursesFollowTheRiderIntoTheAccount() {
        val open = Space(folder.root, null); val own = Space(folder.root, a); val c = course(circle(1.0, 5.0))
        open.courses.save(c); own.adopt(open); assertEquals(listOf(c), own.courses.load()); assertTrue(open.courses.load().isEmpty())
    }
}
