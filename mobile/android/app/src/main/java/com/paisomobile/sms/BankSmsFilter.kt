package com.paisomobile.sms

/**
 * First privacy gate, on the phone: only messages that look like bank alerts ever reach JavaScript.
 * OTPs and personal messages are dropped here and never leave this class.
 */
object BankSmsFilter {

    // Indian DLT sender ids look like "AX-HDFCBK" or "VM-SBIINB-S": 2 letters, a dash, 6 alphanumerics.
    private val DLT_SENDER = Regex("^[A-Z]{2}-[A-Z0-9]{6}(-[A-Z])?$")

    // Sender codes of banks and payment apps whose alerts we parse (suffix after the 2-letter prefix).
    private val BANK_CODES = listOf(
        "HDFCBK", "HDFCBN", "SBIINB", "SBIPSG", "CBSSBI", "SBIUPI", "ICICIB", "ICICIT", "AXISBK", "AXISMR",
        "KOTAKB", "KOTAKM", "PNBSMS", "BOBTXN", "CANBNK", "UNIONB", "IDFCFB", "INDUSB", "YESBNK", "PAYTMB",
        "AIRBNK", "FEDBNK", "IOBCHN", "CENTBK", "UCOBNK", "BOIIND",
    )

    private val OTP_WORDS = Regex("\\b(otp|one[- ]time password|verification code|passcode)\\b", RegexOption.IGNORE_CASE)
    private val MONEY = Regex("(rs\\.?|inr|₹)\\s?[0-9]", RegexOption.IGNORE_CASE)

    fun isBankSender(address: String?): Boolean {
        val sender = address?.trim()?.uppercase() ?: return false
        if (!DLT_SENDER.matches(sender)) return false
        val code = sender.substring(3, 9)
        return BANK_CODES.any { code.startsWith(it.take(5)) }
    }

    /** True only for bank-sender messages that mention money and are not OTPs. */
    fun accept(address: String?, body: String?): Boolean {
        if (body.isNullOrBlank() || !isBankSender(address)) return false
        if (OTP_WORDS.containsMatchIn(body)) return false
        return MONEY.containsMatchIn(body)
    }
}
