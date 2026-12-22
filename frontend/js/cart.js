/**
 * TagGuard Cart — persistent localStorage cart with events
 */
(function () {
  const KEY = () => window.TG_CONFIG.CART_KEY;

  function load() {
    try {
      const raw = localStorage.getItem(KEY());
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function save(items) {
    localStorage.setItem(KEY(), JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('tg:cart', { detail: { items } }));
  }

  function findIndex(items, productId, variantId) {
    return items.findIndex(
      i => i.productId === productId && i.variantId === variantId
    );
  }

  const Cart = {
    getItems() {
      return load();
    },

    getCount() {
      return load().reduce((s, i) => s + i.quantity, 0);
    },

    getSubtotal() {
      return load().reduce((s, i) => s + i.price * i.quantity, 0);
    },

    getShipping() {
      const sub = this.getSubtotal();
      if (sub === 0) return 0;
      return sub >= window.TG_CONFIG.FREE_SHIPPING_THRESHOLD
        ? 0
        : window.TG_CONFIG.SHIPPING_FLAT;
    },

    getTotal() {
      return this.getSubtotal() + this.getShipping();
    },

    add({ productId, variantId, name, price, image, maxQty = 20 }) {
      const items = load();
      const idx = findIndex(items, productId, variantId);
      if (idx >= 0) {
        items[idx].quantity = Math.min(maxQty, items[idx].quantity + 1);
      } else {
        items.push({
          productId,
          variantId,
          name,
          price: Number(price),
          image: image || '',
          quantity: 1
        });
      }
      save(items);
      return items;
    },

    setQty(productId, variantId, qty) {
      const items = load();
      const idx = findIndex(items, productId, variantId);
      if (idx < 0) return items;
      qty = Math.max(0, Math.min(20, Number(qty) || 0));
      if (qty === 0) {
        items.splice(idx, 1);
      } else {
        items[idx].quantity = qty;
      }
      save(items);
      return items;
    },

    remove(productId, variantId) {
      return this.setQty(productId, variantId, 0);
    },

    clear() {
      save([]);
    }
  };

  window.TGCart = Cart;

  // Update cart badge wherever present
  function updateBadges() {
    const count = Cart.getCount();
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      el.textContent = count > 0 ? String(count) : '';
      el.style.display = count > 0 ? '' : 'none';
    });
  }

  window.addEventListener('tg:cart', updateBadges);
  document.addEventListener('DOMContentLoaded', updateBadges);
})();
