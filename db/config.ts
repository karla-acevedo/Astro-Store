import { column, defineDb, defineTable } from 'astro:db';

const User = defineTable({
  columns: {
    id: column.text({ primaryKey: true, unique: true }),
    name: column.text(),
    email: column.text({ unique: true }),
    password: column.text(),
    createdAt: column.date({ default: new Date() }),
    role: column.text({ references: () => Role.columns.id }),
  },
});

const Role = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    name: column.text(),
  },
});

const Product = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    description: column.text(),
    gender: column.text(),
    price: column.number(),
    sizes: column.text(),
    slug: column.text({ unique: true }),
    stock: column.number(),
    tags: column.text(),
    title: column.text(),
    type: column.text(),
    enabled: column.boolean({ default: true }),
    user: column.text({ references: () => User.columns.id }),
  },
});

const ProductImage = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    productId: column.text({ references: () => Product.columns.id }),
    image: column.text(),
  },
});

const Order = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    userId: column.text({ references: () => User.columns.id }),
    subtotal: column.number(),
    tax: column.number(),
    total: column.number(),
    status: column.text({ default: 'paid' }),
    createdAt: column.date({ default: new Date() }),
  },
});

const OrderItem = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    orderId: column.text({ references: () => Order.columns.id }),
    productId: column.text({ references: () => Product.columns.id }),
    title: column.text(),
    price: column.number(),
    quantity: column.number(),
    size: column.text(),
  },
});

export default defineDb({
  tables: {
    User,
    Role,
    Product,
    ProductImage,
    Order,
    OrderItem,
  },
});