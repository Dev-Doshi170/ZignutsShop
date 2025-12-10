package com.qpaix.GS

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationManager
import android.os.Looper
import android.util.Log
import androidx.core.content.ContextCompat
import com.google.android.gms.location.*

object AppStartLogger {

    private lateinit var fusedLocationClient: FusedLocationProviderClient
    private lateinit var locationRequest: LocationRequest
    private lateinit var locationCallback: LocationCallback
    private lateinit var appContext: Context

    private val TAG = "AppStartLogger"

    // ✅ SharedPreferences for storing location (AsyncStorage compatible)
    private val prefs by lazy {
        appContext.getSharedPreferences("AsyncStorage", Context.MODE_PRIVATE)
    }

    /**
     * Initialize the helper. Call once (e.g. from Application or Activity/Service onCreate).
     */
    fun initialize(context: Context) {
        appContext = context.applicationContext
        Log.d(TAG, "Initializing AppStartLogger")

        fusedLocationClient = LocationServices.getFusedLocationProviderClient(appContext)

        locationRequest = LocationRequest.Builder(
            Priority.PRIORITY_HIGH_ACCURACY,
            10_000L // 10 seconds target
        ).build()

        locationCallback = object : LocationCallback() {
            override fun onLocationResult(result: LocationResult) {
                val location = result.lastLocation
                if (location != null) {
                    Log.d(TAG, "Location received (background logger): ${location.latitude}, ${location.longitude}")
                    handleLocationUpdate(location)
                } else {
                    Log.w(TAG, "Location is null (no API call here)")
                }
            }

            override fun onLocationAvailability(locationAvailability: LocationAvailability) {
                if (!locationAvailability.isLocationAvailable) {
                    Log.w(TAG, "Location not available (no API call here)")
                }
            }
        }
    }

    // ---------------------------
    // Compatibility overloads
    // ---------------------------

    /**
     * Compatibility overload: allow callers to call startLogging() with no args.
     * It will attempt to use the stored application context (if initialized) or do nothing.
     */
    fun startLogging() {
        try {
            if (::appContext.isInitialized) {
                initialize(appContext)
                Log.d(TAG, "startLogging() called (no-arg compatibility) using existing appContext")
            } else {
                Log.w(TAG, "startLogging() called but appContext not initialized — no-op")
            }
        } catch (e: Exception) {
            Log.w(TAG, "startLogging() (no-arg) failed", e)
        }
    }

    /**
     * Compatibility shim that accepts a Context — keeps behavior for callers that pass a context.
     */
    fun startLogging(context: Context) {
        try {
            initialize(context)
            Log.d(TAG, "startLogging(context) called (compat shim)")
            Log.d(TAG, "Live Location started")
        } catch (e: Exception) {
            Log.w(TAG, "startLogging(context) failed", e)
        }
    }

    /**
     * Stop any periodic updates started by startLogging (if you added them).
     */
    fun stopLogging() {
        try {
            if (::fusedLocationClient.isInitialized && ::locationCallback.isInitialized) {
                fusedLocationClient.removeLocationUpdates(locationCallback)
            }
            Log.d(TAG, "AppStartLogger: Location logging stopped")
        } catch (e: Exception) {
            Log.w(TAG, "AppStartLogger: Failed to remove location updates", e)
        }
    }

    // ---------------------------
    // Single-shot helper
    // ---------------------------

    /**
     * Get a single (best-effort) high-accuracy location to be used immediately when making the API call.
     * This will persist the location to SharedPreferences via handleLocationUpdate(...) but will NOT perform any network call.
     *
     * The callback is always invoked (possibly with null) exactly once.
     *
     * Note: caller must ensure permissions are granted and device location enabled, or the callback will receive null.
     */
    @SuppressLint("MissingPermission")
    fun getLocationForApi(onResult: (Location?) -> Unit) {
        if (!::fusedLocationClient.isInitialized) {
            Log.w(TAG, "FusedLocationClient not initialized. Call initialize(context) first.")
            onResult(null)
            return
        }

        if (!hasLocationPermission()) {
            Log.w(TAG, "Location permission not granted - cannot fetch location for API")
            onResult(null)
            return
        }

        if (!isLocationEnabled()) {
            Log.w(TAG, "Location providers disabled - cannot fetch location for API")
            onResult(null)
            return
        }

        // 1) Try last known location first (fast)
        fusedLocationClient.lastLocation
            .addOnSuccessListener { loc ->
                if (loc != null) {
                    Log.d(TAG, "getLocationForApi: using lastKnownLocation: ${loc.latitude}, ${loc.longitude}")
                    handleLocationUpdate(loc)
                    onResult(loc)
                } else {
                    // 2) If lastLocation null, try getCurrentLocation (preferred)
                    try {
                        fusedLocationClient.getCurrentLocation(
                            Priority.PRIORITY_HIGH_ACCURACY,
                            null
                        ).addOnSuccessListener { current ->
                            if (current != null) {
                                Log.d(TAG, "getLocationForApi: obtained currentLocation: ${current.latitude}, ${current.longitude}")
                                handleLocationUpdate(current)
                                onResult(current)
                            } else {
                                Log.w(TAG, "getLocationForApi: getCurrentLocation returned null")
                                onResult(null)
                            }
                        }.addOnFailureListener { ex ->
                            Log.w(TAG, "getLocationForApi: getCurrentLocation failed", ex)
                            onResult(null)
                        }
                    } catch (e: NoSuchMethodError) {
                        Log.w(TAG, "getCurrentLocation unavailable, falling back to single-shot request", e)
                        singleShotRequestFallback(onResult)
                    } catch (e: Exception) {
                        Log.w(TAG, "getLocationForApi: unexpected error calling getCurrentLocation", e)
                        singleShotRequestFallback(onResult)
                    }
                }
            }
            .addOnFailureListener { ex ->
                Log.w(TAG, "getLocationForApi: lastLocation failed", ex)
                onResult(null)
            }
    }

    private fun singleShotRequestFallback(onResult: (Location?) -> Unit) {
        try {
            val singleRequest = LocationRequest.Builder(
                Priority.PRIORITY_HIGH_ACCURACY,
                0L
            ).setMinUpdateIntervalMillis(0L).build()

            val tempCallback = object : LocationCallback() {
                override fun onLocationResult(result: LocationResult) {
                    val location = result.lastLocation
                    if (location != null) {
                        Log.d(TAG, "singleShotRequestFallback: received location ${location.latitude}, ${location.longitude}")
                        handleLocationUpdate(location)
                    } else {
                        Log.w(TAG, "singleShotRequestFallback: received null location")
                    }
                    try {
                        fusedLocationClient.removeLocationUpdates(this)
                    } catch (ex: Exception) {
                        Log.w(TAG, "singleShotRequestFallback: failed to remove updates", ex)
                    }
                    onResult(location)
                }
            }

            fusedLocationClient.requestLocationUpdates(singleRequest, tempCallback, Looper.getMainLooper())
        } catch (e: Exception) {
            Log.w(TAG, "singleShotRequestFallback failed", e)
            onResult(null)
        }
    }

    // ---------------------------
    // Helpers
    // ---------------------------

    private fun hasLocationPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            appContext, Manifest.permission.ACCESS_FINE_LOCATION
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED ||
                ContextCompat.checkSelfPermission(
                    appContext, Manifest.permission.ACCESS_COARSE_LOCATION
                ) == android.content.pm.PackageManager.PERMISSION_GRANTED
    }

    private fun isLocationEnabled(): Boolean {
        val locationManager = appContext.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val gpsEnabled = try {
            locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
        } catch (ex: Exception) {
            false
        }
        val networkEnabled = try {
            locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
        } catch (ex: Exception) {
            false
        }
        return gpsEnabled || networkEnabled
    }

    private fun handleLocationUpdate(location: Location) {
        try {
            // ✅ Save location to AsyncStorage SharedPreferences
            prefs.edit()
                .putString("lastKnownLat", location.latitude.toString())
                .putString("lastKnownLng", location.longitude.toString())
                .putString("lastKnownLocationTime", System.currentTimeMillis().toString())
                .apply()

            // ✅ Read JWT token from AsyncStorage SharedPreferences and log it
            val prefs = appContext.getSharedPreferences("MyAppPrefs", Context.MODE_PRIVATE)
            val jwtToken = prefs.getString("jwtToken", null)
            Log.d("AppStartLogger", "JWT TOKEN NATIVE: $jwtToken")

        } catch (e: Exception) {
            Log.w(TAG, "Failed to persist lastKnown location to AsyncStorage", e)
        }
    }
}
