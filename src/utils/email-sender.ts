import { Resend } from 'resend';

const resend = new Resend(import.meta.env.RESEND_API_KEY);

interface SendInvoiceOptions {
  to: string;
  customerName: string;
  orderId: string;
  total: number;
  pdfBuffer: Buffer;
}

export async function sendInvoiceEmail({
  to,
  customerName,
  orderId,
  total,
  pdfBuffer,
}: SendInvoiceOptions) {
  const { data, error } = await resend.emails.send({
    from: `AstroStore <${import.meta.env.EMAIL_FROM}>`,
    to: [to],
    subject: `Tu factura de compra #${orderId.slice(0, 8).toUpperCase()}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #2563eb;">¡Gracias por tu compra, ${customerName}!</h1>
        <p>Tu pedido fue procesado correctamente.</p>
        <table style="margin: 20px 0; font-size: 14px;">
          <tr>
            <td style="padding: 5px 15px 5px 0; color: #666;">Número de orden:</td>
            <td style="padding: 5px 0;"><strong>${orderId.slice(0, 8).toUpperCase()}</strong></td>
          </tr>
          <tr>
            <td style="padding: 5px 15px 5px 0; color: #666;">Total:</td>
            <td style="padding: 5px 0;"><strong>$${total.toFixed(2)}</strong></td>
          </tr>
        </table>
        <p>Adjuntamos la factura en formato PDF.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
        <p style="color: #999; font-size: 12px;">AstroStore — Este es un correo automático.</p>
      </div>
    `,
    attachments: [
      {
        filename: `factura-${orderId.slice(0, 8)}.pdf`,
        content: pdfBuffer,
      },
    ],
  });

  if (error) {
    console.error('Error enviando correo:', error);
    throw new Error(error.message);
  }

  return data;
}