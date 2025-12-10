package com.awesomeproject

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.facebook.react.bridge.*
import ai.onnxruntime.*
import java.io.ByteArrayInputStream
import java.io.File
import java.nio.FloatBuffer
import kotlin.math.sqrt

class FaceRecognitionModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var modelPath: String? = null
    private var session: OrtSession? = null

    init {
        // Load the model once when the app starts
        loadModel()
    }

    private fun loadModel() {
        try {
            modelPath = reactApplicationContext.assets.open("arcface.onnx").use {
                val file = File.createTempFile("arcface", ".onnx", reactApplicationContext.cacheDir)
                file.outputStream().use { output -> it.copyTo(output) }
                file.absolutePath
            }

            val environment = OrtEnvironment.getEnvironment()
            session = environment.createSession(modelPath, OrtSession.SessionOptions())
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    override fun getName(): String = "FaceRecognition"

  @ReactMethod
    fun compareFaces(base64Image1: String, base64Image2: String, promise: Promise) {
        try {
            val bitmap1 = decodeBase64ToBitmap(base64Image1)
            val bitmap2 = decodeBase64ToBitmap(base64Image2)

            val input1 = preprocess(bitmap1)
            val input2 = preprocess(bitmap2)

            // Use the already loaded session
            val embedding1 = runModel(input1)
            val embedding2 = runModel(input2)

            val similarity = cosineSimilarity(embedding1, embedding2)

            promise.resolve(similarity)
        } catch (e: Exception) {
            promise.reject("FACE_RECOGNITION_ERROR", e.message, e)
        }
    }

    private fun decodeBase64ToBitmap(base64: String): Bitmap {
        val decodedBytes = Base64.decode(base64, Base64.DEFAULT)
        return BitmapFactory.decodeStream(ByteArrayInputStream(decodedBytes))
    }

    private fun preprocess(bitmap: Bitmap): FloatArray {
        val resized = Bitmap.createScaledBitmap(bitmap, 112, 112, true)
        val input = FloatArray(3 * 112 * 112)

        for (y in 0 until 112) {
            for (x in 0 until 112) {
                val pixel = resized.getPixel(x, y)
                val r = ((pixel shr 16 and 0xFF) - 127.5f) / 128.0f
                val g = ((pixel shr 8 and 0xFF) - 127.5f) / 128.0f
                val b = ((pixel and 0xFF) - 127.5f) / 128.0f

                val idx = y * 112 + x
                input[idx] = r
                input[112 * 112 + idx] = g
                input[2 * 112 * 112 + idx] = b
            }
        }

        return input
    }

   private fun runModel(inputData: FloatArray): FloatArray {
        val buffer = FloatBuffer.wrap(inputData)
        val tensor = OnnxTensor.createTensor(OrtEnvironment.getEnvironment(), buffer, longArrayOf(1, 3, 112, 112))

        tensor.use {
            val inputName = session?.inputNames?.iterator()?.next() ?: return FloatArray(0)
            val results = session?.run(mapOf(inputName to tensor))
            val output = results?.get(0)?.value as Array<FloatArray>
            return output[0]
        }
    }
    private fun cosineSimilarity(vec1: FloatArray, vec2: FloatArray): Float {
        var dot = 0f
        var norm1 = 0f
        var norm2 = 0f
        for (i in vec1.indices) {
            dot += vec1[i] * vec2[i]
            norm1 += vec1[i] * vec1[i]
            norm2 += vec2[i] * vec2[i]
        }
        return dot / (sqrt(norm1) * sqrt(norm2))
    }
}
