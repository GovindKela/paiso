package com.paisomobile.sms

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.provider.Telephony
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.security.MessageDigest

/**
 * Reads bank alert SMS for Paiso. Everything stays on the phone: JavaScript parses the messages and
 * only extracted fields are uploaded. Non-bank messages and OTPs are filtered out here (BankSmsFilter)
 * and are never passed to JavaScript.
 */
class SmsReaderModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

    private var receiver: BroadcastReceiver? = null

    override fun getName() = "PaisoSms"

    private fun hasPermission(permission: String) =
        ContextCompat.checkSelfPermission(context, permission) == PackageManager.PERMISSION_GRANTED

    /** Bank SMS received at or after [sinceMillis], oldest first: [{ ref, address, body, date }]. */
    @ReactMethod
    fun readBankSms(sinceMillis: Double, promise: Promise) {
        if (!hasPermission(Manifest.permission.READ_SMS)) {
            promise.reject("NO_PERMISSION", "SMS permission not granted")
            return
        }
        try {
            val results = Arguments.createArray()
            context.contentResolver.query(
                Telephony.Sms.Inbox.CONTENT_URI,
                arrayOf(Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE, Telephony.Sms.DATE_SENT),
                "${Telephony.Sms.DATE} >= ?",
                arrayOf(sinceMillis.toLong().toString()),
                "${Telephony.Sms.DATE} ASC",
            )?.use { cursor ->
                val addressCol = cursor.getColumnIndexOrThrow(Telephony.Sms.ADDRESS)
                val bodyCol = cursor.getColumnIndexOrThrow(Telephony.Sms.BODY)
                val dateCol = cursor.getColumnIndexOrThrow(Telephony.Sms.DATE)
                val sentCol = cursor.getColumnIndexOrThrow(Telephony.Sms.DATE_SENT)
                while (cursor.moveToNext()) {
                    val address = cursor.getString(addressCol)
                    val body = cursor.getString(bodyCol)
                    if (BankSmsFilter.accept(address, body)) {
                        val date = cursor.getLong(dateCol)
                        val sent = cursor.getLong(sentCol)
                        results.pushMap(toMap(address, body, date, if (sent > 0) sent else date))
                    }
                }
            }
            promise.resolve(results)
        } catch (e: Exception) {
            promise.reject("READ_FAILED", "Couldn't read SMS", e)
        }
    }

    /** Emits "PaisoBankSms" for each new bank SMS while the app is running. Missed ones are caught by the next inbox scan. */
    @ReactMethod
    fun startListening(promise: Promise) {
        if (!hasPermission(Manifest.permission.RECEIVE_SMS)) {
            promise.reject("NO_PERMISSION", "SMS permission not granted")
            return
        }
        if (receiver == null) {
            receiver = object : BroadcastReceiver() {
                override fun onReceive(ctx: Context, intent: Intent) {
                    val parts = Telephony.Sms.Intents.getMessagesFromIntent(intent) ?: return
                    if (parts.isEmpty()) return
                    // A long SMS arrives in several parts; join them back into one message.
                    val address = parts[0].displayOriginatingAddress
                    val body = parts.joinToString("") { it.displayMessageBody ?: "" }
                    val date = parts[0].timestampMillis
                    if (BankSmsFilter.accept(address, body) && context.hasActiveReactInstance()) {
                        context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                            .emit("PaisoBankSms", toMap(address, body, date, date))
                    }
                }
            }
            val filter = IntentFilter(Telephony.Sms.Intents.SMS_RECEIVED_ACTION)
            // The system broadcast is protected by BROADCAST_SMS, so only the OS can deliver it to us.
            ContextCompat.registerReceiver(context, receiver, filter, Manifest.permission.BROADCAST_SMS, null,
                ContextCompat.RECEIVER_EXPORTED)
        }
        promise.resolve(true)
    }

    @ReactMethod
    fun stopListening(promise: Promise) {
        receiver?.let { runCatching { context.unregisterReceiver(it) } }
        receiver = null
        promise.resolve(true)
    }

    // Required by NativeEventEmitter on the JS side.
    @ReactMethod
    fun addListener(eventName: String) = Unit

    @ReactMethod
    fun removeListeners(count: Double) = Unit

    override fun invalidate() {
        receiver?.let { runCatching { context.unregisterReceiver(it) } }
        receiver = null
        super.invalidate()
    }

    // The ref uses the sender's timestamp (PDU time): the live broadcast and the inbox row (DATE_SENT) share it,
    // while the inbox's received DATE differs from the broadcast by a little.
    private fun toMap(address: String, body: String, date: Long, sentAt: Long): WritableMap = Arguments.createMap().apply {
        putString("ref", sha256("$address|$sentAt|$body"))
        putString("address", address)
        putString("body", body)
        putDouble("date", date.toDouble())
    }

    /** Stable id for the message: the same SMS always gives the same ref, so uploads are idempotent. */
    private fun sha256(text: String): String =
        MessageDigest.getInstance("SHA-256").digest(text.toByteArray()).joinToString("") { "%02x".format(it) }
}
