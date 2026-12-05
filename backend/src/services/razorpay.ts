import Razorpay from 'razorpay'
import crypto from 'crypto'

class RazorpayService {
  private getClient() {
    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    if (!keyId || !keySecret) {
      throw new Error('RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured')
    }
    return new Razorpay({ key_id: keyId, key_secret: keySecret })
  }

  /**
   * @description create a Razorpay payment link for a quotation amount (in paise)
   */
  async createPaymentLink({
    amount,
    description,
    referenceId,
    customerName,
    customerContact
  }: {
    amount: number
    description: string
    referenceId: string
    customerName: string
    customerContact: string
  }) {
    const client = this.getClient()
    return await client.paymentLink.create({
      amount,
      currency: 'INR',
      description,
      reference_id: referenceId,
      customer: {
        name: customerName,
        contact: customerContact
      },
      notify: { sms: false, email: false }
    })
  }

  /**
   * @description verify a Razorpay webhook payload signature
   */
  verifyWebhookSignature(body: string, signature: string) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!secret) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured')
    }
    const expected = crypto.createHmac('sha256', secret).update(body).digest('hex')
    return expected === signature
  }
}

export default new RazorpayService()
