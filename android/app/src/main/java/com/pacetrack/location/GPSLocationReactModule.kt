
package com.pacetrack.location

import android.location.Location
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

class GPSLocationReactModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private var isTracking = false

    private val gpsModule = GPSLocationModule(reactContext) { location ->

        sendLocationToReactNative(location)

    }

    override fun getName(): String {
        return "GPSLocation"
    }


    // Send GPS coordinates to React Native
    private fun sendLocationToReactNative(location: Location) {

        val data = Arguments.createMap().apply {

            putDouble("latitude", location.latitude)
            putDouble("longitude", location.longitude)

            putDouble("accuracy", location.accuracy.toDouble())
            putDouble("altitude", location.altitude)

            putDouble("speed", location.speed.toDouble())
            putDouble("bearing", location.bearing.toDouble())

            putDouble("timestamp", location.time.toDouble())

        }

        reactContext
            .getJSModule(
                DeviceEventManagerModule.RCTDeviceEventEmitter::class.java
            )
            .emit("GPSLocationUpdate", data)

    }


    // Start GPS tracking
    @ReactMethod
    fun startTracking(promise: Promise) {

        try {

            if (!gpsModule.hasLocationPermission()) {

                promise.reject(
                    "PERMISSION_DENIED",
                    "Location permission required"
                )

                return
            }

            if (!gpsModule.isGPSEnabled()) {

                promise.reject(
                    "GPS_DISABLED",
                    "Please enable GPS"
                )

                return
            }

            if (isTracking) {

                promise.resolve("Already tracking")

                return
            }

            val started = gpsModule.startGPS()

            if (!started) {

                promise.reject(
                    "GPS_START_FAILED",
                    "Unable to start GPS tracking"
                )

                return
            }

            isTracking = true

            promise.resolve("GPS tracking started")

        } catch (e: Exception) {

            promise.reject(
                "GPS_ERROR",
                e.message,
                e
            )

        }

    }


    // Stop GPS tracking
    @ReactMethod
    fun stopTracking(promise: Promise) {

        try {

            gpsModule.stopGPS()

            isTracking = false

            promise.resolve("GPS tracking stopped")

        } catch (e: Exception) {

            promise.reject(
                "STOP_ERROR",
                e.message,
                e
            )

        }

    }


    // NativeEventEmitter compatibility
    @ReactMethod
    fun addListener(eventName: String) {}

    @ReactMethod
    fun removeListeners(count: Int) {}


    // Cleanup
    override fun invalidate() {

        gpsModule.stopGPS()

        isTracking = false

        super.invalidate()

    }

}
