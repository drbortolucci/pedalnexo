package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.time.Instant
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

/** Servidor falso com as regras do contrato. O teste contra Supabase real está em .github/workflows/android-sync-e2e.yml. */
private class FakeServer : Http, Files {
    val photos = mutableMapOf<String, ByteArray>()
    var photosDown = false
    override fun put(path: String, bytes: ByteArray, token: String): Boolean { if (photosDown || path.split("/")[1] !in bikes) return false; photos[path] = bytes; return true }
    override fun get(path: String, token: String) = photos[path]
    val bikes = mutableMapOf<String, JSONObject>()
    val rides = mutableMapOf<String, JSONObject>()
    var uploads = 0; var offline = false; var expired = false
    override fun send(method: String, path: String, body: String?, token: String?, prefer: String?): Reply {
        if (offline) throw IOException("sem rede")
        if (expired) return Reply(401, "{}")
        if (path.startsWith("/storage/v1/object/list")) { val p = JSONObject(body!!).getString("prefix") + "/"; return Reply(200, JSONArray(photos.keys.filter { it.startsWith(p) }.map { JSONObject().put("name", it.removePrefix(p)) }).toString()) }
        if (path.startsWith("/storage/v1/object/")) { val a = JSONObject(body!!).getJSONArray("prefixes"); for (i in 0 until a.length()) photos.remove(a.getString(i)); return Reply(200, "[]") }
        if (path.startsWith("/rest/v1/rpc")) {
            val items = JSONObject(body!!).getJSONArray("p_itens")
            return Reply(200, JSONArray((0 until items.length()).map { i ->
                uploads++
                val o = items.getJSONObject(i); val old = rides[o.getString("id")]
                val s = when {
                    old?.optBoolean("excluida") == true -> "excluida"
                    old?.getString("atualizado_em") == o.getString("atualizado_em") -> "igual"
                    old != null && Instant.parse(old.getString("atualizado_em")) > Instant.parse(o.getString("atualizado_em")) -> "antiga"
                    !o.isNull("bicicleta_id") && o.getString("bicicleta_id") !in bikes -> "bicicleta_ausente"
                    o.getDouble("distancia_m") > 35 * maxOf(1, o.getInt("duracao_s")) -> "invalida"
                    else -> { rides[o.getString("id")] = o; "gravada" }
                }
                JSONObject().put("id", o.getString("id")).put("situacao", s) }).toString())
        }
        if (path.startsWith("/rest/v1/bicicletas")) return when (method) {
            "GET" -> Reply(200, JSONArray(bikes.map { JSONObject().put("id", it.key).put("dados", it.value) }).toString())
            "DELETE" -> { bikes.remove(path.substringAfter("eq.")); Reply(204, "") }
            else -> { val a = JSONArray(body); for (i in 0 until a.length()) a.getJSONObject(i).let { bikes[it.getString("id")] = it.getJSONObject("dados") }; Reply(201, "") }
        }
        return Reply(200, JSONArray(if (path.contains("trajeto")) rides.values.filter { path.contains(it.getString("id")) } else if (path.contains("offset=0")) rides.values.toList() else emptyList<JSONObject>()).toString())
    }
}

class SyncTest {
    @get:Rule val folder = TemporaryFolder()
    private val now = 1_798_617_600_000L
    private val b1 = "10000000-0000-4000-8000-00000000000a"
    private val r1 = "20000000-0000-4000-8000-000000000001"
    private val user = "30000000-0000-4000-8000-000000000001"
    private val server = FakeServer()
    private fun phone(name: String) = Space(File(folder.root, name), user)
    private fun sync(s: Space) = SyncEngine(server, s, "t", server).run()
    private fun ride(s: Space, id: String = r1, bike: String? = b1, meters: Double = 1000.0) {
        s.rides.append(id, TrackPoint(-23.3, -45.9, 0, 5f, 600.0)); s.rides.append(id, TrackPoint(-23.31, -45.9, 100, 5f, 610.0))
        assertTrue(s.rides.finish(id, now, now + 200_000, meters, bikeId = bike))
    }
    @Test fun travelsBetweenPhonesOnce() {
        val a = phone("a"); val b = phone("b")
        a.garage.put(Bike.create("MTB", "MTB", 100.0, "", now - 10, b1)); ride(a)
        repeat(3) { assertEquals(0, sync(a).refused) }
        assertEquals("não reenvia o que já foi", 1, server.uploads)
        repeat(2) { sync(b) }
        assertEquals("MTB", b.garage.load().single().name)
        assertEquals(101.0, b.garage.load().single().kmNow(b.rides.finished()), 0.01)
        assertEquals(2, b.rides.track(r1).size)
        assertEquals("receber não gera envio", 1, server.uploads)
    }
    private fun photo(s: Space, text: String?, at: Long) {
        val b = s.garage.load().single().withPhoto(text != null, at)
        if (text != null) assertTrue(s.garage.setPhoto(b1, b.photoAt) { it.writeText(text); true })
        s.garage.put(b)
    }
    @Test fun photoTravelsIsReplacedAndRemoved() {
        val a = phone("a"); val b = phone("b")
        a.garage.put(Bike.create("X", "MTB", 1.0, "", now, b1)); photo(a, "um", now + 1); sync(a); sync(b)
        assertEquals("um", b.garage.photo(b1).readText())
        photo(b, "dois", now + 2); sync(b); sync(a)
        assertEquals("dois", a.garage.photo(b1).readText()); assertEquals("versão antiga apagada", 1, server.photos.size)
        photo(a, null, now + 3); a.garage.clearPhoto(b1); sync(a); sync(b)
        assertFalse(b.garage.photo(b1).exists()); assertTrue(server.photos.isEmpty())
    }
    @Test fun photoFailureKeepsTheRestAndRetries() {
        val a = phone("a"); a.garage.put(Bike.create("X", "MTB", 1.0, "", now, b1)); photo(a, "um", now + 1); ride(a)
        server.photosDown = true; assertTrue(sync(a).photosWaiting); assertEquals(1, server.rides.size)
        server.photosDown = false; assertFalse(sync(a).photosWaiting); assertEquals(1, server.photos.size)
    }
    @Test fun removingBikeRemovesItsPhotos() {
        val a = phone("a"); a.garage.put(Bike.create("X", "MTB", 1.0, "", now, b1)); photo(a, "um", now + 1); sync(a)
        a.garage.remove(b1); sync(a); assertTrue(server.photos.isEmpty())
    }
    @Test fun offlineKeepsDataAndRetries() {
        val a = phone("a"); ride(a, bike = null); server.offline = true
        assertThrows(IOException::class.java) { sync(a) }
        server.offline = false; sync(a)
        assertEquals(1, server.rides.size)
    }
    @Test fun newestEditWins() {
        val a = phone("a"); val b = phone("b")
        a.garage.put(Bike.create("Velha", "MTB", 1.0, "", now, b1)); sync(a); sync(b)
        b.garage.put(b.garage.load().single().withDetails("Nova", "MTB", "", now + 9)); sync(b); sync(a)
        assertEquals("Nova", a.garage.load().single().name)
    }
    @Test fun removedBikeDoesNotReturnAndRideStays() {
        val a = phone("a"); val b = phone("b")
        a.garage.put(Bike.create("X", "MTB", 1.0, "", now, b1)); ride(a); sync(a); sync(b)
        a.garage.remove(b1); sync(a)
        assertTrue(server.bikes.isEmpty())
        sync(b); assertTrue(b.garage.load().isEmpty()); assertEquals(1, b.rides.finished().size)
        assertTrue("não ressuscita", server.bikes.isEmpty())
    }
    @Test fun missingBikeUnlinksThenUploads() {
        val a = phone("a"); ride(a); sync(a); sync(a)
        assertTrue(server.rides[r1]!!.isNull("bicicleta_id"))
    }
    @Test fun refusedRideStaysAndIsNotRepeated() {
        val a = phone("a"); ride(a, bike = null, meters = 90_000.0)
        assertEquals(1, sync(a).refused); assertEquals(1, sync(a).refused)
        assertEquals(1, server.uploads); assertEquals(1, a.rides.finished().size)
    }
    @Test fun deletedOnServerIsDeletedHere() {
        val a = phone("a"); ride(a, bike = null); sync(a)
        server.rides[r1] = JSONObject(server.rides[r1].toString()).put("excluida", true); sync(a)
        assertTrue(a.rides.finished().isEmpty()); assertTrue(a.rides.track(r1).isEmpty())
    }
    @Test fun expiredSessionIsReported() { server.expired = true; assertThrows(SignedOut::class.java) { sync(phone("a")) } }
    @Test fun signingInAdoptsLocalDataAndAccountsStayApart() {
        val files = File(folder.root, "f"); val anonymous = Space(files, null); val mine = Space(files, user)
        anonymous.garage.put(Bike.create("Local", "MTB", 1.0, "", now, b1)); ride(anonymous); anonymous.garage.photo(b1).writeText("foto")
        repeat(2) { mine.adopt(Space(files, null)) }
        assertEquals(1, mine.garage.load().size); assertEquals(1, mine.rides.finished().size); assertEquals(2, mine.rides.track(r1).size); assertTrue(mine.garage.photo(b1).exists())
        assertTrue(anonymous.garage.load().isEmpty()); assertTrue(anonymous.rides.finished().isEmpty())
        val other = Space(files, "30000000-0000-4000-8000-000000000002"); assertTrue(other.garage.load().isEmpty()); assertTrue(other.rides.finished().isEmpty())
    }
    @Test fun authMessagesAndNetworkFailureKeepSession() {
        val s = Session(user, "a@exemplo.test", "a", "r", 0)
        assertEquals(s, Session.load(s.toJson()))
        assertNull(Auth { _, _, _, _, _ -> Reply(400, "{}") }.refresh(s, now))
        assertThrows(IOException::class.java) { Auth { _, _, _, _, _ -> Reply(503, "") }.refresh(s, now) }
        assertEquals("E-mail ou senha não conferem.", (Auth { _, _, _, _, _ -> Reply(400, "{\"error_code\":\"invalid_credentials\"}") }.signIn("a", "b", now) as SignIn.Fail).message)
    }
}
