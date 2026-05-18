import { defineAction } from 'astro:actions';
import { z } from 'astro:schema';
import { db, eq, Product } from 'astro:db';
import { getSession } from 'auth-astro/server';

export const toggleProductEnabled = defineAction({
  accept: 'json',
  input: z.string(),
  handler: async (productId, { request }) => {
    const session = await getSession(request);
    const user = session?.user;

    if (!user) {
      throw new Error('Unauthorized');
    }

    const [product] = await db
      .select()
      .from(Product)
      .where(eq(Product.id, productId));

    if (!product) {
      throw new Error(`Product with id ${productId} not found`);
    }

    await db
      .update(Product)
      .set({ enabled: !product.enabled })
      .where(eq(Product.id, productId));

    return { ok: true, enabled: !product.enabled };
  },
});