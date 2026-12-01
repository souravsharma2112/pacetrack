
package com.pacetrack.location

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Looper
import androidx.core.content.ContextCompat

class GPSLocationModule(
    private val context: Context,
    private val onLocationReceived: (Location) -> Unit
) {

    // 1. Android LocationManager
    private val locationManager =
        context.getSystemService(Context.LOCATION_SERVICE) as LocationManager

    // 2. Check location permission
    fun hasLocationPermission(): Boolean {
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED
    }

    // 3. Check GPS provider status
    fun isGPSEnabled(): Boolean {
        return locationManager.isProviderEnabled(
            LocationManager.GPS_PROVIDER
        )
    }

    // 4. Get last known GPS location
    fun getLastKnownGPSLocation(): Location? {

        if (!hasLocationPermission()) {
            return null
        }

        return try {
            locationManager.getLastKnownLocation(
                LocationManager.GPS_PROVIDER
            )
        } catch (e: SecurityException) {
            e.printStackTrace()
            null
        }
    }

    // 5. Calculate cached location age
    fun getLocationAge(location: Location): Long {
        return (System.currentTimeMillis() - location.time) / 1000
    }

    // 6. GPS location listener
    private val locationListener = object : LocationListener {

        override fun onLocationChanged(location: Location) {

            println("---------- GPS UPDATE ----------")
            println("Latitude: ${location.latitude}")
            println("Longitude: ${location.longitude}")
            println("Accuracy: ${location.accuracy} meters")
            println("Altitude: ${location.altitude}")
            println("Speed: ${location.speed} m/s")
            println("Bearing: ${location.bearing}")
            println("Timestamp: ${location.time}")
            println("--------------------------------")

            // Send location to React Native bridge
            onLocationReceived(location)
        }

        override fun onProviderDisabled(provider: String) {
            println("GPS Disabled")
        }

        override fun onProviderEnabled(provider: String) {
            println("GPS Enabled")
        }

        @Deprecated("Deprecated in Android API")
        override fun onStatusChanged(
            provider: String?,
            status: Int,
            extras: Bundle?
        ) {}
    }

    // 7. Start GPS tracking
    fun startGPS(): Boolean {

        if (!hasLocationPermission()) {
            println("Location permission denied")
            return false
        }

        if (!isGPSEnabled()) {
            println("Please enable GPS")
            return false
        }

        return try {

            // Check cached location
            val lastLocation = getLastKnownGPSLocation()

            if (lastLocation != null) {
                val age = getLocationAge(lastLocation)

                println("Last known latitude: ${lastLocation.latitude}")
                println("Last known longitude: ${lastLocation.longitude}")
                println("Accuracy: ${lastLocation.accuracy} meters")
                println("Location age: $age seconds")
            } else {
                println("No cached GPS location available")
            }

            // Request continuous GPS updates
            locationManager.requestLocationUpdates(
                LocationManager.GPS_PROVIDER,
                1000L,
                0f,
                locationListener,
                Looper.getMainLooper()
            )

            println("GPS tracking started")
            true

        } catch (e: SecurityException) {
            println("Permission Error: ${e.message}")
            false

        } catch (e: Exception) {
            println("GPS Error: ${e.message}")
            false
        }
    }

    // 8. Stop GPS tracking
    fun stopGPS() {
        try {
            locationManager.removeUpdates(locationListener)
            println("GPS tracking stopped")
        } catch (e: Exception) {
            println("Stop GPS Error: ${e.message}")
        }
    }
}
