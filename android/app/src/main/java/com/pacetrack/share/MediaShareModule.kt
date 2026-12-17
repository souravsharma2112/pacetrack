package com.pacetrack.share

import android.content.ClipData
import android.content.ContentValues
import android.content.Intent
import android.content.pm.PackageManager
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

class MediaShareModule(
    private val reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "MediaShare"

    private fun resolveLocalFile(uriOrPath: String): File {
        val cleanPath = if (uriOrPath.startsWith("file://")) {
            Uri.parse(uriOrPath).path ?: uriOrPath.removePrefix("file://")
        } else {
            uriOrPath
        }
        return File(cleanPath)
    }

    private fun saveToDeviceGallery(sourceFile: File, fileName: String): String? {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, fileName)
                    put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                    put(
                        MediaStore.Images.Media.RELATIVE_PATH,
                        "${Environment.DIRECTORY_PICTURES}/PaceTrack"
                    )
                    put(MediaStore.Images.Media.IS_PENDING, 1)
                }

                val resolver = reactContext.contentResolver
                val uri = resolver.insert(
                    MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                    values
                ) ?: return null

                try {
                    resolver.openOutputStream(uri)?.use { outStream ->
                        sourceFile.inputStream().use { inStream ->
                            inStream.copyTo(outStream)
                        }
                    } ?: run {
                        resolver.delete(uri, null, null)
                        return null
                    }

                    values.clear()
                    values.put(MediaStore.Images.Media.IS_PENDING, 0)
                    resolver.update(uri, values, null, null)
                    uri.toString()
                } catch (e: Exception) {
                    resolver.delete(uri, null, null)
                    throw e
                }
            } else {
                @Suppress("DEPRECATION")
                val picturesDir = Environment.getExternalStoragePublicDirectory(
                    Environment.DIRECTORY_PICTURES
                )
                val paceTrackDir = File(picturesDir, "PaceTrack")
                if (!paceTrackDir.exists()) {
                    paceTrackDir.mkdirs()
                }
                val galleryFile = File(paceTrackDir, fileName)
                sourceFile.copyTo(galleryFile, overwrite = true)
                MediaScannerConnection.scanFile(
                    reactContext,
                    arrayOf(galleryFile.absolutePath),
                    arrayOf("image/jpeg"),
                    null
                )
                "file://${galleryFile.absolutePath}"
            }
        } catch (_: Exception) {
            null
        }
    }

    @ReactMethod
    fun saveToPermanentMomentFile(
        sourceUri: String,
        workoutId: String,
        promise: Promise
    ) {
        try {
            val sourceFile = resolveLocalFile(sourceUri)
            if (!sourceFile.exists()) {
                promise.reject("FILE_NOT_FOUND", "Captured image file not found")
                return
            }

            val momentsDir = File(reactContext.filesDir, "moments")
            if (!momentsDir.exists()) {
                momentsDir.mkdirs()
            }

            val timestamp = System.currentTimeMillis()
            val safeId = workoutId.replace(Regex("[^a-zA-Z0-9_-]"), "_")
            val fileName = "PaceTrack_${safeId}_${timestamp}.jpg"
            val destFile = File(momentsDir, fileName)
            sourceFile.copyTo(destFile, overwrite = true)

            val galleryUri = saveToDeviceGallery(destFile, fileName)

            val result = Arguments.createMap().apply {
                putString("localUri", "file://${destFile.absolutePath}")
                putString("galleryUri", galleryUri)
                putBoolean("savedToGallery", galleryUri != null)
            }
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("SAVE_MOMENT_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun shareImage(
        imageUri: String,
        message: String,
        title: String,
        promise: Promise
    ) {
        try {
            val sourceFile = resolveLocalFile(imageUri)
            if (!sourceFile.exists()) {
                promise.reject("FILE_NOT_FOUND", "Image file does not exist: $imageUri")
                return
            }

            // Stage into internal cache/shared so FileProvider always has clean access across OEMs
            val shareDir = File(reactContext.cacheDir, "shared")
            if (!shareDir.exists()) {
                shareDir.mkdirs()
            }
            val ext = sourceFile.extension.ifBlank { "jpg" }
            val stagedFile = File(shareDir, "pacetrack_moment_${System.currentTimeMillis()}.$ext")
            sourceFile.copyTo(stagedFile, overwrite = true)

            val authority = "${reactContext.packageName}.pacetrack.fileprovider"
            val contentUri = FileProvider.getUriForFile(reactContext, authority, stagedFile)

            val mimeType = when (ext.lowercase()) {
                "png" -> "image/png"
                "webp" -> "image/webp"
                else -> "image/jpeg"
            }

            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                type = mimeType
                putExtra(Intent.EXTRA_STREAM, contentUri)
                if (message.isNotBlank()) {
                    putExtra(Intent.EXTRA_TEXT, message)
                }
                if (title.isNotBlank()) {
                    putExtra(Intent.EXTRA_SUBJECT, title)
                }
                clipData = ClipData.newRawUri(title.ifBlank { "Workout Moment" }, contentUri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }

            val resolvedActivities = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                reactContext.packageManager.queryIntentActivities(
                    sendIntent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                reactContext.packageManager.queryIntentActivities(
                    sendIntent,
                    PackageManager.MATCH_DEFAULT_ONLY
                )
            }

            for (resolveInfo in resolvedActivities) {
                reactContext.grantUriPermission(
                    resolveInfo.activityInfo.packageName,
                    contentUri,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            }

            val chooser = Intent.createChooser(
                sendIntent,
                title.ifBlank { "Share Workout Moment" }
            ).apply {
                clipData = ClipData.newRawUri(title.ifBlank { "Workout Moment" }, contentUri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }

            val activity = reactContext.currentActivity
            if (activity != null) {
                activity.startActivity(chooser)
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                reactContext.startActivity(chooser)
            }

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SHARE_IMAGE_ERROR", e.message, e)
        }
    }
}
