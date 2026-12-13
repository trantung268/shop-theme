/* ==========================================================================
   VELO POD — Storefront Engine (Carousels, Hero Slider, Ajax Cart, POD Tools)
   ========================================================================== */
(function () {
  'use strict';

  const cfg = window.VELO_CONFIG || {};

  function formatMoney(cents) {
    const amount = (Number(cents || 0) / 100).toFixed(2);
    const fmt = cfg.moneyFormat || '${{amount}}';
    return fmt
      .replace(/\{\{\s*amount_no_decimals\s*\}\}/g, Math.round(Number(cents || 0) / 100))
      .replace(/\{\{\s*amount_with_comma_separator\s*\}\}/g, amount.replace('.', ','))
      .replace(/\{\{\s*amount\s*\}\}/g, amount);
  }

  /* Dismissible Announcement Bar */
  document.querySelectorAll('[data-announcement-dismiss]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bar = btn.closest('.announcement-bar');
      if (bar) bar.classList.add('is-dismissed');
    });
  });

  /* Hero Split-Panel Slider */
  document.querySelectorAll('[data-hero-slider]').forEach((slider) => {
    const slides = Array.from(slider.querySelectorAll('[data-hero-slide]'));
    const dots = Array.from(slider.querySelectorAll('[data-hero-dot]'));
    if (slides.length <= 1) return;
    let current = 0;

    function goTo(idx) {
      current = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
    }

    const prev = slider.querySelector('[data-hero-prev]');
    const next = slider.querySelector('[data-hero-next]');
    if (prev) prev.addEventListener('click', () => goTo(current - 1));
    if (next) next.addEventListener('click', () => goTo(current + 1));
    dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
  });

  /* Reusable Horizontal Carousels (Occasions, Hobbies, Seasonal, New Arrivals, Reviews) */
  document.querySelectorAll('[data-carousel-container]').forEach((container) => {
    const track = container.querySelector('[data-carousel-track]');
    if (!track) return;
    const step = () => Math.max(260, Math.round(track.clientWidth * 0.72));

    container.querySelectorAll('[data-carousel-prev]').forEach((btn) => {
      btn.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    });
    container.querySelectorAll('[data-carousel-next]').forEach((btn) => {
      btn.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    });
  });

  /* Mobile Navigation Drawer */
  const mobileDrawer = document.getElementById('MobileDrawer');
  document.querySelectorAll('[data-mobile-menu-open]').forEach((btn) => {
    btn.addEventListener('click', () => mobileDrawer && mobileDrawer.classList.add('is-open'));
  });
  document.querySelectorAll('[data-mobile-menu-close]').forEach((btn) => {
    btn.addEventListener('click', () => mobileDrawer && mobileDrawer.classList.remove('is-open'));
  });

  /* Native <dialog> Modals */
  document.querySelectorAll('[data-dialog-open]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const target = document.getElementById(trigger.getAttribute('data-dialog-open'));
      if (target && typeof target.showModal === 'function') target.showModal();
    });
  });

  document.querySelectorAll('dialog.velo-dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.querySelectorAll('[data-dialog-close]').forEach((btn) => {
      btn.addEventListener('click', () => dialog.close());
    });
  });

  /* Size Guide IN / CM Toggle */
  const unitButtons = document.querySelectorAll('[data-size-unit]');
  unitButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const unit = btn.getAttribute('data-size-unit');
      unitButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
      document.querySelectorAll('[data-in][data-cm]').forEach((cell) => {
        cell.textContent = unit === 'cm' ? cell.getAttribute('data-cm') : cell.getAttribute('data-in');
      });
    });
  });

  /* Predictive Search inside Search Modal */
  const searchInput = document.querySelector('[data-predictive-search-input]');
  const searchResults = document.querySelector('[data-predictive-search-results]');
  let searchTimer = null;

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      const q = searchInput.value.trim();
      if (q.length < 2) { searchResults.innerHTML = ''; return; }
      searchTimer = setTimeout(async () => {
        try {
          const url = `${cfg.routes.predictiveSearchUrl || '/search/suggest'}.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=6`;
          const res = await fetch(url);
          if (!res.ok) return;
          const data = await res.json();
          const products = (data.resources && data.resources.results && data.resources.results.products) || [];
          if (!products.length) {
            searchResults.innerHTML = `<p style="color:var(--text-muted);margin-top:16px;">No gifts found for "${q.replace(/"/g, '&quot;')}".</p>`;
            return;
          }
          searchResults.innerHTML = `<div style="display:grid;gap:10px;margin-top:16px;">${products
            .map((p) => `
              <a href="${p.url}" style="display:flex;align-items:center;gap:12px;padding:10px;border:1px solid var(--border);border-radius:10px;">
                ${p.image ? `<img src="${p.image}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:6px;">` : ''}
                <div>
                  <div style="font-weight:600;font-size:0.88rem;">${p.title}</div>
                  <div style="font-size:0.84rem;color:var(--highlight);font-weight:700;">${p.price}</div>
                </div>
              </a>`)
            .join('')}</div>`;
        } catch (err) {}
      }, 240);
    });
  }

  /* Slide-Out Ajax Cart Drawer */
  const cartDrawer = document.getElementById('CartDrawer');
  const cartItemsEl = document.querySelector('[data-cart-items]');
  const cartSubtotalEl = document.querySelector('[data-cart-subtotal]');
  const shippingTextEl = document.querySelector('[data-shipping-text]');
  const shippingFillEl = document.querySelector('[data-shipping-fill]');

  function openCartDrawer() {
    if (!cartDrawer) return;
    cartDrawer.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function closeCartDrawer() {
    if (!cartDrawer) return;
    cartDrawer.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-cart-open]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (cfg.cartDrawerEnabled && cartDrawer) {
        e.preventDefault();
        refreshCart().then(openCartDrawer);
      }
    });
  });
  document.querySelectorAll('[data-cart-close]').forEach((btn) => {
    btn.addEventListener('click', closeCartDrawer);
  });

  function updateCartBadges(count) {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(count);
      el.setAttribute('data-count', String(count));
    });
  }

  function updateShippingBar(totalCents) {
    if (!cfg.freeShippingEnabled || !shippingTextEl || !shippingFillEl) return;
    const threshold = Number(cfg.freeShippingThresholdCents || 7500);
    const pct = Math.min(100, Math.round((totalCents / threshold) * 100));
    shippingFillEl.style.width = `${pct}%`;
    if (totalCents >= threshold) {
      shippingTextEl.textContent = cfg.strings.freeShippingUnlocked || 'Free shipping unlocked!';
    } else {
      shippingTextEl.textContent = (cfg.strings.freeShippingRemaining || 'Add {{ amount }} more for FREE shipping')
        .replace('{{ amount }}', formatMoney(threshold - totalCents));
    }
  }

  function renderCart(cart) {
    updateCartBadges(cart.item_count);
    updateShippingBar(cart.total_price);
    if (cartSubtotalEl) cartSubtotalEl.textContent = formatMoney(cart.total_price);
    if (!cartItemsEl) return;

    if (!cart.items || cart.items.length === 0) {
      cartItemsEl.innerHTML = `<div style="text-align:center;padding:40px 12px;color:var(--text-muted);">${cfg.strings.emptyCart || 'Your bag is empty.'}</div>`;
      return;
    }

    cartItemsEl.innerHTML = cart.items
      .map((item) => {
        const propsHtml = item.properties
          ? Object.entries(item.properties)
              .filter(([k, v]) => v && !k.startsWith('_'))
              .map(([k, v]) => `<div class="cart-item__meta"><strong>${k}:</strong> ${v}</div>`)
              .join('')
          : '';
        return `
          <div class="cart-item">
            <a href="${item.url}"><img class="cart-item__img" src="${item.image || ''}" alt="${item.title.replace(/"/g, '&quot;')}"></a>
            <div>
              <a href="${item.url}" class="cart-item__title">${item.product_title}</a>
              ${item.variant_title ? `<div class="cart-item__meta">${item.variant_title}</div>` : ''}
              ${propsHtml}
              <div class="cart-item__actions">
                <div class="qty-stepper">
                  <button type="button" data-qty-change="${item.quantity - 1}" data-key="${item.key}" aria-label="Decrease">&minus;</button>
                  <span>${item.quantity}</span>
                  <button type="button" data-qty-change="${item.quantity + 1}" data-key="${item.key}" aria-label="Increase">+</button>
                </div>
                <strong>${formatMoney(item.final_line_price)}</strong>
              </div>
            </div>
          </div>`;
      })
      .join('');

    cartItemsEl.querySelectorAll('[data-qty-change]').forEach((btn) => {
      btn.addEventListener('click', () => changeCartItem(btn.getAttribute('data-key'), Math.max(0, Number(btn.getAttribute('data-qty-change')))));
    });
  }

  async function refreshCart() {
    const res = await fetch('/cart.js', { headers: { Accept: 'application/json' } });
    const cart = await res.json();
    renderCart(cart);
    return cart;
  }

  async function changeCartItem(key, quantity) {
    const res = await fetch(`${cfg.routes.cartChangeUrl || '/cart/change'}.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id: key, quantity })
    });
    renderCart(await res.json());
  }

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!form.matches('[data-product-form], [data-quick-add-form]')) return;
    if (!cfg.cartDrawerEnabled || !cartDrawer) return;
    e.preventDefault();
    const btn = form.querySelector('[type="submit"]');
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    try {
      const res = await fetch(`${cfg.routes.cartAddUrl || '/cart/add'}.js`, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      });
      if (!res.ok) throw new Error('err');
      await refreshCart();
      openCartDrawer();
    } catch (err) {
      form.submit();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  });

  const drawerNote = document.querySelector('[data-cart-note]');
  if (drawerNote) {
    let noteTimer = null;
    drawerNote.addEventListener('input', () => {
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        fetch(`${cfg.routes.cartUpdateUrl || '/cart/update'}.js`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: drawerNote.value })
        });
      }, 450);
    });
  }

  /* Product Page Variant & Customizer */
  const productRoot = document.querySelector('[data-product-section]');
  if (productRoot) {
    const variantsScript = productRoot.querySelector('[data-product-variants]');
    const variants = variantsScript ? JSON.parse(variantsScript.textContent) : [];
    const variantIdInput = productRoot.querySelector('input[name="id"]');
    const priceEl = productRoot.querySelector('[data-product-price]');
    const compareEl = productRoot.querySelector('[data-product-compare-price]');
    const addBtn = productRoot.querySelector('[data-add-to-cart-btn]');
    const mainImg = productRoot.querySelector('[data-product-main-image]');

    productRoot.querySelectorAll('[data-option-input]').forEach((input) => {
      input.addEventListener('change', () => {
        const selectedOptions = [];
        productRoot.querySelectorAll('[data-option-group]').forEach((group) => {
          const checked = group.querySelector('input:checked');
          if (checked) {
            selectedOptions.push(checked.value);
            const labelEl = group.querySelector('[data-option-selected-value]');
            if (labelEl) labelEl.textContent = checked.value;
          }
        });
        const match = variants.find((v) => v.options.every((opt, idx) => opt === selectedOptions[idx]));
        if (match) {
          if (variantIdInput) variantIdInput.value = match.id;
          if (priceEl) priceEl.textContent = formatMoney(match.price);
          if (compareEl) {
            compareEl.textContent = match.compare_at_price > match.price ? formatMoney(match.compare_at_price) : '';
            compareEl.style.display = match.compare_at_price > match.price ? '' : 'none';
          }
          if (addBtn) {
            addBtn.disabled = !match.available;
            addBtn.textContent = match.available ? (cfg.strings.addToCart || 'Add to Bag') : (cfg.strings.soldOut || 'Sold Out');
          }
          if (match.featured_image && match.featured_image.src && mainImg) mainImg.src = match.featured_image.src;
        }
      });
    });

    productRoot.querySelectorAll('[data-thumb-src]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        if (mainImg) mainImg.src = thumb.getAttribute('data-thumb-src');
        productRoot.querySelectorAll('[data-thumb-src]').forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
      });
    });

    const customInput = productRoot.querySelector('[data-pod-custom-input]');
    const previewBox = productRoot.querySelector('[data-pod-preview-box]');
    const previewText = productRoot.querySelector('[data-pod-preview-text]');
    if (customInput && previewBox && previewText) {
      customInput.addEventListener('input', () => {
        const val = customInput.value.trim();
        previewText.textContent = val;
        previewBox.classList.toggle('is-visible', val.length > 0);
      });
    }
  }

  const sortSelect = document.querySelector('[data-collection-sort]');
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      const url = new URL(window.location.href);
      url.searchParams.set('sort_by', sortSelect.value);
      window.location.href = url.toString();
    });
  }
})();
