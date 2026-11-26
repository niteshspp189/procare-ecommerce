import { 
  AbstractPaymentProvider,
} from "@medusajs/framework/utils"
// @ts-ignore
import Razorpay from "razorpay"

class RazorpayPaymentProviderService extends AbstractPaymentProvider {
  static identifier = "razorpay"
  protected razorpay_: any
  protected options_: any

  constructor(container: any, options: any) {
    super(container, options)
    this.options_ = options
    this.razorpay_ = new Razorpay({
      key_id: options.key_id,
      key_secret: options.key_secret,
    })
  }

  async getPaymentStatus(input: any): Promise<any> {
    const data = input.data || {}
    const status = data.status as string
    
    // If razorpay_payment_id is present, payment was completed on client
    if (data.razorpay_payment_id) {
      return "authorized"
    }

    switch (status) {
      case "created":
        return "pending"
      case "authorized":
        return "authorized"
      case "captured":
        return "captured"
      case "refunded":
        return "canceled"
      default:
        return "pending"
    }
  }

  async initiatePayment(input: any): Promise<any> {
    const { amount, currency_code, resource_id } = input
    const existingData = input.data || {}

    // Partial payment detection
    const isPartial = Boolean(existingData.is_partial || input.context?.is_partial)
    const partialPct = Number(existingData.partial_percentage || input.context?.partial_percentage || 15)

    let targetAmount = Math.round(amount) * 100
    if (isPartial) {
      targetAmount = Math.round((amount * partialPct) / 100) * 100
    }

    // IDEMPOTENCY CHECK: If a Razorpay order already exists on this session, reuse it if amount and mode match
    if (existingData.id && String(existingData.id).startsWith("order_")) {
      const existingAmount = existingData.amount
      const existingIsPartial = Boolean(existingData.is_partial)
      if (existingAmount === targetAmount && existingIsPartial === isPartial) {
        return {
          data: {
            ...existingData,
            ...(input.data || {}),
          },
        }
      }
    }

    try {
      const advanceRs = targetAmount / 100
      const balanceRs = isPartial ? Math.round(amount - advanceRs) : 0

      const order = await this.razorpay_.orders.create({
        amount: targetAmount,
        currency: currency_code.toUpperCase(),
        receipt: resource_id,
        payment_capture: 1,
        notes: {
          is_partial: isPartial ? "true" : "false",
          partial_percentage: String(partialPct),
          advance_amount: String(advanceRs),
          balance_cod: String(balanceRs),
          payment_mode: isPartial ? "partial_cod" : "prepaid",
        },
      })

      return {
        data: {
          ...order,
          is_partial: isPartial,
          partial_percentage: partialPct,
          advance_paid: advanceRs,
          cod_balance: balanceRs,
          payment_mode: isPartial ? "partial_cod" : "prepaid",
        },
      }
    } catch (error: any) {
      return {
        error: error.message,
        code: error.code,
      }
    }
  }

  async authorizePayment(input: any): Promise<any> {
    const data = input.data || {}
    const rzpPayId = data.razorpay_payment_id || (data.id && String(data.id).startsWith("pay_") ? data.id : null)
    const rzpOrderId = data.razorpay_order_id || (data.id && String(data.id).startsWith("order_") ? data.id : null)

    // In production, enforce live verification with Razorpay to prevent unpaid order creation
    if (this.options_?.key_id && this.options_?.key_secret) {
      // 1. If payment ID is present, verify directly
      if (rzpPayId) {
        try {
          const payment = await this.razorpay_.payments.fetch(String(rzpPayId))
          if (payment && (payment.status === "captured" || payment.status === "authorized")) {
            return {
              status: "authorized",
              data: {
                ...data,
                razorpay_payment_id: payment.id,
                status: payment.status,
              },
            }
          }
        } catch (err: any) {
          console.warn(`[RazorpayProvider] Payment verification error for ${rzpPayId}:`, err.message)
        }
      }

      // 2. If order ID is present, verify if order has any captured payment
      if (rzpOrderId) {
        try {
          const payments = await this.razorpay_.orders.fetchPayments(String(rzpOrderId))
          const capturedPay = payments?.items?.find((p: any) => p.status === "captured" || p.status === "authorized")
          if (capturedPay) {
            return {
              status: "authorized",
              data: {
                ...data,
                razorpay_payment_id: capturedPay.id,
                status: capturedPay.status,
              },
            }
          }
        } catch (err: any) {
          console.warn(`[RazorpayProvider] Order payments verification error for ${rzpOrderId}:`, err.message)
        }
      }

      // 3. If explicit status is already captured, permit
      if (data.status === "captured") {
        return {
          status: "authorized",
          data,
        }
      }

      // 4. Refuse authorization for unverified/unpaid session to prevent phantom unpaid orders
      console.warn(`[RazorpayProvider] Refusing authorization for unpaid session:`, {
        rzpOrderId,
        rzpPayId,
        sessionStatus: data.status,
      })
      return {
        status: "pending",
        data,
      }
    }

    return {
      status: "authorized",
      data: input.data,
    }
  }

  async cancelPayment(input: any): Promise<any> {
    return {
      data: input.data
    }
  }

  async capturePayment(input: any): Promise<any> {
    return {
      data: input.data
    }
  }

  async deletePayment(input: any): Promise<any> {
    return {
      data: input.data
    }
  }

  async refundPayment(input: any): Promise<any> {
    const { data, amount } = input
    const paymentId = data.razorpay_payment_id as string
    
    try {
      await this.razorpay_.payments.refund(paymentId, {
        amount: Math.round(amount) * 100,
      })
      
      return {
        data
      }
    } catch (error: any) {
      return {
        error: error.message,
        code: error.code,
      }
    }
  }

  async retrievePayment(input: any): Promise<any> {
    return {
      data: input.data
    }
  }

  async updatePayment(input: any): Promise<any> {
    const { data } = input
    
    return {
      data: {
        ...data,
      }
    }
  }

  async getWebhookActionAndData(data: any): Promise<any> {
    return {
      action: "not_supported"
    }
  }
}

export default RazorpayPaymentProviderService
