package com.nk.clocker

import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class InsetsProvider {
  var statusBarHeight = 0
  var navBarHeight = 0
  var imeHeight = 0

  @JavascriptInterface
  fun top(): Int = statusBarHeight

  @JavascriptInterface
  fun bottom(): Int = navBarHeight

  @JavascriptInterface
  fun ime(): Int = imeHeight
}

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  private fun injectJs(webView: WebView, js: String) {
    val full = "javascript:$js"
    webView.post { webView.loadUrl(full) }
  }

  override fun onWebViewCreate(webView: WebView) {
    val provider = InsetsProvider()
    webView.addJavascriptInterface(provider, "AndroidInsets")

    val density = resources.displayMetrics.density

    var initialTop = 0
    val resourceId = resources.getIdentifier("status_bar_height", "dimen", "android")
    if (resourceId > 0) initialTop = (resources.getDimensionPixelSize(resourceId) / density).toInt()
    if (initialTop == 0) {
      val rootInsets = window.decorView.rootWindowInsets
      if (rootInsets != null) {
        initialTop = (rootInsets.getInsets(android.view.WindowInsets.Type.systemBars()).top / density).toInt()
      }
    }
    provider.statusBarHeight = initialTop
    injectJs(webView, "document.documentElement.style.setProperty('--status-bar-height','${initialTop}px')")

    webView.setOnApplyWindowInsetsListener { v, insets ->
      val systemBars = insets.getInsets(android.view.WindowInsets.Type.systemBars())
      val imeInsets = insets.getInsets(android.view.WindowInsets.Type.ime())

      val nb = (systemBars.bottom / density).toInt()
      provider.navBarHeight = nb
      injectJs(v as WebView, "document.documentElement.style.setProperty('--nav-bar-height','${nb}px')")

      val ime = (imeInsets.bottom / density).toInt()
      if (ime != provider.imeHeight) {
        provider.imeHeight = ime
        injectJs(v,
          "document.documentElement.style.setProperty('--ime-height','${ime}px');" +
          "window.dispatchEvent(new CustomEvent('imechange',{detail:${ime}}))"
        )
      }

      insets
    }
  }
}
