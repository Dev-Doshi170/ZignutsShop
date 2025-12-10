package com.qpaix.GS

import android.os.Bundle 
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import org.devio.rn.splashscreen.SplashScreen
import android.util.Log 


class MainActivity : ReactActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
        Log.e("MainActivity", "Vishnu")
        SplashScreen.show(this)  // Show splash screen
        AppStartLogger.initialize(this)
        AppStartLogger.startLogging()
        super.onCreate(savedInstanceState)
        Log.e("MainActivity", "👋 Hi Hello from MainActivity")
    }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "GS"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
