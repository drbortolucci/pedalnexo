package br.com.pedalnexo

import java.io.File
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class GarageTest {
    @get:Rule val folder = TemporaryFolder()
    private val now = 1_798_617_600_000L
    private val id = "10000000-0000-4000-8000-000000000001"
    private val other = "10000000-0000-4000-8000-000000000002"
    private fun bike(km: Double = 100.0) = Bike.create("MTB", "MTB", km, "", now, id)
    private fun ride(n: Int, at: Long, meters: Double, bike: String? = id) = RideSummary("r$n", at, 60, meters, bike)

    @Test fun onlyLaterRidesOfThisBikeCount() {
        val rides = listOf(ride(1, now + 1, 10_000.0), ride(1, now + 1, 10_000.0), ride(2, now - 1, 50_000.0), ride(3, now + 1, 7_000.0, other), ride(4, now + 1, 7_000.0, null))
        assertEquals(110.0, bike().kmNow(rides), 0.01)
    }
    @Test fun newBikeStartsWithCaresUpToDate() {
        assertEquals(200.0, bike(3_000.0).cares(3_000.0).first().left, 0.01)
        assertTrue(bike(100.0).cares(301.0).first().due)
        assertTrue(bike(100.0).cares(290.0).first().near)
    }
    @Test fun doneCareRestartsAndEntersHistory() {
        val done = bike().withCareDone(CARES[0], 301.0, now + 5)
        assertEquals(200.0, done.cares(301.0).first { it.care == CARES[0] }.left, 0.01)
        assertEquals(CARES[0].name, done.history.single().third)
        assertEquals("a leitura do odômetro não muda", now, done.readAt)
    }
    @Test fun unknownFieldsFromSiteSurvive() {
        val site = Bike.parse(JSONObject("""{"id":"$id","nome":"A","tipo":"MTB","km":5,"em":"2026-12-01T10:00:00.000Z","novo":{"x":1},"feitas":{},"historico":[]}"""))!!
        val changed = site.withKm(9.0, now)
        assertEquals(1, changed.toJson().getJSONObject("novo").getInt("x"))
        assertTrue(changed.updatedAt > site.updatedAt)
    }
    @Test fun storeSurvivesRestartAndDamage() {
        val dir = File(folder.root, "g")
        GarageStore(dir).put(bike()); GarageStore(dir).put(bike().withDetails("Nova", "Speed", "", now + 1))
        assertEquals("Nova", GarageStore(dir).load().single().name)
        assertTrue(GarageStore(dir).remove(id)!!.isEmpty())
        File(dir, "garagem.json").writeText("{ruim"); assertTrue(GarageStore(dir).load().isEmpty())
    }
    @Test fun linkingBikeMakesNewVersion() {
        val rides = RideStore(File(folder.root, "rides"))
        assertTrue(rides.finish(id, now, now + 60_000, 100.0))
        assertNull(rides.finished().single().bikeId)
        assertTrue(rides.setBike(id, other, now + 90_000))
        assertEquals(other, rides.finished().single().bikeId)
        val json = JSONObject(File(folder.root, "rides/$id.json").readText())
        assertEquals("2026-12-30T08:01:30Z", json.getString("atualizado_em"))
        assertFalse(rides.setBike(id, "x\"", now))
    }
    @Test fun readsBrazilianNumbers() {
        assertEquals(1234.5, parseKm("1.234,5")!!, 0.001); assertEquals(199.5, parseKm("199.5")!!, 0.001)
        assertNull(parseKm("-1")); assertNull(parseKm("abc"))
    }
    @Test fun mostUrgentAcrossBikes() {
        val b = Bike.create("Speed", "Speed", 0.0, "", now, other)
        assertEquals("Speed", mostUrgent(listOf(bike(), b), listOf(ride(1, now + 1, 250_000.0, other)))!!.bike.name)
        assertNull(mostUrgent(emptyList(), emptyList()))
    }
}
