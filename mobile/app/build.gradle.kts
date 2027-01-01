plugins { id("com.android.application"); id("org.jetbrains.kotlin.android"); id("org.jetbrains.kotlin.plugin.compose") }
android {
    namespace = "br.com.pedalnexo"
    compileSdk = 36
    defaultConfig { applicationId = "br.com.pedalnexo"; minSdk = 26; targetSdk = 36; versionCode = providers.gradleProperty("versaoCodigo").orNull?.toInt() ?: 1; versionName = "0.1.0" }
    buildFeatures { compose = true; buildConfig = true }
    // Teste aponta para a homologação. A versão final só ganha endereço por propriedade, depois da aprovação do fundador.
    fun supabase(name: String, fallback: String) = "\"${providers.gradleProperty(name).orNull ?: fallback}\""
    // Chave de envio só por variável de ambiente, no CI. A chave definitiva fica com o Google (Play App Signing).
    val chave = System.getenv("CHAVE_ENVIO_ARQUIVO")
    if (!chave.isNullOrEmpty()) signingConfigs.create("envio") {
        storeFile = file(chave); storePassword = System.getenv("CHAVE_ENVIO_SENHA"); keyAlias = "envio"; keyPassword = System.getenv("CHAVE_ENVIO_SENHA")
    }
    // Chave pública de teste, como a debug.keystore padrão: só serve para um APK de teste atualizar o outro sem apagar os dados.
    signingConfigs.getByName("debug") { storeFile = file("teste.p12"); storeType = "PKCS12"; storePassword = "android"; keyAlias = "teste"; keyPassword = "android" }
    buildTypes {
        debug {
            versionNameSuffix = "-teste"
            buildConfigField("String", "SUPABASE_URL", supabase("supabaseUrl", "https://uwukaxpicphbjqfyavvf.supabase.co"))
            buildConfigField("String", "SUPABASE_KEY", supabase("supabaseKey", "sb_publishable_ncntOB31gXXFiWKhcm5cQA_7jhOe_nd"))
            buildConfigField("boolean", "TEST_ENVIRONMENT", "true")
        }
        release {
            signingConfig = signingConfigs.findByName("envio")
            buildConfigField("String", "SUPABASE_URL", supabase("supabaseUrl", ""))
            buildConfigField("String", "SUPABASE_KEY", supabase("supabaseKey", ""))
            buildConfigField("boolean", "TEST_ENVIRONMENT", "false")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303") // no aparelho o Android já traz
    implementation("androidx.activity:activity-compose:1.10.1")
    implementation(platform("androidx.compose:compose-bom:2025.02.00"))
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.material:material-icons-core")
    implementation("androidx.core:core:1.15.0") // FileProvider, para compartilhar o cartaz
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    // 11.x: a 13 exige Kotlin mais novo que o do projeto.
    implementation("org.maplibre.gl:android-sdk:11.8.0")
}
