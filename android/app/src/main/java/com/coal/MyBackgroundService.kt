package com.qpaix.GS

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.content.ContextCompat
import com.google.android.gms.location.*
import kotlinx.coroutines.*
import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

class MyBackgroundService : Service() {

    private val TAG = "MyBackgroundService"
    private val KEY_IS_PUNCH_IN = "isPunchIn"

    private lateinit var fusedLocationClient: FusedLocationProviderClient

     private val API_CALL_INTERVAL = 900_000L // 15 minutes
    //private val API_CALL_INTERVAL = 10_000L // 10 seconds

    private val NOTIFICATION_CHANNEL_ID = "my_bg_service_channel"
    private val NOTIFICATION_ID = 1001
    private val ALERTS_API_URL = "https://livelocation.qpaix.com/api/alerts"

    private val handler = Handler(Looper.getMainLooper())
    private var currentLocation: Location? = null

    private val serviceJob = SupervisorJob()
    private val serviceScope = CoroutineScope(serviceJob + Dispatchers.IO)

    @Volatile
    private var firstApiCall: Boolean = true

    // ✅ Use the same SharedPreferences file as TokenStorageModule
    private val prefs by lazy {
        getSharedPreferences("MyAppPrefs", Context.MODE_PRIVATE)
    }

    private val apiCallRunnable = object : Runnable {
        override fun run() {
            try {
                val isPunchIn = prefs.getString(KEY_IS_PUNCH_IN, "true")?.toBoolean() ?: true
                Log.d(TAG, "Retrieved isPunchIn from MyAppPrefs: $isPunchIn")

                if (isPunchIn) {
                    Log.d(TAG, "isPunchIn == true → performing pre-call location check and making API call")
                    makeApiCall()
                } else {
                    Log.d(TAG, "isPunchIn is false → skipping API call")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error in apiCallRunnable", e)
            } finally {
                handler.postDelayed(this, API_CALL_INTERVAL)
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "onCreate: service starting")

        fusedLocationClient = LocationServices.getFusedLocationProviderClient(this)
        createNotificationChannelIfNeeded()
        startForeground(NOTIFICATION_ID, buildForegroundNotification("Tracking location"))

        try {
            AppStartLogger.initialize(this)
        } catch (e: Exception) {
            Log.w(TAG, "Failed to initialize AppStartLogger", e)
        }

        val startupToken = prefs.getString("jwtToken", null)
        Log.d(TAG, "Service startup JWT TOKEN: $startupToken")

        handler.post(apiCallRunnable)
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "onDestroy: cleaning up service")
        handler.removeCallbacks(apiCallRunnable)
        serviceJob.cancel()
        stopForeground(Service.STOP_FOREGROUND_REMOVE)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannelIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                NOTIFICATION_CHANNEL_ID,
                "Background Location Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows when background location service is running"
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm?.createNotificationChannel(channel)
        }
    }

    private fun buildForegroundNotification(contentText: String): Notification {
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, NOTIFICATION_CHANNEL_ID)
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
        }
        return builder
            .setContentTitle("Location Tracking")
            .setContentText(contentText)
            .setSmallIcon(R.drawable.ic_notification)
            .build()
    }

    private fun isLocationEnabled(): Boolean {
        val lm = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val gpsEnabled = try { lm.isProviderEnabled(LocationManager.GPS_PROVIDER) } catch (ex: Exception) { false }
        val networkEnabled = try { lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) } catch (ex: Exception) { false }
        return gpsEnabled || networkEnabled
    }

    private fun makeApiCall() {
        val jwtToken = prefs.getString("jwtToken", null)
        Log.d(TAG, "JWT TOKEN (from MyAppPrefs): $jwtToken")

        if (jwtToken.isNullOrEmpty()) {
            Log.e(TAG, "JWT token not found - skipping API call")
            firstApiCall = false
            return
        }

        AppStartLogger.getLocationForApi { freshLocation ->
            val usedLocation = freshLocation ?: currentLocation

            val alertType = when {
                !isLocationEnabled() -> 2
                usedLocation == null -> 2
                else -> checkGeofenceStatus(usedLocation)
            }

            val lat = usedLocation?.latitude ?: Double.NaN
            val lng = usedLocation?.longitude ?: Double.NaN

            Log.d(TAG, "makeApiCall - alertType=$alertType, lat=$lat, lng=$lng (freshLocation=${freshLocation != null})")

            // 🚫 Skip API call if inside geofence
            if (alertType == 0) {
                Log.d(TAG, "📍 Inside geofence — skipping API call")
                firstApiCall = false
                return@getLocationForApi
            }

            serviceScope.launch {
                val responseBody = sendAlertToApi(jwtToken, lat, lng, alertType)
                Log.d(TAG, "ResponseBody : >>>>>>>>>>>>> $responseBody")
                try {
                    if (!responseBody.isNullOrBlank()) {
                        val json = try { JSONObject(responseBody) } catch (e: Exception) { null }
                        json?.let {
                            if (it.has("punchIn")) {
                                val serverPunchIn = it.optBoolean("punchIn", false)
                                val currentPunchIn = prefs.getString(KEY_IS_PUNCH_IN, "false")?.toBoolean() ?: false
                                if (serverPunchIn != currentPunchIn) {
                                    prefs.edit().putString(KEY_IS_PUNCH_IN, serverPunchIn.toString()).apply()
                                    Log.d(TAG, "Synchronized isPunchIn from server: $serverPunchIn (was $currentPunchIn)")
                                } else {
                                    Log.d(TAG, "Server punchIn matches local isPunchIn: $serverPunchIn")
                                }
                            } else {
                                Log.d(TAG, "Response JSON does not contain punchIn")
                            }

                            if (it.has("personId")) {
                                val personId = try { it.getInt("personId") } catch (e: Exception) { -1 }
                                if (personId >= 0) {
                                    prefs.edit().putString("personId", personId.toString()).apply()
                                    Log.d(TAG, "Saved personId to MyAppPrefs: $personId")
                                }
                            }
                        }
                    } else {
                        Log.d(TAG, "Empty response body from API")
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Error checking punchIn/personId in response", e)
                } finally {
                    firstApiCall = false
                }
            }
        }
    }

    private fun checkGeofenceStatus(location: Location): Int {
    val locationDetailsJson = prefs.getString("locationDetails", null)

    // 🧭 Debug: Log raw locationDetails
    Log.d(TAG, "🛰️ Raw locationDetails from SharedPreferences: $locationDetailsJson")
    Log.d(TAG, "📍 Current device location: lat=${location.latitude}, lng=${location.longitude}")

    if (locationDetailsJson.isNullOrEmpty()) {
        Log.w(TAG, "⚠️ No location details found - assuming outside geofence")
        return 1
    }

    try {
        val branchesArray = when {
            locationDetailsJson.trim().startsWith("{") ->
                JSONArray().put(JSONObject(locationDetailsJson))
            locationDetailsJson.trim().startsWith("[") ->
                JSONArray(locationDetailsJson)
            else ->
                JSONArray()
        }

        for (i in 0 until branchesArray.length()) {
            val branch = branchesArray.getJSONObject(i)
            val branchLat = branch.optDouble("latitude", Double.NaN)
            val branchLng = branch.optDouble("longitude", Double.NaN)
            val radius = branch.optDouble("geoFancingRadius", 0.0)
            val branchName = branch.optString("locationName", "unknown")

            Log.d(TAG, "🏢 Branch $i: name=$branchName lat=$branchLat lng=$branchLng radius=$radius")

            if (branchLat.isNaN() || branchLng.isNaN()) {
                Log.w(TAG, "⚠️ Skipping branch $i due to invalid lat/lng")
                continue
            }

            val results = FloatArray(1)
            Location.distanceBetween(
                location.latitude, location.longitude,
                branchLat, branchLng, results
            )
            val distance = results[0]

            Log.d(TAG, "📏 Distance to $branchName: ${distance}m (radius: ${radius}m)")

            if (distance <= radius) {
                Log.d(TAG, "✅ Inside geofence: $branchName")
                return 0
            }
        }
    } catch (e: Exception) {
        Log.e(TAG, "❌ Error checking geofence", e)
    }

    Log.d(TAG, "🚷 No geofence matched — returning outside")
    return 1
}

    private suspend fun sendAlertToApi(jwtToken: String, lat: Double, lng: Double, alertType: Int): String {
        return withContext(Dispatchers.IO) {
            try {
                val isPunchIn = prefs.getString(KEY_IS_PUNCH_IN, "false")?.toBoolean() ?: false
                Log.d(TAG, "Local isPunchIn used in payload = $isPunchIn")

                val payload = JSONObject().apply {
                    if (alertType == 0 || alertType == 1) {
                        if (lat.isNaN()) put("latitude", JSONObject.NULL) else put("latitude", lat)
                        if (lng.isNaN()) put("longitude", JSONObject.NULL) else put("longitude", lng)
                    } else {
                        put("latitude", JSONObject.NULL)
                        put("longitude", JSONObject.NULL)
                    }
                    put("alertType", alertType)
                    put("isPunchIn", isPunchIn)
                }

                Log.d(TAG, "Sending payload to $ALERTS_API_URL: $payload")

                val url = URL(ALERTS_API_URL)
                val conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    setRequestProperty("Content-Type", "application/json")
                    setRequestProperty("Authorization", "Bearer $jwtToken")
                    connectTimeout = 15_000
                    readTimeout = 15_000
                    doOutput = true
                }

                OutputStreamWriter(conn.outputStream).use { writer ->
                    writer.write(payload.toString())
                    writer.flush()
                }

                val responseCode = conn.responseCode
                val responseMessage = conn.responseMessage ?: ""
                Log.d(TAG, "API Response status: code=$responseCode message=$responseMessage")

                val responseBody = try {
                    conn.inputStream.bufferedReader().use { it.readText() }
                } catch (ex: Exception) {
                    try {
                        conn.errorStream?.bufferedReader()?.use { it.readText() } ?: ""
                    } catch (ex2: Exception) {
                        Log.w(TAG, "Failed to read response body", ex2)
                        ""
                    }
                }

                prefs.edit()
                    .putString("lastAlertsApiResponseCode", responseCode.toString())
                    .putString("lastAlertsApiResponseMessage", responseMessage)
                    .putString("lastAlertsApiResponseBodyFull", responseBody)
                    .putString("lastAlertsApiResponseTime", System.currentTimeMillis().toString())
                    .apply()

                conn.disconnect()
                responseBody
            } catch (e: Exception) {
                Log.e(TAG, "API call failed", e)
                ""
            }
        }
    }
}
