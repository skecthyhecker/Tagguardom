/**
 * TagGuard Backend API
 * Simple, secure Express server for products, orders and health.
 * Cart state lives in the browser (localStorage); orders are persisted server-side.
 */

try { require('dotenv').config({ path: require('path').join(__dirname, '.env') }); } catch (_) {}
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const uuidv4 = () => {
  try { return require('uuid').v4(); } catch (_) {
    return crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex');
  }
};
// Optional zod — fall back to lightweight checks if not installed
let z = null;
try { z = require('zod'); } catch (_) {}

const app = express();
const PORT = process.env.PORT || 4000;
const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

// Ensure data files exist
if (!fs.existsSync(ORDERS_FILE)) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2));
}

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5500', '*'],
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));

// Simple request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// ─── Helpers ────────────────────────────────────────────────────────────────
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function getProducts() {
  return readJson(PRODUCTS_FILE);
}

function getOrders() {
  return readJson(ORDERS_FILE);
}

// ─── Validation ─────────────────────────────────────────────────────────────
function validateOrder(body) {
  if (z) {
    const addressSchema = z.object({
      fullName: z.string().min(2).max(120),
      phone: z.string().min(10).max(15),
      email: z.string().email(),
      line1: z.string().min(5).max(200),
      line2: z.string().max(200).optional().default(''),
      city: z.string().min(2).max(80),
      state: z.string().min(2).max(80),
      pincode: z.string().regex(/^\d{6}$/),
      country: z.string().default('India')
    });
    const orderItemSchema = z.object({
      productId: z.string(),
      variantId: z.string(),
      name: z.string(),
      price: z.number().positive(),
      quantity: z.number().int().positive().max(20)
    });
    const createOrderSchema = z.object({
      items: z.array(orderItemSchema).min(1),
      shippingAddress: addressSchema,
      billingAddress: addressSchema.optional(),
      paymentMethod: z.enum(['cod', 'upi', 'card', 'netbanking']),
      notes: z.string().max(500).optional().default(''),
      subtotal: z.number().nonnegative(),
      shipping: z.number().nonnegative(),
      total: z.number().positive()
    });
    return createOrderSchema.safeParse(body);
  }
  // Lightweight fallback without zod
  const errors = [];
  if (!body || !Array.isArray(body.items) || !body.items.length) errors.push('items required');
  const a = body && body.shippingAddress;
  if (!a || !a.fullName || !a.phone || !a.email || !a.line1 || !a.city || !a.state || !/^\d{6}$/.test(String(a.pincode || ''))) {
    errors.push('invalid shippingAddress');
  }
  if (!['cod', 'upi', 'card', 'netbanking'].includes(body.paymentMethod)) errors.push('invalid paymentMethod');
  if (typeof body.subtotal !== 'number' || typeof body.shipping !== 'number' || typeof body.total !== 'number') {
    errors.push('totals required');
  }
  if (errors.length) return { success: false, error: { flatten: () => ({ formErrors: errors }) } };
  return { success: true, data: body };
}

// ─── Routes ─────────────────────────────────────────────────────────────────

// Health
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'tagguard-api', time: new Date().toISOString() });
});

// List products
app.get('/api/products', (req, res) => {
  try {
    const products = getProducts();
    const { category, q } = req.query;
    let list = products;
    if (category) {
      list = list.filter(p => p.category === category);
    }
    if (q) {
      const term = String(q).toLowerCase();
      list = list.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.tagline.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term)
      );
    }
    res.json({ products: list });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

// Single product by id or slug
app.get('/api/products/:idOrSlug', (req, res) => {
  try {
    const products = getProducts();
    const p = products.find(
      x => x.id === req.params.idOrSlug || x.slug === req.params.idOrSlug
    );
    if (!p) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: p });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load product' });
  }
});

// Create order
app.post('/api/orders', (req, res) => {
  try {
    const parsed = validateOrder(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten ? parsed.error.flatten() : parsed.error
      });
    }
    const data = parsed.data;

    // Basic total integrity check (prevent client-side tampering)
    const calcSubtotal = data.items.reduce((s, i) => s + i.price * i.quantity, 0);
    if (Math.abs(calcSubtotal - data.subtotal) > 1) {
      return res.status(400).json({ error: 'Subtotal mismatch' });
    }
    const expectedShipping = calcSubtotal >= 499 ? 0 : 49;
    if (Math.abs(expectedShipping - data.shipping) > 1) {
      return res.status(400).json({ error: 'Shipping calculation mismatch' });
    }
    if (Math.abs(calcSubtotal + expectedShipping - data.total) > 1) {
      return res.status(400).json({ error: 'Total mismatch' });
    }

    // Stock check (simple)
    const products = getProducts();
    for (const item of data.items) {
      const prod = products.find(p => p.id === item.productId);
      if (!prod) {
        return res.status(400).json({ error: `Unknown product: ${item.productId}` });
      }
      const variant = (prod.variants || []).find(v => v.id === item.variantId) || { stock: prod.stock };
      if (variant.stock < item.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${prod.name} (${variant.name || 'default'})`
        });
      }
    }

    const order = {
      id: `TG-${Date.now().toString(36).toUpperCase()}-${uuidv4().slice(0, 6).toUpperCase()}`,
      status: data.paymentMethod === 'cod' ? 'confirmed' : 'pending_payment',
      createdAt: new Date().toISOString(),
      ...data,
      paymentStatus: data.paymentMethod === 'cod' ? 'cod' : 'awaiting'
    };

    const orders = getOrders();
    orders.push(order);
    writeJson(ORDERS_FILE, orders);

    // In a real system we would decrement stock here and trigger email / WhatsApp

    res.status(201).json({
      success: true,
      order: {
        id: order.id,
        status: order.status,
        total: order.total,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
        items: order.items,
        shippingAddress: order.shippingAddress
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get order by id (public lookup by order id only)
app.get('/api/orders/:id', (req, res) => {
  try {
    const orders = getOrders();
    const order = orders.find(o => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    // Return limited fields for privacy
    res.json({
      order: {
        id: order.id,
        status: order.status,
        createdAt: order.createdAt,
        items: order.items,
        subtotal: order.subtotal,
        shipping: order.shipping,
        total: order.total,
        paymentMethod: order.paymentMethod,
        shippingAddress: {
          fullName: order.shippingAddress.fullName,
          city: order.shippingAddress.city,
          state: order.shippingAddress.state,
          pincode: order.shippingAddress.pincode
        }
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load order' });
  }
});

// Admin-ish list (no auth in this demo — add real auth before production)
app.get('/api/admin/orders', (req, res) => {
  if (process.env.ADMIN_KEY && req.headers['x-admin-key'] !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const orders = getOrders();
    res.json({ orders: orders.slice().reverse() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list orders' });
  }
});

// Serve static frontend in production if desired
const FRONTEND_DIST = path.join(__dirname, '..', 'frontend');
if (fs.existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    const index = path.join(FRONTEND_DIST, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    next();
  });
}

// 404 for API
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, () => {
  console.log(`TagGuard API running on http://localhost:${PORT}`);
  console.log(`Products: ${getProducts().length}`);
});
