package com.qpaix.GS

import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class ServiceStarterModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "ServiceStarter"
    }

    @ReactMethod
    fun startBackgroundService() {
        val intent = Intent(reactContext, MyBackgroundService::class.java)

        when {
            Build.VERSION.SDK_INT >= 34 -> { // ✅ Android 14 and above
                reactContext.startForegroundService(intent)
            }
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.O -> {
                reactContext.startForegroundService(intent)
            }
            else -> {
                reactContext.startService(intent)
            }
        }
    }
}
