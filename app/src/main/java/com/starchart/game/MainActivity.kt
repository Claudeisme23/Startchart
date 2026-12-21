package com.starchart.game

import android.annotation.SuppressLint
import android.os.Build
import android.os.Bundle
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {
    private lateinit var web: WebView

    inner class Bridge {
        /** True when this APK is signed with Camflix's release key (a re-signed, patched copy is not). */
        @JavascriptInterface fun genuine(): Boolean = Guard.genuine(this@MainActivity)
        /** A stable per-device id (hashed ANDROID_ID), used to bind a Full activation to this phone. */
        @JavascriptInterface fun deviceId(): String = Guard.deviceId(this@MainActivity)
        /** Activates a Full key online once; answers through window.__fullDone(json). */
        @JavascriptInterface fun activate(key: String) {
            val k = key.replace(Regex("\\s+"), "").take(400)
            kotlin.concurrent.thread {
                val res = try {
                    if (!Guard.genuine(this@MainActivity)) "{\"ok\":false,\"error\":\"tampered\"}"
                    else Guard.activate(k, Guard.deviceId(this@MainActivity))
                } catch (e: Exception) { "{\"ok\":false,\"error\":\"network\"}" }
                val safe = org.json.JSONObject.quote(res)
                runOnUiThread { web.evaluateJavascript("window.__fullDone && window.__fullDone(JSON.parse($safe))", null) }
            }
        }
        /** Opens the store page in the browser. Only Camflix's own itch.io pages are allowed. */
        @JavascriptInterface fun openUrl(url: String) {
            if (!url.startsWith("https://camflixstudio.itch.io/") || url.length > 200) return
            runOnUiThread { try { startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse(url))) } catch (_: Exception) {} }
        }
        @JavascriptInterface fun vibrate(ms: Int) {
            try {
                val vib: android.os.Vibrator? = if (Build.VERSION.SDK_INT >= 31)
                    (getSystemService(VIBRATOR_MANAGER_SERVICE) as? android.os.VibratorManager)?.defaultVibrator
                else @Suppress("DEPRECATION") (getSystemService(VIBRATOR_SERVICE) as? android.os.Vibrator)
                if (vib == null || !vib.hasVibrator()) return
                vib.vibrate(android.os.VibrationEffect.createOneShot(ms.toLong().coerceIn(5, 300), android.os.VibrationEffect.DEFAULT_AMPLITUDE))
            } catch (_: Exception) {}
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.navigationBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            isAppearanceLightStatusBars = false
        }
        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        web = WebView(this).apply {
            setBackgroundColor(0xFF0B1026.toInt())
            overScrollMode = View.OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.cacheMode = WebSettings.LOAD_NO_CACHE
            settings.textZoom = 100
            // Hardening: the game only ever loads its own bundled files.
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.setGeolocationEnabled(false)
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            webChromeClient = WebChromeClient()
            addJavascriptInterface(Bridge(), "SCNative")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: android.webkit.WebResourceRequest) =
                    loader.shouldInterceptRequest(request.url)
                // Never navigate away from the bundled game, so the native bridge is only reachable from our own pages.
                override fun shouldOverrideUrlLoading(view: WebView, request: android.webkit.WebResourceRequest): Boolean =
                    request.url.host != "appassets.androidplatform.net"
                override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean { recreate(); return true }
            }
        }
        val root = android.widget.FrameLayout(this).apply { setBackgroundColor(0xFF0B1026.toInt()); addView(web) }
        ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setContentView(root)
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html")
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                web.evaluateJavascript("(window.handleBack && window.handleBack()) ? 'y' : 'n'") { r ->
                    if (r == null || !r.contains("y")) finish()
                }
            }
        })
    }
    override fun onPause() { web.onPause(); web.pauseTimers(); super.onPause() }
    override fun onResume() { super.onResume(); web.resumeTimers(); web.onResume() }
}
