package br.com.pedalnexo

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.io.File
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

internal class GarageActions(val save: (Bike) -> Boolean, val remove: (String) -> Boolean, val photo: (String) -> File,
    val setPhoto: (Bike, ((File) -> Boolean)?) -> Boolean)

/** Aba Garagem: lista, cadastro e a bike com fotos e cuidados. */
@Composable
internal fun GarageTab(bikes: List<Bike>, rides: List<RideSummary>, actions: GarageActions, account: @Composable () -> Unit) {
    var screen by rememberSaveable { mutableStateOf("lista") }
    val bike = bikes.firstOrNull { it.id == screen.removePrefix("editar:") }
    BackHandler(screen != "lista") { screen = if (screen.startsWith("editar:") && bike != null) bike.id else "lista" }
    when {
        screen == "nova" -> BikeForm(null, { screen = "lista" }) { b -> actions.save(b).also { if (it) screen = b.id } }
        bike != null && screen.startsWith("editar:") -> BikeForm(bike, { screen = bike.id }) { b -> actions.save(b).also { if (it) screen = b.id } }
        bike != null -> BikePage(bike, rides, actions, { screen = "lista" }) { screen = "editar:${bike.id}" }
        else -> Page {
            Text("Garagem", Modifier.semantics { heading() }, style = MaterialTheme.typography.displaySmall)
            if (bikes.isEmpty()) {
                BikeDrawing(Modifier.fillMaxWidth().height(250.dp).clip(MaterialTheme.shapes.extraLarge).background(Color(0xFF0B6B46)))
                Text("Adicione sua bicicleta e a quilometragem. Cada pedal soma nela, e a garagem avisa quando chega a hora de cada cuidado.", style = MaterialTheme.typography.bodyLarge)
            }
            bikes.forEach { b ->
                val km = b.kmNow(rides)
                val next = b.cares(km).first()
                Card({ screen = b.id }, Modifier.fillMaxWidth(), shape = MaterialTheme.shapes.extraLarge, colors = CardDefaults.cardColors(containerColor = Cor.piso)) {
                    BikePhoto(actions.photo(b.id), b, Modifier.fillMaxWidth().height(250.dp))
                    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(b.name, style = MaterialTheme.typography.titleLarge)
                        Text(odometer(km), style = MaterialTheme.typography.displaySmall.copy(fontFeatureSettings = TABULAR), color = Cor.faixa)
                        CareLine(next)
                    }
                }
            }
            Button({ screen = "nova" }, Modifier.fillMaxWidth().heightIn(min = 60.dp)) { Text("Adicionar bicicleta", style = MaterialTheme.typography.titleMedium) }
            account()
        }
    }
}
internal fun odometer(km: Double) = String.format(PT_BR, "%,.1f km", km)

@Composable
internal fun Page(content: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).statusBarsPadding().padding(20.dp),
    verticalArrangement = Arrangement.spacedBy(16.dp), content = content)

@Composable
internal fun CareLine(state: CareState) {
    val (back, front) = when { state.due -> Color(0xFFB5302B) to Color.White; state.near -> Color(0xFFF6C516) to Color(0xFF24292B); else -> Color(0xFF1F4A37) to Color(0xFFC9F0DC) }
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(careText(state.left), Modifier.background(back, RoundedCornerShape(6.dp)).padding(horizontal = 8.dp, vertical = 4.dp), color = front, style = MaterialTheme.typography.labelLarge)
        Text(state.care.name, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun BikePage(bike: Bike, rides: List<RideSummary>, actions: GarageActions, back: () -> Unit, edit: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val photo = actions.photo(bike.id)
    var version by remember { mutableIntStateOf(0) }
    var message by remember { mutableStateOf("") }
    var removing by rememberSaveable { mutableStateOf(false) }
    var reading by rememberSaveable { mutableStateOf(false) }
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) scope.launch {
            message = if (actions.setPhoto(bike, withContext(Dispatchers.IO) { shrinkPhoto(context, uri) }?.let { bytes -> { file: File -> file.writeBytes(bytes); true } } ?: { false })) "" else "Não foi possível usar essa foto. Tente outra."
            version++
        }
    }
    val km = bike.kmNow(rides)
    val own = rides.filter { it.bikeId == bike.id }
    fun save(b: Bike) { message = if (actions.save(b)) "" else "Não foi possível salvar. Verifique o espaço do aparelho." }
    Page {
        TextButton(back) { Text("Voltar para a garagem") }
        key(version) { BikePhoto(photo, bike, Modifier.fillMaxWidth().height(230.dp).clip(RoundedCornerShape(16.dp))) }
        OutlinedButton({ picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }, Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text(if (photo.exists()) "Trocar foto" else "Adicionar foto") }
        if (photo.exists()) TextButton({ message = if (actions.setPhoto(bike, null)) "" else "Não foi possível remover agora."; version++ }) { Text("Remover foto") }
        if (message.isNotEmpty()) Text(message, color = MaterialTheme.colorScheme.error)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(bike.name, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
                Text(bike.type + if (bike.serial.isNotEmpty()) " · série ${bike.serial}" else "")
            }
            TextButton(edit) { Text("Editar") }
        }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(odometer(km), style = MaterialTheme.typography.displaySmall)
                Text(if (own.isEmpty()) "Nenhuma pedalada com esta bike" else "${own.size} ${if (own.size == 1) "pedalada" else "pedaladas"} com esta bike", style = MaterialTheme.typography.bodyMedium)
            }
            TextButton({ reading = true }) { Text("Corrigir km") }
        }
        Text("Cuidados", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
        bike.cares(km).forEach { state ->
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                CareLine(state)
                LinearProgressIndicator({ (1 - state.left / state.care.everyKm).toFloat().coerceIn(0f, 1f) }, Modifier.fillMaxWidth().padding(top = 6.dp).height(8.dp), color = if (state.due) Cor.alerta else if (state.near) Cor.faixa else Cor.mata, trackColor = Cor.pisoAlto, drawStopIndicator = {})
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(state.care.tip, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    TextButton({ save(bike.withCareDone(state.care, km, System.currentTimeMillis())) }) { Text("Já fiz") }
                }
            }
        }
        Text("Intervalos são ponto de partida. O manual do fabricante vale mais.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (bike.history.isNotEmpty()) {
            Text("Histórico de manutenção", Modifier.semantics { heading() }, style = MaterialTheme.typography.titleLarge)
            bike.history.take(20).forEach { (at, atKm, what) -> Text("${at.take(10).split("-").reversed().joinToString("/")}, ${odometer(atKm)}: $what") }
        }
        TextButton({ removing = true }) { Text("Remover bicicleta", color = MaterialTheme.colorScheme.error) }
    }
    if (reading) KmDialog(km, { reading = false }) { reading = false; save(bike.withKm(it, System.currentTimeMillis())) }
    if (removing) AlertDialog({ removing = false }, title = { Text("Remover ${bike.name}?") }, text = { Text("A foto e o histórico de manutenção serão apagados e não voltam. As pedaladas continuam na lista.") },
        confirmButton = { TextButton({ removing = false; if (actions.remove(bike.id)) back() else message = "Não foi possível remover agora." }) { Text("Remover") } }, dismissButton = { TextButton({ removing = false }) { Text("Voltar") } })
}

internal fun parseKm(text: String): Double? = text.trim().let { if (it.contains(',')) it.replace(".", "").replace(',', '.') else it }.toDoubleOrNull()?.takeIf { it.isFinite() && it in 0.0..300_000.0 }

@Composable
private fun KmDialog(km: Double, close: () -> Unit, save: (Double) -> Unit) {
    var text by rememberSaveable { mutableStateOf(String.format(PT_BR, "%.1f", km)) }
    val value = parseKm(text)
    AlertDialog(close, title = { Text("Quilometragem da bike") }, text = { OutlinedTextField(text, { text = it }, label = { Text("Quilometragem hoje") }, isError = value == null, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), supportingText = { Text("As próximas pedaladas somam a partir daqui.") }) },
        confirmButton = { TextButton({ value?.let(save) }, enabled = value != null) { Text("Salvar") } }, dismissButton = { TextButton(close) { Text("Voltar") } })
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun BikeForm(bike: Bike?, back: () -> Unit, save: (Bike) -> Boolean) {
    var name by rememberSaveable { mutableStateOf(bike?.name ?: "") }
    var type by rememberSaveable { mutableStateOf(bike?.type ?: BIKE_TYPES[0]) }
    var km by rememberSaveable { mutableStateOf("") }
    var serial by rememberSaveable { mutableStateOf(bike?.serial ?: "") }
    var tried by rememberSaveable { mutableStateOf(false) }
    var failed by remember { mutableStateOf(false) }
    val value = if (km.isBlank()) 0.0 else parseKm(km)
    Page {
        TextButton(back) { Text("Voltar") }
        Text(if (bike == null) "Nova bicicleta" else "Editar bicicleta", Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineMedium)
        OutlinedTextField(name, { name = it.take(60) }, Modifier.fillMaxWidth(), label = { Text("Como você chama a bike") }, singleLine = true, isError = tried && name.isBlank(),
            supportingText = if (tried && name.isBlank()) { { Text("Dê um nome para a bike.") } } else null)
        Text("Tipo", style = MaterialTheme.typography.titleMedium)
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) { BIKE_TYPES.forEach { FilterChip(type == it, { type = it }, { Text(it) }) } }
        if (bike == null) OutlinedTextField(km, { km = it }, Modifier.fillMaxWidth(), label = { Text("Quilometragem hoje") }, singleLine = true, isError = value == null, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
            supportingText = { Text(if (value == null) "Use um número de 0 a 300.000." else "Em branco conta como zero.") })
        OutlinedTextField(serial, { serial = it.take(60) }, Modifier.fillMaxWidth(), label = { Text("Número de série (opcional)") }, singleLine = true, supportingText = { Text("Ajuda a registrar um furto.") })
        if (failed) Text("Não foi possível salvar. Verifique o espaço do aparelho.", color = MaterialTheme.colorScheme.error)
        Button({
            tried = true
            val now = System.currentTimeMillis()
            if (name.isNotBlank() && value != null) failed = !save(bike?.withDetails(name, type, serial, now) ?: Bike.create(name, type, value, serial, now))
        }, Modifier.fillMaxWidth().heightIn(min = 52.dp)) { Text("Salvar bicicleta") }
    }
}

@Composable
private fun BikePhoto(file: File, bike: Bike, modifier: Modifier) {
    var image by remember(file.path) { mutableStateOf<Bitmap?>(null) }
    LaunchedEffect(file.path, file.lastModified()) { image = withContext(Dispatchers.IO) { if (file.exists()) BitmapFactory.decodeFile(file.path) else null } }
    val bitmap = image
    if (bitmap != null) Image(bitmap.asImageBitmap(), "Foto de ${bike.name}", modifier, contentScale = ContentScale.Crop)
    else BikeDrawing(modifier.background(Color(0xFF0B6B46)))
}

/** Reduz e regrava em JPEG: a localização e os outros metadados da câmera não ficam no arquivo. */
internal fun shrinkPhoto(context: Context, uri: Uri): ByteArray? = try {
    val source = if (Build.VERSION.SDK_INT >= 28) ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, uri)) { decoder, info, _ ->
        decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val scale = maxOf(info.size.width, info.size.height) / 1600f
        if (scale > 1) decoder.setTargetSize((info.size.width / scale).toInt().coerceAtLeast(1), (info.size.height / scale).toInt().coerceAtLeast(1))
    } else {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        context.contentResolver.openInputStream(uri).use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 1600) sample *= 2
        context.contentResolver.openInputStream(uri).use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample }) }
    }
    // A conta aceita até 1 MB.
    if (source == null) null else listOf(82, 65, 45).firstNotNullOfOrNull { quality ->
        java.io.ByteArrayOutputStream().also { source.compress(Bitmap.CompressFormat.JPEG, quality, it) }.toByteArray().takeIf { it.size in 1..1_048_576 }
    }
} catch (_: IOException) { null } catch (_: SecurityException) { null } catch (_: IllegalArgumentException) { null }
