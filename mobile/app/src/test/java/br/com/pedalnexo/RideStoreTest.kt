package br.com.pedalnexo

import java.io.File
import java.util.Locale
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class RideStoreTest {
    @get:Rule val folder = TemporaryFolder()
    private val id = "10000000-0000-4000-8000-000000000001"
    private val other = "10000000-0000-4000-8000-000000000002"
    private val start = 1_798_617_600_000L
    private fun store() = RideStore(File(folder.root, "rides"))

    @Test fun erasedRideLeavesOnlyAMarkForTheAccount() {
        val s = store(); s.append(id, TrackPoint(-23.3, -45.9, 0, 5f)); s.append(id, TrackPoint(-23.301, -45.9, 10, 8f)); assertTrue(s.finish(id, start, start + 20_000, 111.0))
        assertTrue(s.erase(id, true, start + 90_000)); assertTrue(s.finished().isEmpty()); assertTrue(s.track(id).isEmpty())
        val mark = org.json.JSONObject(s.payloads().single().json)
        assertTrue(mark.getBoolean("excluida")); assertTrue(mark.isNull("trajeto")); assertEquals(0.0, mark.getDouble("distancia_m"), 0.0); assertEquals(20, mark.getInt("duracao_s"))
        assertEquals(start + 90_000, s.payloads().single().updatedAt)
    }
    @Test fun withoutAccountNothingIsLeft() {
        val s = store(); s.append(id, TrackPoint(-23.3, -45.9, 0, 5f)); s.finish(id, start, start + 20_000, 0.0)
        assertTrue(s.erase(id, false, start)); assertTrue(File(folder.root, "rides").list()!!.isEmpty()); assertFalse(s.erase("../x", false, start))
    }
    @Test fun gpxKeepsPausesAsGaps() {
        val g = Export.gpx("A & B", start, listOf(TrackPoint(-23.3, -45.9, 0, 5f, 600.0, 0), TrackPoint(-23.301, -45.9, 10, 5f, null, 0), TrackPoint(-23.302, -45.9, 70, 5f, null, 1)))
        val doc = javax.xml.parsers.DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(g.byteInputStream())
        assertEquals(2, doc.getElementsByTagName("trkseg").length); assertEquals(3, doc.getElementsByTagName("trkpt").length); assertEquals("A & B", doc.getElementsByTagName("name").item(0).textContent)
        assertEquals(java.time.Instant.ofEpochMilli(start + 70_000).toString(), doc.getElementsByTagName("time").item(2).textContent)
    }
    @Test fun exportNeverIncludesOtherAccounts() {
        store().append(id, TrackPoint(-23.3, -45.9, 0, 5f)); File(folder.root, "contas/$other/rides").mkdirs(); File(folder.root, "contas/$other/rides/$other.csv").writeText("x")
        val out = java.io.ByteArrayOutputStream(); Export.zip(folder.root, out)
        val zip = java.util.zip.ZipInputStream(out.toByteArray().inputStream()); assertEquals(listOf("rides/$id.csv"), generateSequence { zip.nextEntry }.map { it.name }.toList())
    }
    @Test fun trackSurvivesRestartAndTruncatedLine() {
        assertTrue(store().append(id, TrackPoint(-23.3, -45.9, 0, 5f)))
        assertTrue(store().append(id, TrackPoint(-23.301, -45.9, 10, 8f)))
        File(folder.root, "rides/$id.csv").appendText("-23.302,-45.9,2")
        assertEquals(listOf(0L, 10L), store().track(id).map { it.second })
    }
    @Test fun altitudeAndSegmentSurviveAndOldFilesStillOpen() {
        store().append(id, TrackPoint(-23.3, -45.9, 0, 5f, 612.34, 2))
        File(folder.root, "rides/$id.csv").appendText("-23.300000,-45.900000,9,4.00;\n")
        val (new, old) = store().track(id)
        assertEquals(612.3, new.altitude!!, 0.01); assertEquals(2, new.segment)
        assertNull(old.altitude); assertEquals(0, old.segment)
    }
    @Test fun pausedTimeIsNotDurationAndNeverExceedsPeriod() {
        store().finish(id, start, start + 100_000, 10.0, activeSeconds = 40)
        assertEquals(40L, store().finished().single().seconds)
        store().finish(id, start, start + 100_000, 10.0, activeSeconds = 900)
        assertEquals(100L, store().finished().single().seconds)
    }
    @Test fun finishingTwiceKeepsOneRide() {
        store().append(id, TrackPoint(-23.3, -45.9, 0, 5f))
        repeat(2) { assertTrue(store().finish(id, start, start + 3_600_000, 20_000.0)) }
        val ride = store().finished().single()
        assertEquals(20_000.0, ride.meters, 0.01)
        assertEquals(3600L, ride.seconds)
        assertEquals(20.0, ride.averageKmh, 0.01)
    }
    @Test fun payloadUsesDotDecimalsInPortuguese() {
        val previous = Locale.getDefault()
        try {
            Locale.setDefault(Locale("pt", "BR"))
            store().append(id, TrackPoint(-23.3, -45.9, 7, 5.5f))
            store().finish(id, start, start + 60_000, 123.45)
            val json = File(folder.root, "rides/$id.json").readText()
            assertTrue(json, json.contains("\"trajeto\":[[-23.300000,-45.900000,7]]"))
            assertTrue(json, json.contains("\"vel_max_ms\":5.50"))
        } finally { Locale.setDefault(previous) }
    }
    @Test fun clockMovedBackNeverGivesNegativeDuration() {
        assertTrue(store().finish(id, start, start - 5_000, 0.0))
        assertEquals(0L, store().finished().single().seconds)
    }
    @Test fun damagedFileDoesNotHideOthers() {
        store().finish(id, start, start + 1000, 1.0)
        store().finish(other, start + 5000, start + 9000, 2.0)
        File(folder.root, "rides/ruim.json").writeText("{")
        assertEquals(listOf(other, id), store().finished().map { it.id })
    }
    @Test fun rejectsUnsafeIdAndInvalidDistance() {
        assertFalse(store().append("../fora", TrackPoint(0.0, 0.0, 0, 0f)))
        assertFalse(store().finish(id, start, start, Double.NaN))
    }
    @Test fun thinKeepsFirstAndLast() {
        val points = List(12_000) { TrackPoint(0.0, 0.0, it.toLong(), 0f) }
        val kept = RideStore.thin(points)
        assertEquals(RideStore.MAX_POINTS, kept.size)
        assertEquals(0L, kept.first().second)
        assertEquals(11_999L, kept.last().second)
    }
}
