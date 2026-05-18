import PDFDocument from 'pdfkit';

export interface InvoiceItem {
  title: string;
  size: string;
  quantity: number;
  price: number;
}

export interface InvoiceData {
  orderId: string;
  customerName: string;
  customerEmail: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  date: Date;
}

export async function generateInvoicePDF(data: InvoiceData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Encabezado
      doc.fontSize(24).fillColor('#2563eb').text('AstroStore', { align: 'left' });
      doc.fontSize(10).fillColor('#666').text('Factura electrónica', { align: 'left' });
      doc.moveDown(2);

      // Datos de la factura
      doc.fontSize(12).fillColor('#000');
      doc.text(`Factura #: ${data.orderId.slice(0, 8).toUpperCase()}`);
      doc.text(`Fecha: ${data.date.toLocaleDateString('es-SV', {
        year: 'numeric', month: 'long', day: 'numeric',
      })}`);
      doc.moveDown();

      // Datos del cliente
      doc.fontSize(12).fillColor('#000').text('Cliente:', { underline: true });
      doc.fontSize(11).text(data.customerName);
      doc.text(data.customerEmail);
      doc.moveDown(2);

      // Cabecera de tabla
      const tableTop = doc.y;
      doc.fontSize(10).fillColor('#fff');
      doc.rect(50, tableTop, 512, 25).fill('#2563eb');
      doc.fillColor('#fff');
      doc.text('Producto', 60, tableTop + 8, { width: 220 });
      doc.text('Talla', 290, tableTop + 8, { width: 50 });
      doc.text('Cant.', 350, tableTop + 8, { width: 50 });
      doc.text('Precio', 410, tableTop + 8, { width: 70 });
      doc.text('Subtotal', 490, tableTop + 8, { width: 70 });

      // Filas
      let yPos = tableTop + 30;
      doc.fillColor('#000').fontSize(10);
      for (const item of data.items) {
        doc.text(item.title, 60, yPos, { width: 220 });
        doc.text(item.size, 290, yPos, { width: 50 });
        doc.text(String(item.quantity), 350, yPos, { width: 50 });
        doc.text(`$${item.price.toFixed(2)}`, 410, yPos, { width: 70 });
        doc.text(`$${(item.price * item.quantity).toFixed(2)}`, 490, yPos, { width: 70 });
        yPos += 25;
      }

      doc.moveTo(50, yPos).lineTo(562, yPos).stroke('#ddd');
      yPos += 15;

      // Totales
      doc.fontSize(11);
      doc.text('Subtotal:', 410, yPos);
      doc.text(`$${data.subtotal.toFixed(2)}`, 490, yPos, { width: 70 });
      yPos += 18;
      doc.text('Impuesto (15%):', 410, yPos);
      doc.text(`$${data.tax.toFixed(2)}`, 490, yPos, { width: 70 });
      yPos += 18;
      doc.fontSize(13).fillColor('#2563eb');
      doc.text('Total:', 410, yPos);
      doc.text(`$${data.total.toFixed(2)}`, 490, yPos, { width: 70 });

      // Pie
      doc.fontSize(9).fillColor('#666');
      doc.text(
        '¡Gracias por tu compra! Si tienes preguntas, contáctanos.',
        50, 720, { align: 'center', width: 512 }
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}