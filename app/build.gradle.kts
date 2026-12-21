plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.starchart.game"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.starchart.game"
        minSdk = 26
        targetSdk = 36
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "0.20.1"
    }
    val ksPass = System.getenv("KEYSTORE_PASSWORD")
    signingConfigs {
        create("release") {
            if (!ksPass.isNullOrEmpty()) {
                storeFile = rootProject.file("keystore/upload.p12")
                storeType = "PKCS12"
                storePassword = ksPass
                keyAlias = "upload"
                keyPassword = ksPass
            }
        }
    }
    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            if (!ksPass.isNullOrEmpty()) signingConfig = signingConfigs.getByName("release")
        }
    }
    lint { checkReleaseBuilds = false; abortOnError = false }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
