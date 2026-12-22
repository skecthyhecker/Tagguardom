/**
 * TagGuard frontend configuration
 */
window.TG_CONFIG = {
  API_BASE: (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:4000/api'
    : '/api',
  CURRENCY: 'INR',
  CURRENCY_SYMBOL: '₹',
  FREE_SHIPPING_THRESHOLD: 499,
  SHIPPING_FLAT: 49,
  CART_KEY: 'tagguard_cart_v1',
  SITE_NAME: 'TagGuard'
};

window.formatPrice = function (n) {
  return '₹' + Number(n).toLocaleString('en-IN');
};
