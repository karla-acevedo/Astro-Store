import type { ProductWithImages } from '@/interfaces';
import { defineAction } from 'astro:actions';
import { z } from 'astro:schema';

import { count, db, Product, ProductImage, sql } from 'astro:db';

export const getProductsByPage = defineAction({
  accept: 'json',
  input: z.object({
    page: z.number().optional().default(1),
    limit: z.number().optional().default(12),
    includeDisabled: z.boolean().optional().default(false),
  }),
  handler: async ({ page, limit, includeDisabled }) => {
    page = page <= 0 ? 1 : page;

    const whereEnabled = includeDisabled ? sql`` : sql`WHERE a.enabled = 1`;

    const totalQuery = sql`SELECT count(*) as count FROM ${Product} a ${whereEnabled}`;
    const { rows: totalRows } = await db.run(totalQuery);
    const totalCount = Number(totalRows[0].count) || 0;
    const totalPages = Math.ceil(totalCount / limit);

    if (totalPages > 0 && page > totalPages) {
      return {
        products: [] as ProductWithImages[],
        totalPages: totalPages,
      };
    }

    const productsQuery = sql`
      SELECT a.*,
        ( SELECT GROUP_CONCAT(image, ',') FROM
          ( SELECT * FROM ${ProductImage} WHERE productId = a.id LIMIT 2 )
        ) AS images
      FROM ${Product} a
      ${whereEnabled}
      LIMIT ${limit} OFFSET ${(page - 1) * limit};
    `;
    const { rows } = await db.run(productsQuery);

    const products = rows.map((product) => {
      return {
        ...product,
        images: product.images ? product.images : 'no-image.png',
      };
    }) as unknown as ProductWithImages[];

    return {
      products,
      totalPages,
    };
  },
});