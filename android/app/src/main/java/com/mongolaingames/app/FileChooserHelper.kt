package com.mongolaingames.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.webkit.MimeTypeMap
import android.webkit.WebChromeClient
import java.util.Locale

object FileChooserHelper {

    private val EXTENSION_MIME_FALLBACKS = mapOf(
        "json" to "application/json",
        "zip" to "application/zip",
        "txt" to "text/plain",
        "md" to "text/markdown",
        "csv" to "text/csv",
        "log" to "text/plain",
        "yaml" to "text/plain",
        "yml" to "text/plain",
        "sql" to "text/plain",
        "js" to "text/javascript",
        "jsx" to "text/plain",
        "ts" to "text/plain",
        "tsx" to "text/plain",
        "kt" to "text/plain",
        "java" to "text/plain",
        "py" to "text/plain",
        "png" to "image/png",
        "jpg" to "image/jpeg",
        "jpeg" to "image/jpeg",
        "webp" to "image/webp",
    )

    fun createPickerIntent(params: WebChromeClient.FileChooserParams?): Intent {
        val intent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            putExtra(
                Intent.EXTRA_ALLOW_MULTIPLE,
                params?.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE,
            )
        }

        val rawAcceptTypes = params?.acceptTypes
            ?.flatMap { it.split(',') }
            ?.map { it.trim().lowercase(Locale.ROOT) }
            ?.filter { it.isNotEmpty() }
            .orEmpty()

        if (rawAcceptTypes.isEmpty() || rawAcceptTypes.contains("*/*")) {
            intent.type = "*/*"
            return intent
        }

        val resolvedMimeTypes = LinkedHashSet<String>()
        var hasUnmappedOrGenericExtension = false

        for (entry in rawAcceptTypes) {
            if (entry.startsWith('.')) {
                val ext = entry.removePrefix(".")
                val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
                    ?: EXTENSION_MIME_FALLBACKS[ext]
                if (mime != null) {
                    resolvedMimeTypes.add(mime)
                    if (mime == "text/plain" || ext in setOf("md", "ts", "tsx", "jsx", "kt", "py", "sql", "yaml", "yml")) {
                        // Some Android document providers expose code/markdown files as octet-stream.
                        hasUnmappedOrGenericExtension = true
                    }
                } else {
                    hasUnmappedOrGenericExtension = true
                }
            } else if (entry.contains('/')) {
                resolvedMimeTypes.add(entry)
            } else {
                hasUnmappedOrGenericExtension = true
            }
        }

        if (resolvedMimeTypes.isEmpty() || hasUnmappedOrGenericExtension) {
            intent.type = "*/*"
            return intent
        }

        val allImages = resolvedMimeTypes.all { it.startsWith("image/") }
        if (allImages) {
            intent.type = "image/*"
            intent.putExtra(Intent.EXTRA_MIME_TYPES, resolvedMimeTypes.toTypedArray())
        } else if (resolvedMimeTypes.size == 1) {
            intent.type = resolvedMimeTypes.first()
        } else {
            intent.type = "*/*"
            intent.putExtra(Intent.EXTRA_MIME_TYPES, resolvedMimeTypes.toTypedArray())
        }

        return intent
    }

    fun parseResult(resultCode: Int, data: Intent?): Array<Uri>? {
        if (resultCode != Activity.RESULT_OK || data == null) return null

        val clipData = data.clipData
        if (clipData != null && clipData.itemCount > 0) {
            return Array(clipData.itemCount) { index -> clipData.getItemAt(index).uri }
        }

        val singleUri = data.data
        return if (singleUri != null) arrayOf(singleUri) else null
    }
}
