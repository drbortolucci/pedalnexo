package br.com.pedalnexo

import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.UUID
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

internal data class Reply(val code: Int, val body: String) { val ok get() = code in 200..299 }
internal fun interface Http { @Throws(IOException::class) fun send(method: String, path: String, body: String?, token: String?, prefer: String?): Reply }

/** Fotos no armazenamento privado da conta. */
internal interface Files {
    @Throws(IOException::class) fun put(path: String, bytes: ByteArray, token: String): Boolean
    /** Nulo quando o arquivo não existe (ainda) na conta. */
    @Throws(IOException::class) fun get(path: String, token: String): ByteArray?
}

/** Só a chave publicável e o token da pessoa. `service_role` nunca entra no app. */
internal class SupabaseHttp(private val base: String, private val key: String) : Http, Files {
    private fun open(method: String, path: String, token: String) = (URL("$base/storage/v1/object/$path").openConnection() as HttpURLConnection).apply {
        requestMethod = method; connectTimeout = 15_000; readTimeout = 60_000; setRequestProperty("apikey", key); setRequestProperty("Authorization", "Bearer $token") }
    override fun put(path: String, bytes: ByteArray, token: String): Boolean {
        val c = open("POST", "garagem/$path", token)
        try {
            c.setRequestProperty("Content-Type", "image/jpeg"); c.setRequestProperty("Cache-Control", "max-age=31536000")
            c.doOutput = true; c.setFixedLengthStreamingMode(bytes.size); c.outputStream.use { it.write(bytes) }
            // Já existir com o mesmo nome é a mesma versão: um envio anterior chegou e a resposta se perdeu.
            return c.responseCode in 200..299 || (c.errorStream?.use { it.readBytes().decodeToString() } ?: "").contains("Duplicate")
        } finally { c.disconnect() }
    }
    override fun get(path: String, token: String): ByteArray? {
        val c = open("GET", "authenticated/garagem/$path", token)
        try { return if (c.responseCode in 200..299) c.inputStream.use { it.readBytes() } else null } finally { c.disconnect() }
    }
    override fun send(method: String, path: String, body: String?, token: String?, prefer: String?): Reply {
        val c = URL(base + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = method; c.connectTimeout = 15_000; c.readTimeout = 30_000
            c.setRequestProperty("apikey", key)
            if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
            if (prefer != null) c.setRequestProperty("Prefer", prefer)
            if (body != null) { c.doOutput = true; c.setRequestProperty("Content-Type", "application/json"); c.outputStream.use { it.write(body.toByteArray()) } }
            val code = c.responseCode
            return Reply(code, (if (code < 400) c.inputStream else c.errorStream)?.use { it.readBytes().decodeToString() } ?: "")
        } finally { c.disconnect() }
    }
}

internal data class Session(val userId: String, val email: String, val access: String, val refresh: String, val expiresAt: Long) {
    fun toJson(): String = JSONObject().put("u", userId).put("e", email).put("a", access).put("r", refresh).put("x", expiresAt).toString()
    companion object {
        fun load(s: String?): Session? = try { s?.let { JSONObject(it) }?.let { Session(it.getString("u"), it.getString("e"), it.getString("a"), it.getString("r"), it.getLong("x")) } } catch (_: JSONException) { null }
        fun fromAuth(body: String, now: Long): Session? = try {
            val o = JSONObject(body); val u = o.getJSONObject("user")
            // O id vira nome de pasta: só aceita uuid.
            Session(UUID.fromString(u.getString("id")).toString(), u.optString("email"), o.getString("access_token"), o.getString("refresh_token"), now + o.optLong("expires_in", 3600) * 1000)
        } catch (_: JSONException) { null } catch (_: IllegalArgumentException) { null }
    }
}
internal sealed interface SignIn { data class Ok(val session: Session) : SignIn; data class Fail(val message: String) : SignIn }
internal class Auth(private val http: Http) {
    fun signIn(email: String, password: String, now: Long): SignIn = try {
        val r = http.send("POST", "/auth/v1/token?grant_type=password", JSONObject().put("email", email.trim()).put("password", password).toString(), null, null)
        val session = if (r.ok) Session.fromAuth(r.body, now) else null
        if (session != null) SignIn.Ok(session) else SignIn.Fail(when {
            r.body.contains("email_not_confirmed") -> "Confirme seu e-mail pelo link que enviamos antes de entrar."
            r.code == 400 -> "E-mail ou senha não conferem."
            r.code == 429 -> "Muitas tentativas. Aguarde alguns minutos."
            else -> "Não deu certo agora. Tente de novo."
        })
    } catch (_: IOException) { SignIn.Fail("Sem conexão. Verifique a internet e tente de novo.") }
    /** Nulo só quando o servidor recusou a sessão. Falta de rede lança e a sessão continua valendo. */
    @Throws(IOException::class)
    fun refresh(s: Session, now: Long): Session? {
        val r = http.send("POST", "/auth/v1/token?grant_type=refresh_token", JSONObject().put("refresh_token", s.refresh).toString(), null, null)
        if (r.ok) return Session.fromAuth(r.body, now)?.takeIf { it.userId == s.userId }
        if (r.code in 400..403) return null
        throw IOException("auth ${r.code}")
    }
    /** Nulo quando deu certo. Entra de novo com a senha: o servidor só apaga com senha digitada há pouco. */
    fun deleteAccount(s: Session, password: String, now: Long): String? {
        val fresh = when (val r = signIn(s.email, password, now)) { is SignIn.Ok -> r.session; is SignIn.Fail -> return if (r.message.startsWith("E-mail ou senha")) "A senha não confere." else r.message }
        if (fresh.userId != s.userId) return "Essa senha é de outra conta."
        return try {
            val r = http.send("POST", "/rest/v1/rpc/excluir_minha_conta", "{}", fresh.access, null)
            when {
                r.ok -> null
                r.body.contains("conta administradora") -> "Esta conta administra o painel. Passe a administração antes de excluir."
                else -> "Não foi possível excluir agora. Nada foi apagado. Tente de novo ou peça pela página de privacidade do site."
            }
        } catch (_: IOException) { "Sem conexão. Nada foi apagado. Tente de novo com internet." }
    }
    fun signOut(s: Session) { try { http.send("POST", "/auth/v1/logout?scope=local", "{}", s.access, null) } catch (_: IOException) { } }
}

/** Pastas de quem está usando. Sem conta, os dados ficam na pasta comum; cada conta tem a sua, para uma não ver nem enviar a da outra. */
internal class Space(filesDir: File, val userId: String?) {
    val root: File = if (userId == null) filesDir else File(filesDir, "contas/$userId")
    val rides = RideStore(File(root, "rides"))
    val garage = GarageStore(File(root, "garage"))
    val courses = CourseStore(File(root, "percursos"))
    val dares = DareStore(File(root, "desafios"))
    val marks = File(root, "sync.json")
    /** Ao entrar, o que foi feito sem conta passa para a conta. Repetir depois de uma queda continua de onde parou. */
    fun adopt(from: Space) {
        if (from.root == root) return
        val mine = garage.load()
        from.garage.load().filter { b -> mine.none { it.id == b.id } }.forEach { garage.put(it) }
        for (name in listOf("garage", "rides", "percursos", "desafios")) File(from.root, name).listFiles()?.forEach { f ->
            if (f.name == "garagem.json" || f.name.endsWith(".tmp")) return@forEach
            val to = File(File(root, name).apply { mkdirs() }, f.name)
            if (to.exists() || f.renameTo(to)) f.delete()
        }
        if (from.garage.load().all { b -> garage.load().any { it.id == b.id } }) File(from.root, "garage/garagem.json").delete()
    }
}

internal data class SyncResult(val refused: Int, val photosWaiting: Boolean = false)
internal class SignedOut : IOException("sessão encerrada")

/** Contrato v1 de docs/SINCRONIZACAO.md. Bicicletas antes de pedaladas; repetir é seguro. */
internal class SyncEngine(private val http: Http, private val space: Space, private val token: String, private val files: Files? = null) {
    private val marks = try { JSONObject(space.marks.readText()) } catch (_: IOException) { JSONObject() } catch (_: JSONException) { JSONObject() }
    private fun part(name: String) = marks.optJSONObject(name) ?: JSONObject().also { marks.put(name, it) }
    private fun saveMarks() { space.marks.parentFile?.mkdirs(); val t = File(space.marks.path + ".tmp"); t.writeText(marks.toString()); t.renameTo(space.marks) }
    private fun call(method: String, path: String, body: String? = null, prefer: String? = null): String {
        val r = http.send(method, path, body, token, prefer)
        if (r.code == 401) throw SignedOut()
        if (!r.ok) throw IOException("${path.substringBefore('?')} ${r.code}")
        return r.body
    }

    @Throws(IOException::class)
    fun run(): SyncResult = try { bikes(); val refused = upload(); download(); SyncResult(refused, !photos()) } catch (e: JSONException) { throw IOException(e) } finally { saveMarks() }

    private fun bikes() {
        val sent = part("bikes")
        val remote = array(call("GET", "/rest/v1/bicicletas?select=id,dados&empresa_id=eq.$COMPANY&limit=1000")).mapNotNull { row -> Bike.parse(row.optJSONObject("dados")?.put("id", row.optString("id"))) }.associateBy { it.id }.toMutableMap()
        // Removida aqui depois de já ter ido para a conta: remove lá também.
        val here = space.garage.load().map { it.id }.toSet()
        for (id in sent.keys().asSequence().toList()) if (id !in here) {
            if (id in remote) { deletePhotos(id, null); call("DELETE", "/rest/v1/bicicletas?id=eq.$id"); remote.remove(id) }
            sent.remove(id)
        }
        val up = mutableListOf<Bike>()
        for (bike in space.garage.load()) {
            val there = remote[bike.id]
            when {
                there != null && there.updatedAt > bike.updatedAt -> Unit
                there != null && there.updatedAt == bike.updatedAt -> sent.put(bike.id, bike.updatedAt)
                // Já esteve na conta e sumiu de lá: foi removida em outro aparelho.
                there == null && sent.has(bike.id) -> { space.garage.remove(bike.id); sent.remove(bike.id) }
                else -> up += bike
            }
        }
        if (up.isNotEmpty()) {
            call("POST", "/rest/v1/bicicletas?on_conflict=id", JSONArray(up.map { JSONObject().put("id", it.id).put("dados", it.toJson()).put("atualizado_em", it.updatedAt).put("empresa_id", COMPANY) }).toString(), "resolution=merge-duplicates,return=minimal")
            up.forEach { sent.put(it.id, it.updatedAt) }
        }
        for (bike in remote.values) if (space.garage.putIfNewer(bike)) sent.put(bike.id, bike.updatedAt)
    }

    private fun version(photoAt: String) = photoAt.filter { it.isDigit() }.take(20)
    /** Apaga as versões da foto, menos [keep]. */
    private fun deletePhotos(bike: String, keep: String?) {
        if (files == null) return
        val folder = "${space.userId}/$bike"
        val old = array(call("POST", "/storage/v1/object/list/garagem", JSONObject().put("prefix", folder).put("limit", 100).toString())).map { it.getString("name") }.filter { it != keep }
        if (old.isNotEmpty()) call("DELETE", "/storage/v1/object/garagem", JSONObject().put("prefixes", JSONArray(old.map { "$folder/$it" })).toString())
    }
    /** Por último, porque a conta só aceita foto de bike que já está nela. Falha aqui não perde o resto. */
    private fun photos(): Boolean {
        if (files == null) return true
        val sent = part("photos")
        var complete = true
        for (bike in space.garage.load()) try {
            val wanted = bike.photoAt
            val here = space.garage.photoVersion(bike.id)
            if (wanted.isEmpty()) {
                if (here.isNotEmpty()) space.garage.clearPhoto(bike.id)
                if (sent.has(bike.id)) { deletePhotos(bike.id, null); sent.remove(bike.id) }
                continue
            }
            val name = version(wanted)
            val path = "${space.userId}/${bike.id}/$name"
            if (here == wanted) {
                if (sent.optString(bike.id) == wanted) continue
                if (!files.put(path, space.garage.photo(bike.id).readBytes(), token)) { complete = false; continue }
                sent.put(bike.id, wanted); deletePhotos(bike.id, name)
            } else {
                // Ainda pode estar subindo do outro aparelho: tenta na próxima vez, sem alarme.
                val bytes = files.get(path, token) ?: continue
                if (space.garage.setPhoto(bike.id, wanted) { it.writeBytes(bytes); true }) sent.put(bike.id, wanted)
            }
        } catch (e: SignedOut) { throw e } catch (_: IOException) { complete = false }
        saveMarks()
        return complete
    }

    /** Devolve quantas pedaladas a conta recusou. Elas ficam no aparelho e não são reenviadas até mudarem. */
    private fun upload(): Int {
        val sent = part("rides"); val refused = part("refused")
        val waiting = space.rides.payloads().filter { it.version != sent.optString(it.id) && it.version != refused.optString(it.id) }
        for (batch in waiting.chunked(20)) {
            val byId = batch.associateBy { it.id }
            val answer = array(call("POST", "/rest/v1/rpc/sincronizar_pedaladas", "{\"p_itens\":[${batch.joinToString(",") { it.json }}],\"p_empresa\":\"$COMPANY\"}"))
            for (row in answer) {
                val item = byId[row.optString("id")] ?: continue
                when (row.optString("situacao")) {
                    // "antiga": a versão do servidor chega no passo de baixar.
                    "gravada", "igual", "antiga" -> { sent.put(item.id, item.version); refused.remove(item.id) }
                    "excluida" -> { space.rides.delete(item.id); sent.remove(item.id) }
                    // A bike foi removida em outro aparelho: a pedalada fica sem bike e vai na próxima vez.
                    "bicicleta_ausente" -> space.rides.setBike(item.id, null, System.currentTimeMillis())
                    "invalida", "recusada" -> refused.put(item.id, item.version)
                }
            }
            saveMarks()
        }
        return space.rides.payloads().count { it.version == refused.optString(it.id) }
    }

    private fun download() {
        val sent = part("rides"); val refused = part("refused")
        val local = space.rides.payloads().associateBy { it.id }
        val wanted = mutableListOf<String>()
        var offset = 0
        while (true) {
            val rows = array(call("GET", "/rest/v1/pedaladas?select=id,excluida,atualizado_em&empresa_id=eq.$COMPANY&order=id&limit=1000&offset=$offset"))
            for (row in rows) {
                val id = row.getString("id"); val mine = local[id]
                if (row.optBoolean("excluida")) { if (mine != null) { space.rides.delete(id); sent.remove(id) } }
                else if (mine == null || (!refused.has(id) && mine.updatedAt < RideStore.instant(row.getString("atualizado_em")))) wanted += id
            }
            if (rows.size < 1000) break
            offset += 1000
        }
        for (ids in wanted.chunked(20)) {
            val list = URLEncoder.encode("(${ids.joinToString(",")})", "UTF-8")
            for (row in array(call("GET", "/rest/v1/pedaladas?select=id,bicicleta_id,inicio,fim,duracao_s,distancia_m,vel_max_ms,origem,atualizado_em,trajeto&id=in.$list")))
                space.rides.receive(row)?.let { sent.put(row.getString("id"), it) }
            saveMarks()
        }
    }
    private fun array(s: String): List<JSONObject> { val a = JSONArray(s); return (0 until a.length()).mapNotNull { a.optJSONObject(it) } }
    private companion object { const val COMPANY = "pedalnexo" }
}
