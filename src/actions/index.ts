import { registerUser } from './auth';
import { loadProductsFromCart } from './cart/load-products-from-cart.action';
import { placeOrder } from './orders/place-order.action';
import { createUpdateProduct } from './products/create-update-product.action';
import { deleteProductImage } from './products/delete-product-image.action';
import { getProductBySlug } from './products/get-product-by-slug.action';
import { getProductsByPage } from './products/get-products-by-page.action';
import { toggleProductEnabled } from './products/toggle-product-enabled.action';

export const server = {
  // Auth
  registerUser,

  // Products (público)
  getProductsByPage,
  getProductBySlug,

  // Cart
  loadProductsFromCart,

  // Orders
  placeOrder,

  // Admin / Product
  createUpdateProduct,
  deleteProductImage,
  toggleProductEnabled,
};