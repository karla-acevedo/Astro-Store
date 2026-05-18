import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro:schema';
import { db, eq, inArray, Order, OrderItem, Product, ProductImage, sql, User } from 'astro:db';
import { getSession } from 'auth-astro/server';
import { v4 as UUID } from 'uuid';
import { generateInvoicePDF } from '@/utils/pdf-generator';
import { sendInvoiceEmail } from '@/utils/email-sender';

export const placeOrder = defineAction({
  accept: 'json',
  input: z.array(
    z.object({
      productId: z.string(),
      size: z.string(),
      quantity: z.number().min(1),
    })
  ),
  handler: async (cart, { request }) => {
    const session = await getSession(request);
    const sessionUser = session?.user;

    if (!sessionUser?.email) {
      throw new ActionError({
        code: 'UNAUTHORIZED',
        message: 'Debes iniciar sesión para realizar una compra',
      });
    }

    if (cart.length === 0) {
      throw new ActionError({
        code: 'BAD_REQUEST',
        message: 'El carrito está vacío',
      });
    }

    // Carga datos completos del usuario desde la BD
    const [user] = await db
      .select()
      .from(User)
      .where(eq(User.email, sessionUser.email));

    if (!user) {
      throw new ActionError({ code: 'NOT_FOUND', message: 'Usuario no encontrado' });
    }

    // Carga productos del carrito desde la BD (precio real, stock real)
    const productIds = cart.map((item) => item.productId);
    const dbProducts = await db
      .select()
      .from(Product)
      .where(inArray(Product.id, productIds));

    // Carga 1 imagen por producto para la factura
    const dbImages = await db
      .select()
      .from(ProductImage)
      .where(inArray(ProductImage.productId, productIds));

    // Validaciones: existe, está habilitado, hay stock suficiente
    for (const item of cart) {
      const product = dbProducts.find((p) => p.id === item.productId);
      if (!product) {
        throw new ActionError({
          code: 'NOT_FOUND',
          message: `Producto ${item.productId} no encontrado`,
        });
      }
      if (!product.enabled) {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: `El producto "${product.title}" ya no está disponible`,
        });
      }
      if (product.stock < item.quantity) {
        throw new ActionError({
          code: 'BAD_REQUEST',
          message: `Stock insuficiente para "${product.title}" (disponibles: ${product.stock})`,
        });
      }
    }

    // Cálculo de totales con precios reales de la BD
    const items = cart.map((item) => {
      const product = dbProducts.find((p) => p.id === item.productId)!;
      return {
        productId: product.id,
        title: product.title,
        price: product.price,
        quantity: item.quantity,
        size: item.size,
      };
    });

    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const tax = subtotal * 0.15;
    const total = subtotal + tax;

    const orderId = UUID();
    const now = new Date();

    // Inserta orden, items y descuenta stock en una sola transacción
    const queries: any[] = [];

    queries.push(
      db.insert(Order).values({
        id: orderId,
        userId: user.id,
        subtotal,
        tax,
        total,
        status: 'paid',
        createdAt: now,
      })
    );

    for (const item of items) {
      queries.push(
        db.insert(OrderItem).values({
          id: UUID(),
          orderId,
          productId: item.productId,
          title: item.title,
          price: item.price,
          quantity: item.quantity,
          size: item.size,
        })
      );

      queries.push(
        db
          .update(Product)
          .set({ stock: sql`${Product.stock} - ${item.quantity}` })
          .where(eq(Product.id, item.productId))
      );
    }

    await db.batch(queries as any);

    // Genera el PDF
    const pdfBuffer = await generateInvoicePDF({
      orderId,
      customerName: user.name,
      customerEmail: user.email,
      items,
      subtotal,
      tax,
      total,
      date: now,
    });

    // Envía el correo (si falla, no impide la compra, solo lo loggeamos)
    try {
      await sendInvoiceEmail({
        to: user.email,
        customerName: user.name,
        orderId,
        total,
        pdfBuffer,
      });
    } catch (err) {
      console.error('No se pudo enviar el correo:', err);
    }

    // Devuelve PDF en base64 para que el navegador lo descargue
    return {
      orderId,
      total,
      pdfBase64: pdfBuffer.toString('base64'),
    };
  },
});