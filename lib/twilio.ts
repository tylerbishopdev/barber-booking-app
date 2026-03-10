import 'server-only'
import twilio from 'twilio'

export const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!
)

export const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER!

export async function sendSMS(to: string, message: string) {
  try {
    const result = await twilioClient.messages.create({
      body: message,
      from: TWILIO_PHONE,
      to,
    })
    return { success: true, sid: result.sid }
  } catch (error) {
    console.error('[Twilio] SMS error:', error)
    return { success: false, error }
  }
}
