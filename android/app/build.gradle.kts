plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.pragadeeshwarpr.ytadblocker"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.pragadeeshwarpr.ytadblocker"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.2.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }

    // The userscript in the repo root is the single source of truth.
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/assets"))
}

val copyScript by tasks.registering(Copy::class) {
    from(rootProject.projectDir.parentFile.resolve("youtube-ad-blocker.user.js"))
    into(layout.buildDirectory.dir("generated/assets"))
}
tasks.named("preBuild") { dependsOn(copyScript) }

dependencies {
    implementation("androidx.activity:activity-ktx:1.9.2")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.webkit:webkit:1.11.0")
}
