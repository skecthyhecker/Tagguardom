/**
 * TagGuard Assistant — modular keyword + quick-reply chat
 * Ready to swap for a real AI endpoint later.
 */
(function () {
  const KB = [
    [/price|cost|₹|mrp|pack|how much/, "Student Pack is ₹249 and the Commuter & Traveler Pro Pack is ₹499. Individual stickers start at ₹149, keychains at ₹199, luggage tags at ₹299. Optional Pro plan is ₹99/year."],
    [/privacy|number|safe|mask|phone/, "Your phone number is never shown to finders. They share a live GPS pin on WhatsApp or use masked calling. Real numbers stay hidden."],
    [/battery|charge|power/, "No batteries! Passive NFC and laser-etched QR work for years with zero maintenance."],
    [/app|download/, "No app needed for owners or finders — everything opens in the browser. Activate once, then anyone can scan."],
    [/how|work|scan|tap|activate/, "Activate once with your 6-digit PIN, then a finder taps or scans, shares a live GPS pin, and you connect privately via WhatsApp or masked call."],
    [/airtag|jiotag|tracker|compet/, "AirTags cost ₹1,000–₹3,500 and need batteries. TagGuard is about a tenth of the price, sticks flat on metal, and never needs charging."],
    [/team|who|founder/, "We’re four students: Ayush Jha, Dharwik Singh, Ansh Kumar and Adwita."],
    [/market|tam|sam|som/, "We target India’s 350M+ urban commuters and students. Year 1–2 goal: 325,000+ packs."],
    [/product|sticker|keychain|luggage/, "We make Anti-Metal Smart Stickers, Epoxy NFC Keychains and Silicone Luggage Tags — plus Student and Pro packs."],
    [/ship|deliver|order|cart/, "Add items to cart, checkout with COD or UPI. Free shipping on orders ₹499+. Orders are confirmed instantly."],
    [/ask|invest|shark/, "Scroll to “The Ask” section on the home page for our investment ask and roadmap."],
    [/hi|hello|hey|namaste/, "Hi! Ask me about pricing, privacy, how it works, products or our team."]
  ];

  function timeStr() {
    return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }

  function init() {
    const w = document.getElementById('cbw');
    const m = document.getElementById('cbm');
    const inp = document.getElementById('cbi');
    const btn = document.getElementById('cbs');
    const toggle = document.getElementById('cbt');
    if (!w || !m || !inp) return;

    function add(text, cls) {
      const d = document.createElement('div');
      d.className = 'm ' + cls;
      d.innerHTML = text + `<span class="ts">${timeStr()}</span>`;
      m.appendChild(d);
      m.scrollTop = m.scrollHeight;
    }

    function typing(on) {
      let t = m.querySelector('.typing');
      if (on && !t) {
        t = document.createElement('div');
        t.className = 'm b typing';
        t.textContent = 'Typing…';
        m.appendChild(t);
        m.scrollTop = m.scrollHeight;
      } else if (!on && t) {
        t.remove();
      }
    }

    function reply(q) {
      const l = q.toLowerCase();
      const hit = KB.find(k => k[0].test(l));
      typing(true);
      setTimeout(() => {
        typing(false);
        add(
          hit
            ? hit[1]
            : "I can help with pricing, privacy, products, how it works, shipping or the team. Try one of those!",
          'b'
        );
      }, 450 + Math.random() * 350);
    }

    function send() {
      const q = inp.value.trim();
      if (!q) return;
      add(q, 'u');
      inp.value = '';
      reply(q);
    }

    // Welcome + quick replies
    if (!m.children.length) {
      add("Hi! I’m the TagGuard assistant. Ask me anything about products, privacy or recovery.", 'b');
      const qr = document.createElement('div');
      qr.className = 'quick-replies';
      ['Pricing', 'How it works', 'Privacy', 'Products'].forEach(label => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click', () => {
          add(label, 'u');
          reply(label);
        });
        qr.appendChild(b);
      });
      m.parentNode.insertBefore(qr, m.nextSibling);
    }

    if (toggle) toggle.addEventListener('click', () => w.classList.toggle('on'));
    if (btn) btn.addEventListener('click', send);
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') send();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
