package com.qpaix.GS

import android.content.Context
import android.util.Log
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class TokenStorageModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val TAG = "TokenStorageModule"
    private val prefs by lazy {
        reactContext.getSharedPreferences("MyAppPrefs", Context.MODE_PRIVATE)
    }

    override fun getName(): String {
        return "TokenStorage"
    }

    @ReactMethod
    fun setJwtToken(token: String) {
        try {
            prefs.edit().putString("jwtToken", token).apply()
            Log.d(TAG, "✅ JWT token saved in SharedPreferences: $token")
        } catch (e: Exception) {
            Log.e(TAG, "❌ Failed to save JWT token", e)
        }
    }

    @ReactMethod
    fun clearJwtToken() {
        prefs.edit().remove("jwtToken").apply()
        Log.d(TAG, "🧹 JWT token cleared")
    }

    @ReactMethod
    fun getJwtToken(promise: com.facebook.react.bridge.Promise) {
        try {
            val token = prefs.getString("jwtToken", null)
            promise.resolve(token)
        } catch (e: Exception) {
            promise.reject("ERR_READ_TOKEN", "Failed to read token", e)
        }
    }

    @ReactMethod
fun setLocationDetails(locationJson: String) {
    try {
        prefs.edit().putString("locationDetails", locationJson).apply()
        Log.d("TokenStorageModule", "✅ Saved locationDetails to SharedPreferences: $locationJson")
    } catch (e: Exception) {
        Log.e("TokenStorageModule", "❌ Failed to save locationDetails", e)
    }
}

}
