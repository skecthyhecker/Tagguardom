/**
 * Product catalog helpers + rendering
 */
(function () {
  const API = () => window.TG_CONFIG.API_BASE;

  async function fetchProducts(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`${API()}/products${qs ? '?' + qs : ''}`);
    if (!res.ok) throw new Error('Failed to load products');
    const data = await res.json();
    return data.products || [];
  }

  async function fetchProduct(idOrSlug) {
    const res = await fetch(`${API()}/products/${encodeURIComponent(idOrSlug)}`);
    if (!res.ok) throw new Error('Product not found');
    const data = await res.json();
    return data.product;
  }

  // Fallback static catalog if API is offline (demo resilience)
  const FALLBACK = [
    {
      id: 'student-pack',
      slug: 'student-pack',
      name: 'Student Pack',
      tagline: 'Everything a student needs',
      description: '2 Anti-Metal stickers + 4 QR stickers + 1 epoxy keychain.',
      price: 249,
      compareAtPrice: 347,
      badge: 'Best value',
      category: 'packs',
      images: [],
      variants: [{ id: 'standard', name: 'Standard', price: 249, stock: 1000 }],
      stock: 1000
    },
    {
      id: 'commuter-pack',
      slug: 'commuter-traveler-pro-pack',
      name: 'Commuter & Traveler Pro Pack',
      tagline: 'Full daily-carry + travel',
      description: '4 Anti-Metal stickers + 2 keychains + 1 luggage tag.',
      price: 499,
      compareAtPrice: 745,
      badge: 'Pro',
      category: 'packs',
      images: [],
      variants: [{ id: 'standard', name: 'Standard', price: 499, stock: 400 }],
      stock: 400
    },
    {
      id: 'keychain',
      slug: 'epoxy-nfc-keychain',
      name: 'Epoxy-Domed NFC Keychain',
      tagline: 'Scratch-proof resin dome',
      description: 'NFC + QR keychain with epoxy dome.',
      price: 199,
      badge: 'Most popular',
      category: 'keychains',
      images: [],
      model: null,
      variants: [{ id: 'classic-navy', name: 'Classic Navy', price: 199, stock: 320 }],
      stock: 320
    },
    {
      id: 'sticker-pack',
      slug: 'anti-metal-smart-stickers',
      name: 'Anti-Metal Smart Stickers',
      tagline: 'Works on metal',
      description: 'Ferrite-shielded NFC stickers.',
      price: 149,
      badge: 'Best for metal',
      category: 'stickers',
      images: [],
      variants: [{ id: 'pack-2', name: '2-pack', price: 149, stock: 500 }],
      stock: 500
    },
    {
      id: 'luggage',
      slug: 'rugged-silicone-luggage-tag',
      name: 'Rugged Silicone Luggage Tag',
      tagline: 'Travel ready',
      description: 'Silicone tag with stainless loop.',
      price: 299,
      badge: 'Travel ready',
      category: 'luggage',
      images: [],
      variants: [{ id: 'charcoal', name: 'Charcoal', price: 299, stock: 180 }],
      stock: 180
    },
    {
      id: 'pro-plan',
      slug: 'pro-plan-yearly',
      name: 'TagGuard Pro (Yearly)',
      tagline: 'Masked calling & family dashboard',
      description: 'Optional Pro upgrade.',
      price: 99,
      badge: 'Optional',
      category: 'subscription',
      images: [],
      variants: [{ id: 'yearly', name: '1 Year', price: 99, stock: 9999 }],
      stock: 9999
    }
  ];

  window.TGProducts = {
    async list(params) {
      try {
        return await fetchProducts(params);
      } catch {
        console.warn('API offline — using fallback catalog');
        return FALLBACK;
      }
    },
    async get(id) {
      try {
        return await fetchProduct(id);
      } catch {
        return FALLBACK.find(p => p.id === id || p.slug === id) || null;
      }
    },
    renderCard(p) {
      const variant = (p.variants && p.variants[0]) || { id: 'default', price: p.price };
      const img = (p.images && p.images[0]) || '';
      const strike = p.compareAtPrice
        ? `<span class="strike">${window.formatPrice(p.compareAtPrice)}</span>`
        : '';
      return `
        <article class="card prod-card reveal">
          <div class="media">
            ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
            ${img
              ? `<img src="${img}" alt="${p.name}" loading="lazy">`
              : `<div style="font-size:3rem;opacity:.35">🏷️</div>`}
          </div>
          <div class="body">
            <h3>${p.name}</h3>
            <p>${p.tagline || p.description || ''}</p>
            <div class="price-row">
              <span class="price">${window.formatPrice(variant.price)} ${strike}</span>
            </div>
            <div class="actions">
              <a class="btn sm o" href="product.html?id=${encodeURIComponent(p.id)}">Details</a>
              <button class="btn sm" data-add
                data-id="${p.id}"
                data-variant="${variant.id}"
                data-name="${p.name.replace(/"/g, '&quot;')}"
                data-price="${variant.price}"
                data-image="${img}">
                Add to cart
              </button>
            </div>
          </div>
        </article>`;
    }
  };
})();
