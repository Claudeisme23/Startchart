package com.starchart.game

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import android.util.Base64
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/** Anti-piracy helpers for Starchart Full: signature check, device id, and the one-time online activation. */
object Guard {
    /** SHA-256 of the Camflix Studio release certificate (keystore/upload.p12). */
    private const val CERT_SHA256 = "a4b81a769d0d48901f98b302cde213aac7d4df0c6a895a4bdc5dfc0320f13711"
    private const val ACTIVATE_URL = "https://starchart-activate.akonoclaude2.workers.dev/activate"

    fun genuine(ctx: Context): Boolean = try {
        val sigs = if (Build.VERSION.SDK_INT >= 28) {
            val info = ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
            val si = info.signingInfo ?: return false
            if (si.hasMultipleSigners()) si.apkContentsSigners else si.signingCertificateHistory
        } else {
            @Suppress("DEPRECATION")
            ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.GET_SIGNATURES).signatures
        }
        sigs != null && sigs.any { sha256(it.toByteArray()) == CERT_SHA256 }
    } catch (_: Exception) { false }

    fun deviceId(ctx: Context): String {
        val raw = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ANDROID_ID) ?: "unknown"
        val h = MessageDigest.getInstance("SHA-256").digest(("starchart:" + raw).toByteArray())
        return Base64.encodeToString(h, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING).take(32)
    }

    fun activate(key: String, device: String): String {
        val c = URL(ACTIVATE_URL).openConnection() as HttpURLConnection
        c.requestMethod = "POST"; c.connectTimeout = 12000; c.readTimeout = 12000; c.doOutput = true
        c.setRequestProperty("Content-Type", "application/json")
        val body = JSONObject().put("key", key).put("device", device).toString()
        c.outputStream.use { it.write(body.toByteArray()) }
        val s = (if (c.responseCode in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.readText() ?: "{}"
        return JSONObject(s).toString()
    }

    private fun sha256(b: ByteArray) = MessageDigest.getInstance("SHA-256").digest(b).joinToString("") { "%02x".format(it) }
}
