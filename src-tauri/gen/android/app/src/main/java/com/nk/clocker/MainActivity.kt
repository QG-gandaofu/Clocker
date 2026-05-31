package com.nk.clocker

import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowInsetsCompat

class InsetsProvider {
  var statusBarHeight = 0
  var navBarHeight = 0

  @JavascriptInterface
  fun top(): Int = statusBarHeight

  @JavascriptInterface
  fun bottom(): Int = navBarHeight
}

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  private fun injectSafeAreaInsets(webView: WebView, top: Int, bottom: Int) {
    val js = "javascript:document.documentElement.style.setProperty('--status-bar-height','${top}px');document.documentElement.style.setProperty('--nav-bar-height','${bottom}px')"
    webView.post { webView.loadUrl(js) }
  }

  override fun onWebViewCreate(webView: WebView) {
    val provider = InsetsProvider()
    webView.addJavascriptInterface(provider, "AndroidInsets")

    var initialTop = 0
    val resourceId = resources.getIdentifier("status_bar_height", "dimen", "android")
    if (resourceId > 0) initialTop = resources.getDimensionPixelSize(resourceId)
    if (initialTop == 0) {
      val rootInsets = window.decorView.rootWindowInsets
      if (rootInsets != null) {
        initialTop = rootInsets.getInsets(android.view.WindowInsets.Type.systemBars()).top
      }
    }
    provider.statusBarHeight = initialTop
    injectSafeAreaInsets(webView, initialTop, 0)

    webView.setOnApplyWindowInsetsListener { v, insets ->
      val systemBars = insets.getInsets(android.view.WindowInsets.Type.systemBars())
      provider.navBarHeight = systemBars.bottom
      injectSafeAreaInsets(v as WebView, provider.statusBarHeight, systemBars.bottom)
      insets
    }
  }
}
