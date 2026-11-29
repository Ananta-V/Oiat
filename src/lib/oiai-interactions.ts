// @ts-nocheck
import OIAI_IMAGES from "../data/oiai-images.json";

let initialized = false;

export function initializeOiAI() {
  if (initialized) return;
  initialized = true;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

  // The data-oiai-image attributes are a photo registry: assign local image paths before rendering.
  document.querySelectorAll('img[data-oiai-image]').forEach(img => {
    const key = img.getAttribute('data-oiai-image');
    const photo = OIAI_IMAGES[key];
    if (photo) {
      img.src = photo;
      img.removeAttribute('data-oiai-image');
      img.decoding = 'async';
    }
  });

  const freeDeliveryAt = 799;
  const fallbackPhoto = OIAI_IMAGES.dark;

  const CANONICAL_ELEMENTS = [
    { id: 1, name: 'Almond Crunch', price: 349, weight: 'Box of 6 pieces (120g)', personality: 'Shy, romantic, full of surprises', tagline: 'A little nut. A lot of feelings.', ingredients: 'Dark chocolate shell with a roasted almond in the centre', filter: 'Filled Centres', category: 'Filled Centres', kind: 'DARK CHOCOLATE', badge: 'A NUTTY LITTLE SECRET', desc: 'Handcrafted rich chocolate shell filled with a whole roasted crunchy almond in the center.', notes: 'Roasted almond centre · smooth chocolate shell', image: '/images/oiai/almond-crunch.jpg', tint: '#a56842', variants: [{ pieces: 3, price: 180 }, { pieces: 6, price: 349 }, { pieces: 12, price: 680 }] },
    { id: 2, name: 'Cashew Dream', price: 349, weight: 'Box of 6 pieces (120g)', personality: 'Bold, addictive, impossible to resist', tagline: 'You said just one. We both know.', ingredients: 'Dark chocolate with a whole roasted cashew in the centre', filter: 'Filled Centres', category: 'Filled Centres', kind: 'DARK CHOCOLATE', badge: 'COCOA MEETS CRUNCH', desc: 'Deep dark chocolate domes wrapped around whole roasted golden cashews.', notes: 'Dark chocolate · roasted cashew centre', image: '/images/oiai/cashew-dream.jpg', tint: '#5a2918', variants: [{ pieces: 3, price: 180 }, { pieces: 6, price: 349 }, { pieces: 12, price: 680 }] },
    { id: 3, name: 'Nutella Treat', price: 379, weight: 'Box of 6 pieces (125g)', personality: 'Soft-hearted, indulgent, dangerously smooth', tagline: 'Resistance was never an option.', ingredients: 'Dark chocolate shell with a rich Nutella centre', filter: 'Filled Centres', category: 'Filled Centres', kind: 'DARK CHOCOLATE', badge: 'THE SOFT MIDDLE', desc: 'Hand-cast chocolate domes with a rich, molten hazelnut-Nutella filling oozing from the center.', notes: 'Dark chocolate · Nutella centre', image: '/images/oiai/nutella-treat.jpg', tint: '#6c351f', variants: [{ pieces: 3, price: 195 }, { pieces: 6, price: 379 }, { pieces: 12, price: 740 }] },
    { id: 4, name: 'Waffer Wonder', price: 399, weight: 'Box of 8 pieces (140g)', personality: 'Chaotic, bubbly, the life of the party', tagline: 'Crunchy wafer crisps tucked under rich handcrafted chocolate.', ingredients: 'Crispy wafer layers and chocolate-chip crunch covered in chocolate', filter: 'Crunch & Crisps', category: 'Crunch & Crisps', kind: 'CRUNCH & CRISPS', badge: 'THE HAPPY CRUNCH', desc: 'Crispy, flaky wafer layers and crunchy crisps covered in thick handcrafted chocolate.', notes: 'Crispy wafers · crunchy crisps · chocolate coating', image: '/images/oiai/wafer-wonder.jpg', tint: '#b77f57', variants: [{ pieces: 4, price: 210 }, { pieces: 8, price: 399 }, { pieces: 16, price: 780 }] },
    { id: 5, name: 'Marble Magic', price: 369, weight: 'Box of 6 pieces (120g)', personality: 'Unpredictable, playful, two-sided', tagline: "Can't choose? Neither could we.", ingredients: 'Marbled white and dark chocolate with a creamy swirl interior', filter: 'Milk & Marble', category: 'Milk & Marble', kind: 'MILK & MARBLE', badge: 'TWO TONES, ONE BITE', desc: 'Artisanal marbled swirl blending pure white and deep dark chocolate with a creamy swirl interior.', notes: 'White chocolate · dark chocolate · marbled swirl', image: '/images/oiai/marble-magic.jpg', tint: '#c4936b', variants: [{ pieces: 3, price: 190 }, { pieces: 6, price: 369 }, { pieces: 12, price: 720 }] },
    { id: 6, name: 'Dryfruit Delight', price: 379, weight: 'Box of 6 pieces (130g)', personality: 'Rich, wholesome, celebrated and golden', tagline: 'Studded with almonds, pumpkin seeds and cashews.', ingredients: 'Premium white chocolate with roasted almonds, pumpkin seeds and dry fruits', filter: 'Milk & Marble', category: 'Milk & Marble', kind: 'WHITE CHOCOLATE', badge: 'GOLDEN HARVEST', desc: 'Creamy white chocolate packed with roasted almonds, golden cashews, and crunchy pumpkin seeds.', notes: 'White chocolate · roasted dry fruits · pumpkin seeds', image: '/images/oiai/dryfruit-delight.jpg', tint: '#d0a06e', variants: [{ pieces: 3, price: 195 }, { pieces: 6, price: 379 }, { pieces: 12, price: 740 }] },
    { id: 7, name: 'Our Chocolate Affair', price: 799, weight: 'Assorted Box of 14 pieces (250g)', personality: 'Grand, generous, the ultimate gift', tagline: 'Our complete collection together on one board.', ingredients: 'Assorted handmade collection of all our signature chocolates', filter: 'Plain Dark', category: 'Plain Dark', kind: 'COLLECTION BOX', badge: 'COMPLETE COLLECTION', desc: 'The grand tasting collection featuring every handcrafted chocolate from our tiny kitchen on one presentation board.', notes: 'Assorted praline & truffle collection · 7 creations', image: '/images/oiai/chocolate-affair.jpg', tint: '#4a2114', variants: [{ pieces: 7, price: 420 }, { pieces: 14, price: 799 }, { pieces: 28, price: 1550 }] }
  ];

  let PRODUCTS = CANONICAL_ELEMENTS.map(item => ({ ...item }));

  const state = {
    filter: 'All', sort: 'featured',
    cart: loadCart(), loved: new Set(), activeProduct: null
  };

  function loadCart() {
    try {
      const value = JSON.parse(localStorage.getItem('oiai-cart') || '[]');
      if (!Array.isArray(value)) return [];
      return value.filter(item => PRODUCTS.some(p => String(p.id) === String(item.id)) && Number(item.qty) > 0)
        .map(item => ({ id: item.id, qty: Math.min(99, Math.floor(Number(item.qty))) }));
    } catch (_) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem('oiai-cart', JSON.stringify(state.cart)); } catch (_) { /* Storage is optional for the demo. */ }
  }
  function getVisibleProducts() {
    return PRODUCTS.filter(product => state.filter === 'All' || (product.filter || product.category) === state.filter);
  }
  function getCartItemQty(productId: any, pieces?: number) {
    const idStr = String(productId);
    if (pieces !== undefined && pieces !== null) {
      const item = state.cart.find((row: any) => String(row.id) === idStr && Number(row.pieces || 6) === Number(pieces));
      return item ? item.qty : 0;
    }
    return state.cart
      .filter((row: any) => String(row.id) === idStr)
      .reduce((sum: number, row: any) => sum + (row.qty || 0), 0);
  }
  function renderCardCartHtml(productId: any, productName: string, pieces?: number) {
    const activePieces = pieces || (selectedVariants[String(productId)]?.pieces) || 6;
    const qty = getCartItemQty(productId, activePieces);
    if (qty > 0) {
      return `<div class="card-qty-control">
        <button type="button" class="card-qty-btn card-qty-minus" data-card-qty-change="-1" data-product-id="${productId}" data-card-pieces="${activePieces}" aria-label="Decrease quantity of ${escapeHTML(productName)}">−</button>
        <span class="card-qty-count" data-card-qty-val="${productId}" aria-live="polite">${qty}</span>
        <button type="button" class="card-qty-btn card-qty-plus" data-card-qty-change="1" data-product-id="${productId}" data-card-pieces="${activePieces}" aria-label="Increase quantity of ${escapeHTML(productName)}">+</button>
      </div>`;
    }
    return `<button type="button" class="card-add-btn" data-add-to-cart="${productId}" data-card-pieces="${activePieces}" aria-label="Add ${escapeHTML(productName)} to bag">
      <span class="card-add-plus">+</span> Add
    </button>`;
  }
  const selectedVariants: Record<string, { pieces: number; price: number }> = {};

  function getProductVariants(product: any): Array<{ pieces: number; price: number }> {
    if (product?.variants && Array.isArray(product.variants) && product.variants.length > 0) {
      return product.variants.map((v: any) => ({
        pieces: Number(v.pieces) || 6,
        price: Number(v.price) || Number(product.price) || 0,
      }));
    }
    const basePrice = Number(product?.price) || 349;
    return [
      { pieces: 3, price: Math.max(10, Math.round((basePrice * 0.55) / 10) * 10) },
      { pieces: 6, price: basePrice },
      { pieces: 12, price: Math.max(20, Math.round((basePrice * 1.9) / 10) * 10) },
    ];
  }

  function selectProductVariant(productId: any, pieces: number, price: number) {
    const idStr = String(productId);
    selectedVariants[idStr] = { pieces, price };
    const product = PRODUCTS.find(p => String(p.id) === idStr);
    if (!product) return;

    const cards = $$(`.product-card[data-product-id="${idStr}"]`);
    cards.forEach(card => {
      // 1. Update variant buttons active state
      const btns = card.querySelectorAll<HTMLButtonElement>('[data-variant-tier]');
      btns.forEach(b => {
        const pCount = Number(b.dataset.variantPieces);
        const isMatch = pCount === pieces;
        b.classList.toggle('is-selected', isMatch);
        b.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
      });

      // 2. Update top price
      const topPriceEl = card.querySelector<HTMLElement>(`[data-card-price="${idStr}"]`);
      if (topPriceEl) {
        topPriceEl.textContent = money(price);
      }

      // 3. Update bottom pill text: Box of X pieces
      const bottomPillEl = card.querySelector<HTMLElement>(`[data-card-pill="${idStr}"]`);
      if (bottomPillEl) {
        bottomPillEl.textContent = `${money(price)} · Box of ${pieces} pieces`;
      }

      // 4. Update WhatsApp order button
      const waBtn = card.querySelector<HTMLAnchorElement>('.card-wa-btn');
      if (waBtn) {
        const waText = encodeURIComponent(`Hi Laxmi! I'd love to order a Box of ${pieces} pieces of ${product.name} (${money(price)}) from OiAI Chocolates. How can we coordinate?`);
        waBtn.href = `https://wa.me/916303648554?text=${waText}`;
      }

      // 5. Update card cart controls for this specific variant
      const container = card.querySelector('.card-cart-controls');
      if (container) {
        container.innerHTML = renderCardCartHtml(product.id, product.name, pieces);
      }
    });

    // Also update Quick View modal if open for this product
    if (state.activeProduct && String(state.activeProduct) === idStr) {
      const qvPriceEl = $('.qv-price-tag');
      if (qvPriceEl) qvPriceEl.textContent = money(price);
      const qvWeightEl = $('.qv-weight-badge');
      if (qvWeightEl) qvWeightEl.textContent = `Box of ${pieces} pieces`;
      const qvWaBtn = $('.qv-whatsapp-order-btn') as HTMLAnchorElement | null;
      if (qvWaBtn) {
        const waText = encodeURIComponent(`Hi Laxmi! I'd love to order a Box of ${pieces} pieces of ${product.name} (${money(price)}) from OiAI Chocolates. How can we coordinate delivery in Hyderabad?`);
        qvWaBtn.href = `https://wa.me/916303648554?text=${waText}`;
      }
      const qvWrap = $(`[data-qv-cart-controls="${idStr}"]`);
      if (qvWrap) {
        const qty = getCartItemQty(idStr, pieces);
        if (qty > 0) {
          qvWrap.innerHTML = `<div class="card-qty-control qv-qty-control">
            <button type="button" class="card-qty-btn card-qty-minus" data-card-qty-change="-1" data-product-id="${product.id}" data-card-pieces="${pieces}" aria-label="Decrease quantity of ${escapeHTML(product.name)}">−</button>
            <span class="card-qty-count" data-card-qty-val="${product.id}">${qty} in bag</span>
            <button type="button" class="card-qty-btn card-qty-plus" data-card-qty-change="1" data-product-id="${product.id}" data-card-pieces="${pieces}" aria-label="Increase quantity of ${escapeHTML(product.name)}">+</button>
          </div>`;
        } else {
          qvWrap.innerHTML = `<button type="button" class="card-add-btn qv-add-btn button button-ink" data-add-to-cart="${product.id}" data-card-pieces="${pieces}" aria-label="Add ${escapeHTML(product.name)} to bag">
            <span class="card-add-plus">+</span> Add to Bag
          </button>`;
        }
      }
    }
  }

  function productCard(product, index) {
    const variants = getProductVariants(product);
    const activeVariant = selectedVariants[String(product.id)] || variants.find(v => v.pieces === 6) || variants[0];
    const activePrice = activeVariant.price;
    const activePieces = activeVariant.pieces;

    const waText = encodeURIComponent(`Hi Laxmi! I'd love to order a Box of ${activePieces} pieces of ${product.name} (${money(activePrice)}) from OiAI Chocolates. How can we coordinate?`);
    const totalCountStr = String(PRODUCTS.length).padStart(2, '0');
    const indexStr = String(index + 1).padStart(2, '0');
    return `<div class="product-card hanging-product" data-product-name="${escapeHTML(product.name)}" data-product-id="${product.id}" role="button" tabindex="0" aria-label="View details for ${escapeHTML(product.name)}" style="--hang-angle:${index % 2 ? '1.15deg' : '-1.05deg'};--hang-drop:${[0, 8, 3, 11, 2, 7, 1, 9, 4][index] || 0}px;animation-delay:${Math.min(index, 8) * 45}ms">
    <span class="product-card-kicker"><span>${indexStr} / ${totalCountStr}</span><span>${escapeHTML(product.badge || 'SMALL BATCH')}</span></span>
    <span class="product-photo-frame"><img src="${product.image}" alt="${escapeHTML(product.name)}" loading="eager" onerror="this.onerror=null;this.src='${fallbackPhoto}'" /></span>
    <span class="product-info">
      <span class="product-meta"><span>${escapeHTML(product.kind)}</span><span>SMALL BATCH</span></span>
      <span class="product-title-row">
        <span class="product-title">${escapeHTML(product.name)}</span>
        <span class="product-card-price" data-card-price="${product.id}">${money(activePrice)}</span>
      </span>
      <span class="product-personality">${escapeHTML(product.personality)}</span>
      <span class="product-tagline">“${escapeHTML(product.tagline)}”</span>

      <!-- PIECE & PRICE VARIANT SELECTOR -->
      <div class="product-variant-selector">
        <div class="variant-columns-wrap">
          ${variants.map(v => {
            const isSelected = v.pieces === activePieces;
            return `
              <button
                type="button"
                class="product-variant-btn ${isSelected ? 'is-selected' : ''}"
                data-variant-tier
                data-product-id="${product.id}"
                data-variant-pieces="${v.pieces}"
                data-variant-price="${v.price}"
                aria-pressed="${isSelected ? 'true' : 'false'}"
                aria-label="${v.pieces} pieces for ${money(v.price)}"
              >
                <span class="variant-pcs-label">${v.pieces} Pcs</span>
                <span class="variant-price-pill">${money(v.price)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <span class="product-card-bottom">
        <span class="product-price-pill" data-card-pill="${product.id}">${money(activePrice)} · Box of ${activePieces} pieces</span>
        <div class="card-cart-controls">
          ${renderCardCartHtml(product.id, product.name, activePieces)}
        </div>
        <span class="card-action-links">
          <a href="https://wa.me/916303648554?text=${waText}" target="_blank" rel="noopener noreferrer" class="card-wa-btn" onclick="event.stopPropagation()" aria-label="Order ${escapeHTML(product.name)} on WhatsApp">Order 💬</a>
          <span class="batch-mark">Details &amp; Notes ↗</span>
        </span>
      </span>
    </span>
  </div>`;
  }
  function getProductColumns() {
    if (window.matchMedia('(max-width: 700px)').matches) return 1;
    if (window.matchMedia('(max-width: 1100px)').matches) return 2;
    return 3;
  }
  function getCategories() {
    // Canonical categories from the repo elements always come first:
    const core = ['Filled Centres', 'Milk & Marble', 'Crunch & Crisps', 'Plain Dark'];
    const seen = new Set(core);
    const extra = [];
    PRODUCTS.forEach(p => {
      const c = (p.category || p.filter || '').trim();
      if (c && !seen.has(c)) {
        seen.add(c);
        extra.push(c);
      }
    });
    return [...core, ...extra];
  }
  function renderFilterChips() {
    const filterList = $('#filter-list');
    if (!filterList) return;
    const cats = getCategories();
    const allActive = state.filter === 'All';
    let chipsHtml = `<button class="filter-chip${allActive ? ' is-active' : ''}" data-filter="All" type="button" aria-pressed="${allActive}">All ${PRODUCTS.length} bites <span>${PRODUCTS.length}</span></button>`;
    cats.forEach(cat => {
      const count = PRODUCTS.filter(p => (p.category || p.filter) === cat).length;
      if (count > 0 || ['Filled Centres', 'Milk & Marble', 'Crunch & Crisps', 'Plain Dark'].includes(cat)) {
        const active = state.filter === cat;
        chipsHtml += ` <button class="filter-chip${active ? ' is-active' : ''}" data-filter="${escapeHTML(cat)}" type="button" aria-pressed="${active}">${escapeHTML(cat)}${count > 0 ? ` <span>${count}</span>` : ''}</button>`;
      }
    });
    filterList.innerHTML = chipsHtml;
  }
  function renderProducts() {
    const products = getVisibleProducts();
    const columns = getProductColumns();
    const rows = [];
    for (let i = 0; i < products.length; i += columns) {
      const row = products.slice(i, i + columns);
      rows.push(`<div class="product-rope-row" style="--row-cols:${row.length}">${row.map((product, j) => productCard(product, i + j)).join('')}</div>`);
    }
    $('#product-grid').innerHTML = rows.join('');
    const showingCount = $('#showing-count');
    if (showingCount) showingCount.textContent = products.length;
    $('#empty-state').hidden = products.length !== 0;
    const activeFilterNote = $('#active-filter-note');
    if (activeFilterNote) {
      activeFilterNote.textContent = state.filter === 'All'
        ? `${PRODUCTS.length} handcrafted favourites, each with its own story.`
        : `Showing ${products.length} ${products.length === 1 ? 'bite' : 'bites'} in ${state.filter}.`;
    }
    renderFilterChips();
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function getCartTotals() {
    return state.cart.reduce((sum: number, item: any) => {
      const p = PRODUCTS.find(product => String(product.id) === String(item.id));
      const unitPrice = (item.price !== undefined && item.price !== null) ? Number(item.price) : (p ? p.price : 0);
      return sum + (unitPrice * item.qty);
    }, 0);
  }
  function updateCardQtyUI(productId) {
    const idStr = String(productId);
    const cards = $$(`.product-card[data-product-id="${idStr}"]`);
    const product = PRODUCTS.find(p => String(p.id) === idStr);
    if (!product) return;
    const content = renderCardCartHtml(product.id, product.name);

    cards.forEach(card => {
      const container = card.querySelector('.card-cart-controls');
      if (container) container.innerHTML = content;
    });

    const qvWrap = $(`[data-qv-cart-controls="${idStr}"]`);
    if (qvWrap) {
      const qty = getCartItemQty(idStr);
      if (qty > 0) {
        qvWrap.innerHTML = `<div class="card-qty-control qv-qty-control">
          <button type="button" class="card-qty-btn card-qty-minus" data-card-qty-change="-1" data-product-id="${product.id}" aria-label="Decrease quantity of ${escapeHTML(product.name)}">−</button>
          <span class="card-qty-count" data-card-qty-val="${product.id}">${qty} in bag</span>
          <button type="button" class="card-qty-btn card-qty-plus" data-card-qty-change="1" data-product-id="${product.id}" aria-label="Increase quantity of ${escapeHTML(product.name)}">+</button>
        </div>`;
      } else {
        qvWrap.innerHTML = `<button type="button" class="card-add-btn qv-add-btn button button-ink" data-add-to-cart="${product.id}" aria-label="Add ${escapeHTML(product.name)} to bag">
          <span class="card-add-plus">+</span> Add to Bag
        </button>`;
      }
    }
  }

  function syncAllCardQtyUI() {
    PRODUCTS.forEach(p => updateCardQtyUI(p.id));
  }

  function updateCartItemQty(cartKeyOrId: any, change: number) {
    const keyStr = String(cartKeyOrId);
    const item = state.cart.find((row: any) => (row.cartKey === keyStr) || String(row.id) === keyStr);
    if (!item) return;
    const product = PRODUCTS.find(p => String(p.id) === String(item.id));
    if (!product) return;

    item.qty += change;
    if (item.qty <= 0) {
      state.cart = state.cart.filter((row: any) => (row.cartKey || String(row.id)) !== keyStr);
    } else if (item.qty > 99) {
      item.qty = 99;
    }
    if (change > 0 && item.qty > 0) {
      showToast(`${item.qty} × ${product.name} (${item.pieces || 6} Pcs) in bag ♥`);
    }
    renderCart();
  }

  function addToCart(id: any) {
    const idStr = String(id);
    const product = PRODUCTS.find(p => String(p.id) === idStr);
    if (!product) return;

    const variants = getProductVariants(product);
    const curVariant = selectedVariants[idStr] || variants.find(v => v.pieces === 6) || variants[0];
    const pieces = curVariant.pieces;
    const price = curVariant.price;
    const cartKey = `${idStr}_${pieces}`;

    let item = state.cart.find((row: any) => row.cartKey === cartKey || (String(row.id) === idStr && Number(row.pieces || 6) === pieces));
    if (!item) {
      item = { id: product.id, cartKey, pieces, price, qty: 1 };
      state.cart.push(item);
      showToast(`${product.name} (${pieces} Pcs) in your bag ♥`);
    } else {
      item.qty += 1;
      item.price = price;
      item.pieces = pieces;
      item.cartKey = cartKey;
      showToast(`${item.qty} × ${product.name} (${pieces} Pcs) in bag ♥`);
    }
    renderCart();
  }

  function renderCart() {
    const items = state.cart.map((item: any) => {
      const product = PRODUCTS.find(p => String(p.id) === String(item.id));
      const unitPrice = (item.price !== undefined && item.price !== null) ? Number(item.price) : (product ? product.price : 0);
      const pieces = item.pieces || 6;
      const cartKey = item.cartKey || `${item.id}_${pieces}`;
      return {
        ...item,
        cartKey,
        unitPrice,
        pieces,
        product,
      };
    }).filter((item: any) => item.product);

    const quantity = items.reduce((sum: number, item: any) => sum + item.qty, 0);
    const subtotal = getCartTotals();
    const cartCount = $('#cart-count');
    if (cartCount) cartCount.textContent = quantity;
    const mobileCartCount = $('#mobile-cart-count');
    if (mobileCartCount) mobileCartCount.textContent = quantity;
    const cartSubtotal = $('#cart-subtotal');
    if (cartSubtotal) cartSubtotal.textContent = money(subtotal);
    const cartItems = $('#cart-items');
    if (cartItems) {
      cartItems.innerHTML = items.map(({ id, cartKey, qty, unitPrice, pieces, product }) => `<article class="cart-item">
        <img src="${product.image}" alt="${product.name}" onerror="this.onerror=null;this.src='${fallbackPhoto}'" />
        <div class="cart-item-info"><span class="cart-item-meta">${product.kind} · Box of ${pieces} pieces</span><h3>${product.name}</h3><span class="cart-item-price">${money(unitPrice * qty)}</span>
          <div class="cart-item-controls"><div class="qty-control"><button type="button" data-qty="${cartKey}" data-change="-1" aria-label="Reduce ${product.name} quantity">−</button><span>${qty}</span><button type="button" data-qty="${cartKey}" data-change="1" aria-label="Increase ${product.name} quantity">+</button></div><button class="remove-item" type="button" data-remove="${cartKey}">Remove</button></div>
        </div>
      </article>`).join('');
    }
    const remaining = Math.max(0, freeDeliveryAt - subtotal);
    const shippingAmount = $('#shipping-amount');
    if (shippingAmount) shippingAmount.textContent = remaining === 0 ? 'UNLOCKED ♥' : `${money(remaining)} to go`;
    const shippingMessage = $('#shipping-message');
    if (shippingMessage) shippingMessage.textContent = remaining === 0 ? 'Lovely. Your delivery is on us.' : `Add ${money(remaining)} more for free delivery.`;
    const shippingProgress = $('#shipping-progress');
    if (shippingProgress) shippingProgress.style.width = `${Math.min(100, subtotal / freeDeliveryAt * 100)}%`;
    const cartDrawer = $('#cart-drawer');
    if (cartDrawer) cartDrawer.classList.toggle('is-empty', items.length === 0);
    const checkoutButton = $('#checkout-button');
    if (checkoutButton) checkoutButton.disabled = items.length === 0;

    // Voucher calculation & multi-voucher UI sync (matching Image 1 & wireframe)
    let appliedVoucher: any = null;
    try {
      const stored = localStorage.getItem('oiai_voucher');
      if (stored) appliedVoucher = JSON.parse(stored);
    } catch {}

    const voucherSection = $('#cart-voucher-section');
    if (voucherSection) voucherSection.style.display = 'block';

    const topVoucherTitle = $('#cart-top-voucher-title');
    const topVoucherSubtitle = $('#cart-top-voucher-subtitle');
    const topVoucherBadge = $('#cart-top-voucher-badge');

    const voucherAppliedTitle = $('#cart-voucher-applied-title');
    const voucherTriggerNote = document.querySelector('.cart-voucher-trigger-note');
    const voucherTriggerBadge = $('#cart-voucher-trigger-badge');
    const voucherCountEl = $('#cart-vouchers-count');
    const voucherListEl = $('#cart-vouchers-list');
    const voucherDiscountRow = $('#cart-voucher-discount-row');
    const voucherDiscountEl = $('#cart-voucher-discount');
    const totalLineEl = $('#cart-total-line');
    const totalEl = $('#cart-total');
    const voucherRemoveBtn = $('#cart-voucher-remove');

    // Default active vouchers
    const baseVouchers = [
      {
        id: 'voucher-1',
        code: 'OOPS-A7K9P2',
        discountType: 'percentage',
        discountValue: 20,
        minOrderAmount: 499,
        maxDiscount: 200,
        description: '20% OFF on handcrafted chocolates',
        isActive: true,
      },
      {
        id: 'voucher-2',
        code: 'OOPS-M4X8Q1',
        discountType: 'fixed',
        discountValue: 100,
        minOrderAmount: 799,
        maxDiscount: null,
        description: 'Flat ₹100 OFF on orders above ₹799',
        isActive: true,
      },
    ];

    // Read claimed voucher codes from localStorage
    let claimedCodes: string[] = [];
    try {
      const storedClaimed = localStorage.getItem('oiai_claimed_vouchers');
      if (storedClaimed) {
        const parsed = JSON.parse(storedClaimed);
        if (Array.isArray(parsed)) claimedCodes = parsed;
      }
    } catch {}

    // Show claimed vouchers if customer has claimed vouchers, otherwise all active base vouchers
    const displayVouchers = baseVouchers.filter((v: any) => {
      if (!v.isActive) return false;
      if (claimedCodes.length > 0) {
        return claimedCodes.includes(v.code);
      }
      return true;
    });

    if (voucherCountEl) {
      voucherCountEl.textContent = String(displayVouchers.length);
    }

    let discountAmount = 0;

    // Check if the currently applied voucher is eligible with current subtotal
    if (appliedVoucher && appliedVoucher.isActive) {
      if (subtotal >= appliedVoucher.minOrderAmount) {
        if (appliedVoucher.discountType === 'percentage') {
          discountAmount = Math.round((subtotal * appliedVoucher.discountValue) / 100);
          if (appliedVoucher.maxDiscount && discountAmount > appliedVoucher.maxDiscount) {
            discountAmount = appliedVoucher.maxDiscount;
          }
        } else {
          discountAmount = Math.min(appliedVoucher.discountValue, subtotal);
        }
      }
    }

    // Update Top Voucher Banner (replacing delivery meter) & Compact Banner in Main Bag View
    if (appliedVoucher && appliedVoucher.isActive && discountAmount > 0) {
      if (topVoucherTitle) topVoucherTitle.textContent = `${appliedVoucher.code} (-₹${discountAmount})`;
      if (topVoucherSubtitle) topVoucherSubtitle.textContent = `Voucher applied! Tap to change or remove.`;
      if (topVoucherBadge) topVoucherBadge.innerHTML = `Change <b>→</b>`;

      if (voucherAppliedTitle) voucherAppliedTitle.textContent = `${appliedVoucher.code} (-₹${discountAmount})`;
      if (voucherTriggerNote) voucherTriggerNote.textContent = `Voucher applied! Tap to change or remove.`;
      if (voucherTriggerBadge) voucherTriggerBadge.innerHTML = `Change <b>→</b>`;
      if (voucherRemoveBtn) voucherRemoveBtn.style.display = 'inline-block';
    } else if (appliedVoucher && appliedVoucher.isActive && subtotal < appliedVoucher.minOrderAmount) {
      const needed = appliedVoucher.minOrderAmount - subtotal;
      if (topVoucherTitle) topVoucherTitle.textContent = `${appliedVoucher.code} (Need ₹${needed} more)`;
      if (topVoucherSubtitle) topVoucherSubtitle.textContent = `Add ₹${needed} more to your bag to apply this voucher!`;
      if (topVoucherBadge) topVoucherBadge.innerHTML = `Vouchers <b>→</b>`;

      if (voucherAppliedTitle) voucherAppliedTitle.textContent = `${appliedVoucher.code} (Need ₹${needed} more)`;
      if (voucherTriggerNote) voucherTriggerNote.textContent = `Add ₹${needed} more to your bag to apply this voucher!`;
      if (voucherTriggerBadge) voucherTriggerBadge.innerHTML = `Vouchers <b>→</b>`;
      if (voucherRemoveBtn) voucherRemoveBtn.style.display = 'inline-block';
    } else {
      const countNote = claimedCodes.length > 0 ? `${claimedCodes.length} claimed voucher${claimedCodes.length > 1 ? 's' : ''} available ♥` : `Select from your claimed vouchers for discounts ♥`;
      if (topVoucherTitle) topVoucherTitle.textContent = `Apply Voucher`;
      if (topVoucherSubtitle) topVoucherSubtitle.textContent = countNote;
      if (topVoucherBadge) topVoucherBadge.innerHTML = `Select Voucher <b>→</b>`;

      if (voucherAppliedTitle) voucherAppliedTitle.textContent = `Apply Voucher`;
      if (voucherTriggerNote) voucherTriggerNote.textContent = countNote;
      if (voucherTriggerBadge) voucherTriggerBadge.innerHTML = `Vouchers <b>→</b>`;
      if (voucherRemoveBtn) voucherRemoveBtn.style.display = 'none';
    }

    if (voucherListEl) {
      voucherListEl.innerHTML = '';

      displayVouchers.forEach((v: any) => {
        const isEligible = subtotal >= v.minOrderAmount;
        const isSelected = appliedVoucher && appliedVoucher.code === v.code && isEligible;
        const isPercentage = v.discountType === 'percentage';
        const needed = Math.max(0, v.minOrderAmount - subtotal);

        const card = document.createElement('div');
        card.className = `cart-voucher-card ${isSelected ? 'is-selected' : ''} ${!isEligible ? 'is-disabled' : ''}`;
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', isEligible ? '0' : '-1');
        card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        card.setAttribute('aria-disabled', isEligible ? 'false' : 'true');

        card.innerHTML = `
          <div class="cart-voucher-card-top">
            <span class="cart-voucher-code">${v.code}</span>
            <span class="cart-voucher-badge ${isEligible ? 'badge-avail' : 'badge-lock'}">
              ${isEligible ? 'Available' : 'Unavailable'}
            </span>
          </div>

          <div class="cart-voucher-discount ${isPercentage ? 'is-percent' : 'is-fixed'}">
            ${isPercentage ? `${v.discountValue}% OFF` : `₹${v.discountValue} OFF`}
          </div>

          <div class="cart-voucher-terms">
            Minimum order ₹${v.minOrderAmount}${v.maxDiscount ? ` · Maximum discount ₹${v.maxDiscount}` : ''}
          </div>

          ${!isEligible ? `
            <div class="cart-voucher-lock-hint">
              🔒 Add ₹${needed} more to unlock
            </div>
          ` : ''}

          <div class="cart-voucher-card-action">
            <button
              type="button"
              class="cart-voucher-btn ${isSelected ? 'btn-selected' : isEligible ? 'btn-select' : 'btn-disabled'}"
              ${!isEligible ? 'disabled' : ''}
            >
              ${isSelected ? 'Selected' : isEligible ? 'Select' : 'Locked'}
            </button>
          </div>
        `;

        // Click handler to select or toggle voucher and take back to main bag
        if (isEligible) {
          card.addEventListener('click', () => {
            if (isSelected) {
              localStorage.removeItem('oiai_voucher');
            } else {
              localStorage.setItem('oiai_voucher', JSON.stringify(v));
            }
            renderCart();
            showCartMainView();
          });
        }

        voucherListEl.appendChild(card);
      });
    }

    // Update discount row and total line in Main Bag
    if (discountAmount > 0 && appliedVoucher) {
      if (voucherDiscountRow) voucherDiscountRow.style.display = 'flex';
      if (voucherDiscountEl) voucherDiscountEl.textContent = `-₹${discountAmount}`;
      if (totalLineEl) totalLineEl.style.display = 'flex';
      if (totalEl) totalEl.textContent = money(Math.max(0, subtotal - discountAmount));
    } else {
      if (voucherDiscountRow) voucherDiscountRow.style.display = 'none';
      if (totalLineEl) totalLineEl.style.display = 'none';
    }

    if (voucherRemoveBtn && !voucherRemoveBtn.dataset.bound) {
      voucherRemoveBtn.dataset.bound = 'true';
      voucherRemoveBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        localStorage.removeItem('oiai_voucher');
        renderCart();
        showCartMainView();
      });
    }

    saveCart();
    syncAllCardQtyUI();
  }
  function showToast(message, canView = true) {
    $('#toast-message').textContent = message;
    $('#toast-view').style.display = canView ? '' : 'none';
    $('#toast').classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => $('#toast').classList.remove('show'), 3000);
  }
  function showAnnouncement(message) {
    $('#announcement-toast').textContent = message;
    $('#announcement-toast').classList.add('show');
    clearTimeout(showAnnouncement.timer);
    showAnnouncement.timer = setTimeout(() => $('#announcement-toast').classList.remove('show'), 2800);
  }
  function showCartMainView() {
    const mainView = $('#cart-view-main');
    const vouchersView = $('#cart-view-vouchers');
    if (mainView) mainView.style.display = 'block';
    if (vouchersView) vouchersView.style.display = 'none';
  }

  function showCartVouchersView() {
    const mainView = $('#cart-view-main');
    const vouchersView = $('#cart-view-vouchers');
    if (mainView) mainView.style.display = 'none';
    if (vouchersView) vouchersView.style.display = 'block';
  }

  function openCart() {
    closeMobileNav();
    showCartMainView();
    $('#cart-drawer').classList.add('open');
    $('#drawer-backdrop').classList.add('open');
    $('#cart-drawer').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    $('#cart-close').focus();
  }
  function closeCart() {
    $('#cart-drawer').classList.remove('open');
    $('#drawer-backdrop').classList.remove('open');
    $('#cart-drawer').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    showCartMainView();
  }
  // Product Detail + UPI Checkout Modal
  let qvActiveProduct = null;
  let qvQty = 1;

  function openQuickView(id: any) {
    const p = PRODUCTS.find(product => String(product.id) === String(id) || product.id === Number(id));
    if (!p) return;
    state.activeProduct = p.id;
    qvActiveProduct = p;
    qvQty = 1;
    renderProductDetail(p);
    const modal = $('#quick-view-modal');
    const backdrop = $('#modal-backdrop');
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    if (backdrop) {
      backdrop.classList.add('open');
    }
    document.body.classList.add('no-scroll');
    const closeBtn = $('#modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function renderProductDetail(p: any) {
    const whatsappNum = "916303648554";
    const waText = encodeURIComponent("Hi Laxmi! I'd love to order a box of " + p.name + " (" + money(p.price) + ") from OiAI Chocolates. How can we coordinate delivery in Hyderabad?");
    const waUrl = "https://wa.me/" + whatsappNum + "?text=" + waText;

    $('#quick-view-content').innerHTML = `
      <div class="qv-detail-split-container">
        <!-- LEFT COLUMN: Chocolate Details & WhatsApp Order -->
        <div class="qv-product-pane">
          <div class="qv-photo-card">
            <img class="qv-main-image" src="${p.image}" alt="${escapeHTML(p.name)}" onerror="this.onerror=null;this.src='${fallbackPhoto}'" />
            <span class="qv-artisan-stamp">OiAI · Handmade in Hyderabad</span>
          </div>
          <div class="qv-product-meta-wrap">
            <div class="qv-eyebrow-tag">${escapeHTML(p.badge || 'HANDMADE BATCH')}</div>
            <h2 class="qv-detail-title">${escapeHTML(p.name)}</h2>
            <div class="qv-price-weight-row">
              <span class="qv-price-tag">${money(p.price)}</span>
              <span class="qv-weight-badge">${escapeHTML(p.weight || 'Box of 6 pieces')}</span>
            </div>
            ${p.tagline ? `<p class="qv-quote">&ldquo;${escapeHTML(p.tagline)}&rdquo;</p>` : ''}
            <p class="qv-desc-text">${escapeHTML(p.desc || p.description || '')}</p>
            
            <div class="qv-specs-box">
              ${p.ingredients ? `<div class="qv-spec-row"><strong>What's inside:</strong> <span>${escapeHTML(p.ingredients)}</span></div>` : ''}
              ${p.personality ? `<div class="qv-spec-row"><strong>Personality:</strong> <span>${escapeHTML(p.personality)}</span></div>` : ''}
              ${p.notes ? `<div class="qv-spec-row"><strong>Tasting notes:</strong> <span>${escapeHTML(p.notes)}</span></div>` : ''}
            </div>

            <div class="qv-action-buttons">
              <div class="qv-cart-control-wrap" data-qv-cart-controls="${p.id}">
                ${getCartItemQty(p.id) > 0 ? `
                  <div class="card-qty-control qv-qty-control">
                    <button type="button" class="card-qty-btn card-qty-minus" data-card-qty-change="-1" data-product-id="${p.id}" aria-label="Decrease quantity of ${escapeHTML(p.name)}">−</button>
                    <span class="card-qty-count" data-card-qty-val="${p.id}">${getCartItemQty(p.id)} in bag</span>
                    <button type="button" class="card-qty-btn card-qty-plus" data-card-qty-change="1" data-product-id="${p.id}" aria-label="Increase quantity of ${escapeHTML(p.name)}">+</button>
                  </div>
                ` : `
                  <button type="button" class="card-add-btn qv-add-btn button button-ink" data-add-to-cart="${p.id}" aria-label="Add ${escapeHTML(p.name)} to bag">
                    <span class="card-add-plus">+</span> Add to Bag
                  </button>
                `}
              </div>
              <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="qv-whatsapp-order-btn button button-ink">
                <svg class="qv-wa-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2M12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 15 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67M9.06 7.64C8.87 7.64 8.56 7.71 8.3 8C8.04 8.29 7.3 9.02 7.3 10.49C7.3 11.96 8.37 13.37 8.52 13.57C8.67 13.77 10.63 16.79 13.63 18.08C14.34 18.39 14.9 18.57 15.33 18.71C16.05 18.94 16.7 18.91 17.22 18.83C17.8 18.74 19.01 18.1 19.26 17.38C19.52 16.67 19.52 16.05 19.44 15.93C19.36 15.81 19.17 15.74 18.88 15.6C18.6 15.45 17.22 14.77 16.96 14.68C16.7 14.58 16.51 14.53 16.32 14.82C16.13 15.11 15.58 15.74 15.42 15.93C15.25 16.13 15.08 16.15 14.8 16C14.51 15.86 13.59 15.56 12.5 14.59C11.66 13.84 11.09 12.91 10.93 12.63C10.76 12.34 10.91 12.19 11.06 12.04C11.19 11.91 11.35 11.7 11.5 11.52C11.64 11.35 11.69 11.23 11.79 11.03C11.89 10.84 11.84 10.67 11.76 10.53C11.69 10.38 11.11 8.95 10.87 8.36C10.63 7.79 10.39 7.87 10.21 7.86C10.04 7.85 9.85 7.85 9.66 7.85C9.46 7.85 9.16 7.92 8.9 8.19"/>
                </svg>
                <span>Order on WhatsApp</span><b>↗</b>
              </a>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function closeQuickView() {
    const modal = $('#quick-view-modal');
    const backdrop = $('#modal-backdrop');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    if (backdrop) {
      backdrop.classList.remove('open');
    }
    document.body.classList.remove('no-scroll');
    state.activeProduct = null;
    qvActiveProduct = null;
    qvQty = 1;
  }

  // Preserve quick-view & payment buying logic accessible on window
  try {
    (window as any).openQuickView = openQuickView;
    (window as any).closeQuickView = closeQuickView;
    // Expose openFeedback so React ProductCard components can call it
    (window as any).openFeedback = openFeedback;
  } catch (_) {}

  function generateReceiptImage(details: {
    orderId: string; productName: string; quantity: number; totalPrice: number;
    custName: string; custPhone: string; custEmail: string; custAddress: string; utr: string;
  }) {
    const canvas = document.createElement('canvas');
    const W = 600, H = 820;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background — warm cream
    ctx.fillStyle = '#fdf6ee';
    ctx.fillRect(0, 0, W, H);

    // Outer border
    ctx.strokeStyle = '#8c4c2b';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, W - 28, H - 28);

    // Inner border
    ctx.strokeStyle = '#d4a96a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(22, 22, W - 44, H - 44);

    // Header block
    ctx.fillStyle = '#3b1a0a';
    ctx.fillRect(0, 40, W, 90);

    // Brand name
    ctx.fillStyle = '#f5e6d0';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('OIAT | THE GOOD STUFF', W / 2, 82);

    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#d4a96a';
    ctx.fillText('Oops! I Ate It — Homemade Chocolates', W / 2, 108);

    // ORDER RECEIPT title
    ctx.fillStyle = '#8c4c2b';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText('✦ ORDER RECEIPT ✦', W / 2, 158);

    // Decorative line
    ctx.strokeStyle = '#d4a96a';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(50, 168); ctx.lineTo(W - 50, 168); ctx.stroke();

    // Details
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    ctx.textAlign = 'left';
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#5a3118';

    const rows: Array<[string, string]> = [
      ['Order ID', details.orderId || 'Pending'],
      ['Date & Time', dateStr + '  ' + timeStr],
      ['', ''],
      ['Item', details.productName],
      ['Quantity', String(details.quantity)],
      ['Total Amount', '\u20B9' + details.totalPrice.toFixed(2)],
      ['', ''],
      ['Customer Name', details.custName],
      ['Phone', details.custPhone],
      ['Email', details.custEmail || '—'],
      ['Delivery Address', details.custAddress],
      ['', ''],
      ['Transaction / UTR ID', details.utr || 'Not provided'],
      ['Payment Method', 'UPI — 6303648554@upi'],
      ['Payment Status', 'Verification Pending'],
    ];

    let y = 195;
    for (const [label, value] of rows) {
      if (!label && !value) { y += 8; continue; }
      ctx.fillStyle = '#a0693a';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.fillText(label + (label ? ':' : ''), 55, y);
      ctx.fillStyle = '#3b1a0a';
      ctx.font = '12px Georgia, serif';
      // Wrap long values
      const maxW = 320;
      const words = value.split(' ');
      let line = ''; const lx = 270; let ly = y;
      for (const word of words) {
        const test = line + (line ? ' ' : '') + word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, lx, ly); ly += 16; line = word;
        } else { line = test; }
      }
      if (line) ctx.fillText(line, lx, ly);
      y = Math.max(y, ly) + 20;
    }

    // Divider
    ctx.strokeStyle = '#d4a96a';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(50, y + 4); ctx.lineTo(W - 50, y + 4); ctx.stroke();
    y += 22;

    // Thank you note
    ctx.textAlign = 'center';
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = '#8c4c2b';
    ctx.fillText('A copy of all the details and payment verification', W / 2, y);
    ctx.fillText('will be sent to your email. Thank you! 🍫', W / 2, y + 18);

    // Footer
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#a0693a';
    ctx.fillText('OIAT — Made with love, delivered with care.', W / 2, H - 38);

    // Download
    const link = document.createElement('a');
    link.download = 'OIAT-Receipt-' + (details.orderId || 'order') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
  function setFilter(filter) {
    state.filter = filter;
    renderProducts();
  }
  function toggleLove(id) {
    if (state.loved.has(id)) state.loved.delete(id); else state.loved.add(id);
    renderProducts();
    const product = PRODUCTS.find(p => p.id === id);
    showToast(state.loved.has(id) ? `${product.name} saved for later ♥` : `${product.name} removed from favourites`, false);
  }
  function closeMobileNav() {
    $('#sidebar').classList.remove('mobile-open');
    $('#mobile-backdrop').classList.remove('open');
    document.body.classList.remove('no-scroll');
  }

  // Story-led feedback: the form writes to Supabase; catalogue products remain local.
  let activeFeedbackProduct = { id: '', name: '' };
  let currentFeedbackMode: 'taste_note' | 'memory' = 'taste_note';

  function openFeedback(context = 'Your OiAI story', productName = '', productId = '') {
    closeQuickView();
    // Reset the form to blank state every time it opens
    const form = $('#feedback-form');
    if (form) {
      form.reset();
      form.hidden = false;
    }
    $('#feedback-thanks').hidden = true;
    $('#feedback-error').hidden = true;
    activeFeedbackProduct = { id: String(productId || ''), name: String(productName || '') };

    // Context-aware mode: Chocolate Review (taste note) vs Moment/Memory Sharing
    const isMemoryMode = !productName && (
      context === 'Your OiAI story' ||
      context.toLowerCase().includes('memory') ||
      context.toLowerCase().includes('story') ||
      context.toLowerCase().includes('family') ||
      context.toLowerCase().includes('special') ||
      context.toLowerCase().includes('table') ||
      context.toLowerCase().includes('crew') ||
      context.toLowerCase().includes('moment')
    );
    currentFeedbackMode = isMemoryMode ? 'memory' : 'taste_note';

    // 1. Eyebrow
    const eyebrowEl = $('#feedback-eyebrow');
    if (eyebrowEl) {
      eyebrowEl.textContent = isMemoryMode ? 'A SWEET MOMENT · SHARED WITH LOVE' : 'A LITTLE NOTE MEANS A LOT';
    }

    // 2. Title
    const titleEl = $('#feedback-title');
    if (titleEl) {
      if (isMemoryMode) {
        titleEl.innerHTML = 'Tell us your <em>chocolate story.</em>';
      } else {
        titleEl.innerHTML = productName
          ? `Taste note for <em>${escapeHTML(productName)}</em>`
          : 'Help us make <em>more memories.</em>';
      }
    }

    // 3. Intro
    const introEl = $('#feedback-intro');
    if (introEl) {
      if (isMemoryMode) {
        introEl.innerHTML = 'Some memories happen around a Sunday table, some in a late-night text, and some with the last chocolate split in half. Tell us about a moment made sweeter with chocolate.';
      } else if (productName) {
        introEl.innerHTML = `Tell us what you noticed in your sample of <strong>${escapeHTML(productName)}</strong> — the first taste, the texture, and the feeling it left behind.`;
      } else {
        introEl.innerHTML = 'Tell us what you noticed in your sample — the first taste, the texture, and the feeling it left behind. Your honest little note helps our tiny kitchen make every bite better.';
      }
    }

    // 4. Dropdown Label & Context Options
    const ctxTitle = $('#feedback-context-title');
    const ctxEl = $('#feedback-context') as HTMLSelectElement | null;
    if (ctxTitle) {
      ctxTitle.textContent = isMemoryMode ? 'WHAT WAS THIS MOMENT ABOUT?' : 'WHICH SAMPLE DID YOU TRY?';
    }

    if (ctxEl) {
      if (isMemoryMode) {
        const memoryOptions = [
          'Family table & Sunday memories',
          'A gift for someone special',
          'Late-night laughs with friends',
          'A small win for myself',
          'Our OiAI chocolate story',
          'Just because / Sweet craving',
        ];
        ctxEl.innerHTML = '';
        memoryOptions.forEach(opt => {
          const optEl = document.createElement('option');
          optEl.value = opt;
          optEl.textContent = opt;
          ctxEl.appendChild(optEl);
        });
        const target = (context || '').toLowerCase().trim();
        for (let i = 0; i < ctxEl.options.length; i++) {
          if (ctxEl.options[i].value.toLowerCase().includes(target) || (target && target.includes(ctxEl.options[i].value.toLowerCase()))) {
            ctxEl.selectedIndex = i;
            break;
          }
        }
      } else {
        // Fetch or ensure chocolate options
        fetch('/api/site-settings')
          .then(r => r.json())
          .then(data => {
            if (data && Array.isArray(data.sampleOptions) && data.sampleOptions.length > 0) {
              ctxEl.innerHTML = '';
              data.sampleOptions.forEach((opt: string) => {
                const optEl = document.createElement('option');
                optEl.value = opt;
                optEl.textContent = opt;
                ctxEl.appendChild(optEl);
              });
              const target = (productName || context || '').toLowerCase().trim();
              for (let i = 0; i < ctxEl.options.length; i++) {
                const val = ctxEl.options[i].value.toLowerCase().trim();
                const text = ctxEl.options[i].text.toLowerCase().trim();
                if (val === target || text.includes(target) || (target && target.includes(val))) {
                  ctxEl.selectedIndex = i;
                  return;
                }
              }
              if (productName) {
                const newOpt = document.createElement('option');
                newOpt.value = productName;
                newOpt.textContent = productName;
                ctxEl.appendChild(newOpt);
                ctxEl.selectedIndex = ctxEl.options.length - 1;
              }
            }
          })
          .catch(() => {});

        const target = (productName || context || '').toLowerCase().trim();
        let matched = false;
        for (let i = 0; i < ctxEl.options.length; i++) {
          const val = ctxEl.options[i].value.toLowerCase().trim();
          const text = ctxEl.options[i].text.toLowerCase().trim();
          if (val === target || text.includes(target) || (target && target.includes(val))) {
            ctxEl.selectedIndex = i;
            matched = true;
            break;
          }
        }
        if (!matched && productName) {
          const newOpt = document.createElement('option');
          newOpt.value = productName;
          newOpt.textContent = productName;
          ctxEl.appendChild(newOpt);
          ctxEl.selectedIndex = ctxEl.options.length - 1;
        }
      }
    }

    // 5. Rating Legend & Labels
    const ratingLegend = $('#feedback-rating-legend');
    if (ratingLegend) {
      ratingLegend.innerHTML = isMemoryMode
        ? 'HOW SPECIAL WAS THAT MOMENT? <span>Pick one</span>'
        : 'HOW WAS THAT FIRST BITE? <span>Pick one</span>';
    }
    const r1 = $('#rating-label-1');
    const r2 = $('#rating-label-2');
    const r3 = $('#rating-label-3');
    const r4 = $('#rating-label-4');
    const r5 = $('#rating-label-5');
    if (r1) r1.textContent = isMemoryMode ? 'A little moment' : 'Not me';
    if (r2) r2.textContent = isMemoryMode ? 'Sweet' : 'Improve';
    if (r3) r3.textContent = isMemoryMode ? 'Memorable' : 'Good';
    if (r4) r4.textContent = isMemoryMode ? 'So special' : 'Loved it';
    if (r5) r5.textContent = isMemoryMode ? 'Unforgettable!' : 'Again!';

    // 6. Feelings Legend & Mood Chips
    const feelingsLegend = $('#feedback-feelings-legend');
    if (feelingsLegend) {
      feelingsLegend.innerHTML = isMemoryMode
        ? 'WHAT DID IT LEAVE YOU FEELING? <span>Choose any</span>'
        : 'WHAT DID IT MAKE YOU FEEL? <span>Choose any</span>';
    }
    const f6Label = $('#feeling-label-6');
    const f6Input = $('#feeling-input-6') as HTMLInputElement | null;
    if (f6Label) f6Label.textContent = isMemoryMode ? '♥ Warm-hearted' : '↗ One more bite';
    if (f6Input) f6Input.value = isMemoryMode ? 'Warm-hearted' : 'Wanting another bite';

    // Update Art Panel Copy
    const artScript = $('#feedback-art-script');
    const artCaption = $('#feedback-art-caption');
    if (artScript) artScript.innerHTML = isMemoryMode ? 'your story,<br />our heart' : 'your sample,<br />your say';
    if (artCaption) artCaption.textContent = isMemoryMode ? 'SHARED MOMENTS · SWEET MEMORIES' : 'TINY KITCHEN · BIG FEELINGS';

    // 7. Story Title & Placeholder
    const storyTitle = $('#feedback-story-title');
    if (storyTitle) {
      storyTitle.textContent = isMemoryMode ? 'YOUR STORY OR MEMORY' : 'YOUR LITTLE TASTE NOTE';
    }
    const msgEl = $('#feedback-message') as HTMLTextAreaElement | null;
    if (msgEl) {
      if (isMemoryMode) {
        msgEl.placeholder = 'Tell us who you shared it with, the occasion, or what made that moment unforgettable…';
      } else if (productName) {
        msgEl.placeholder = `Tell us what you think of ${productName} — the taste, the texture, or what you felt…`;
      } else {
        msgEl.placeholder = 'Describe the taste, the texture, the moment — or what you’d make even better…';
      }
    }

    // 8. Submit Button Text
    const submitText = $('#feedback-submit-text');
    if (submitText) {
      submitText.textContent = isMemoryMode ? 'Share my story' : 'Send my little note';
    }

    $('#feedback-backdrop').classList.add('open');
    $('#feedback-modal').classList.add('open');
    $('#feedback-modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    const nameInput = $('#feedback-name') as HTMLInputElement | null;
    if (nameInput) setTimeout(() => nameInput.focus(), 150);
  }
  function closeFeedback() {
    $('#feedback-backdrop').classList.remove('open');
    $('#feedback-modal').classList.remove('open');
    $('#feedback-modal').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
    // Reset form so next open is fresh
    const form = $('#feedback-form');
    if (form) {
      form.reset();
      form.hidden = false;
    }
    $('#feedback-thanks').hidden = true;
    $('#feedback-error').hidden = true;
  }
  // Memory cards for "For the people who feel like home" open the sweet story/memory feedback modal with the matching context
  $$('[data-feedback-open]').forEach(button => button.addEventListener('click', () => openFeedback(button.dataset.feedbackOpen || 'Your OiAI story', button.dataset.productName || '', button.dataset.productId || '')));
  $$('[data-memory-open]').forEach(card => card.addEventListener('click', () => openFeedback(card.dataset.memoryOpen || 'Our OiAI chocolate story', '', '')));
  $('#feedback-close').addEventListener('click', closeFeedback);
  $('#feedback-backdrop').addEventListener('click', closeFeedback);
  const fbResetBtn = $('#feedback-reset-btn'); if (fbResetBtn) fbResetBtn.addEventListener('click', () => { const form = $('#feedback-form'); if (form) { form.reset(); form.hidden = false; } if ($('#feedback-thanks')) $('#feedback-thanks').hidden = true; if ($('#feedback-error')) $('#feedback-error').hidden = true; });

  // Wire up the success overlay close button
  const successCloseBtn = $('#success-close-btn');
  function closeSuccessOverlay() {
    const overlay = $('#feedback-success-overlay') as HTMLElement | null;
    if (overlay) { overlay.style.display = 'none'; overlay.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('no-scroll');
  }
  if (successCloseBtn) successCloseBtn.addEventListener('click', closeSuccessOverlay);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeSuccessOverlay(); } });
  $('#feedback-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const submit = form.querySelector('button[type="submit"]');
    const name = $('#feedback-name').value.trim();
    const rating = Number(form.querySelector('input[name="sample_rating"]:checked')?.value || 0);
    const feelings = [...form.querySelectorAll('input[name="feeling"]:checked')].map(input => input.value);
    const payload = {
      name,
      email: $('#feedback-email').value.trim(),
      context: $('#feedback-context').value,
      rating,
      feelings,
      message: $('#feedback-message').value.trim(),
      productId: activeFeedbackProduct.id,
      productName: activeFeedbackProduct.name,
      pageUrl: window.location.pathname
    };

    const originalLabel = submit.innerHTML;
    submit.disabled = true;
    submit.innerHTML = '<span>Sending your note…</span>';
    $('#feedback-error').hidden = true;

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Your feedback could not be saved. Please try again.');

      const feelingLine = feelings.length ? ` It left you feeling ${feelings.join(', ').toLowerCase()}.` : '';
      // Close the feedback modal and show the separate success overlay
      closeFeedback();
      const overlay = $('#feedback-success-overlay') as HTMLElement | null;
      const heading = $('#success-heading');
      const msg = $('#success-message');
      if (currentFeedbackMode === 'memory') {
        if (heading) heading.textContent = 'That story made our day.';
        if (msg) msg.textContent = `Thank you, ${name}. Your story has been saved to our little memory album.${feelingLine} Stories like yours are why our tiny kitchen loves what we do.`;
      } else {
        if (heading) heading.textContent = 'That was sweeter than chocolate.';
        if (msg) msg.textContent = `Thank you, ${name}. Your ${rating}/5 sample rating is part of our little story.${feelingLine} Your note means a lot to our tiny kitchen.`;
      }
      if (overlay) {
        overlay.style.display = 'flex';
        overlay.setAttribute('aria-hidden', 'false');
        document.body.classList.add('no-scroll');
        const closeBtn = $('#success-close-btn');
        if (closeBtn) closeBtn.focus();
      }
    } catch (error) {
      $('#feedback-error').textContent = error.message || 'Your feedback could not be saved. Please try again.';
      $('#feedback-error').hidden = false;
    } finally {
      submit.disabled = false;
      submit.innerHTML = originalLabel;
    }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeFeedback(); });

  // Product shelf interactions.
  $('#filter-list').addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (button) setFilter(button.dataset.filter);
  });
  $('#category-grid').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    setFilter(button.dataset.category);
    $('#shop').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('#product-grid').addEventListener('click', event => {
    const variantBtn = event.target.closest('[data-variant-tier]');
    if (variantBtn) {
      event.stopPropagation();
      const prodId = variantBtn.dataset.productId || '';
      const pieces = Number(variantBtn.dataset.variantPieces);
      const price = Number(variantBtn.dataset.variantPrice);
      selectProductVariant(prodId, pieces, price);
      return;
    }
    const addBtn = event.target.closest('[data-add-to-cart]');
    if (addBtn) {
      event.stopPropagation();
      const prodId = addBtn.dataset.addToCart || '';
      addToCart(prodId);
      return;
    }
    const qtyBtn = event.target.closest('[data-card-qty-change]');
    if (qtyBtn) {
      event.stopPropagation();
      const prodId = qtyBtn.dataset.productId || '';
      const pieces = Number(qtyBtn.dataset.cardPieces) || (selectedVariants[prodId]?.pieces) || 6;
      const change = Number(qtyBtn.dataset.cardQtyChange);
      const cartKey = `${prodId}_${pieces}`;
      updateCartItemQty(cartKey, change);
      return;
    }
    if (event.target.closest('.card-wa-btn') || event.target.closest('.card-cart-controls') || event.target.closest('.product-variant-selector')) return;
    const card = event.target.closest('.product-card[data-product-id]');
    if (card) {
      const prodId = card.dataset.productId || '';
      openQuickView(prodId);
    }
  });
  $('#quick-view-content').addEventListener('click', event => {
    const addBtn = event.target.closest('[data-add-to-cart]');
    if (addBtn) {
      event.stopPropagation();
      const prodId = addBtn.dataset.addToCart || '';
      addToCart(prodId);
      return;
    }
    const qtyBtn = event.target.closest('[data-card-qty-change]');
    if (qtyBtn) {
      event.stopPropagation();
      const prodId = qtyBtn.dataset.productId || '';
      const pieces = Number(qtyBtn.dataset.cardPieces) || (selectedVariants[prodId]?.pieces) || 6;
      const change = Number(qtyBtn.dataset.cardQtyChange);
      const cartKey = `${prodId}_${pieces}`;
      updateCartItemQty(cartKey, change);
      return;
    }
    const feedback = event.target.closest('[data-feedback-open]');
    if (feedback) { const context = feedback.dataset.feedbackOpen || 'Chocolate I tried'; closeQuickView(); openFeedback(context, feedback.dataset.productName || '', feedback.dataset.productId || ''); }
  });
  $('#cart-items').addEventListener('click', event => {
    const qty = event.target.closest('[data-qty]');
    const remove = event.target.closest('[data-remove]');
    if (qty) {
      const id = qty.dataset.qty || '';
      const change = Number(qty.dataset.change);
      updateCartItemQty(id, change);
    }
    if (remove) {
      const key = String(remove.dataset.remove || '');
      state.cart = state.cart.filter((row: any) => (row.cartKey || String(row.id)) !== key && String(row.id) !== key);
      renderCart();
    }
  });
  $('#cart-open').addEventListener('click', openCart);
  $('#mobile-cart-open').addEventListener('click', openCart);
  $('#cart-close').addEventListener('click', closeCart);
  $('#drawer-backdrop').addEventListener('click', closeCart);
  $('#keep-shopping').addEventListener('click', () => { closeCart(); $('#shop').scrollIntoView({ behavior: 'smooth' }); });
  $('#continue-shopping').addEventListener('click', () => { closeCart(); $('#shop').scrollIntoView({ behavior: 'smooth' }); });
  $('#toast-view').addEventListener('click', () => { $('#toast').classList.remove('show'); openCart(); });

  const topVoucherOpenBtn = $('#cart-top-voucher-open-btn');
  if (topVoucherOpenBtn) topVoucherOpenBtn.addEventListener('click', showCartVouchersView);

  const voucherOpenBtn = $('#cart-voucher-open-btn');
  if (voucherOpenBtn) voucherOpenBtn.addEventListener('click', showCartVouchersView);

  const vouchersBackBtn = $('#cart-vouchers-back-btn');
  if (vouchersBackBtn) vouchersBackBtn.addEventListener('click', showCartMainView);

  const vouchersDoneBtn = $('#cart-vouchers-done-btn');
  if (vouchersDoneBtn) vouchersDoneBtn.addEventListener('click', showCartMainView);
  window.addEventListener('oiai_voucher_updated', () => {
    renderCart();
  });
  if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('openCart') === 'true') {
    setTimeout(openCart, 300);
  }
  $('#modal-close').addEventListener('click', closeQuickView);
  $('#modal-backdrop').addEventListener('click', closeQuickView);

  $('#reset-filters').addEventListener('click', () => { state.filter = 'All'; renderProducts(); });
  $('#back-to-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  $$('[data-category-jump]').forEach(button => button.addEventListener('click', () => {
    const requested = button.dataset.categoryJump;
    // Gifts is an editorial destination, not a product filter; show every giftable item.
    setFilter(requested === 'Gifts' ? 'All' : requested);
    if (requested === 'Gifts') $('#active-filter-note').textContent = 'Every bite is a little gift. Pick the one that feels like them.';
    $('#shop').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }));
  $('#checkout-button').addEventListener('click', () => {
    if (!state.cart.length) return;
    const items = state.cart.map((item: any) => {
      const product = PRODUCTS.find(p => String(p.id) === String(item.id));
      const unitPrice = (item.price !== undefined && item.price !== null) ? Number(item.price) : (product ? product.price : 0);
      const pieces = item.pieces || 6;
      return { ...item, unitPrice, pieces, product };
    }).filter((item: any) => item.product);
    if (!items.length) return;
    const subtotal = getCartTotals();
    const remaining = Math.max(0, freeDeliveryAt - subtotal);
    const deliveryText = remaining === 0 ? 'Free Delivery' : 'Standard Delivery';

    let appliedVoucher = null;
    try {
      const stored = localStorage.getItem('oiai_voucher');
      if (stored) appliedVoucher = JSON.parse(stored);
    } catch {}

    let discount = 0;
    let voucherText = '';
    if (appliedVoucher && appliedVoucher.isActive && subtotal >= appliedVoucher.minOrderAmount) {
      if (appliedVoucher.discountType === 'percentage') {
        discount = Math.round((subtotal * appliedVoucher.discountValue) / 100);
        if (appliedVoucher.maxDiscount && discount > appliedVoucher.maxDiscount) {
          discount = appliedVoucher.maxDiscount;
        }
      } else {
        discount = Math.min(appliedVoucher.discountValue, subtotal);
      }
      voucherText = `\nVoucher Applied: ${appliedVoucher.code} (-₹${discount})`;
    }

    let customerInfo = '';
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
          const val = JSON.parse(localStorage.getItem(k) || '{}');
          if (val?.user) {
            const email = val.user.email || '';
            const name = val.user.user_metadata?.full_name || val.user.email?.split('@')[0] || '';
            if (email) {
              customerInfo = `\nCustomer: ${name} (${email})`;
            }
          }
          break;
        }
      }
    } catch {}

    const total = Math.max(0, subtotal - discount);
    const orderLines = items.map(it => `• ${it.qty}x ${it.product.name} (Box of ${it.pieces} pieces) - ${money(it.unitPrice * it.qty)}`).join('\n');
    const message = `Hi Laxmi! I'd love to place an order from OiAI Chocolates:${customerInfo}\n\n${orderLines}\n\nSubtotal: ${money(subtotal)}${voucherText}\nDelivery: ${deliveryText}\nTotal: ${money(total)}\n\nPlease let me know how to coordinate payment and delivery in Hyderabad!`;

    const waUrl = `https://wa.me/916303648554?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    showAnnouncement('Opening WhatsApp to finalize your chocolate order ♥');
  });
  $('#newsletter-form').addEventListener('submit', async event => {
    event.preventDefault();
    const input = $('#newsletter-email');
    if (!input.checkValidity()) { input.reportValidity(); return; }
    const emailVal = input.value.trim();
    $('#newsletter-message').textContent = 'Subscribing…';
    $('#newsletter-message').style.color = '#79512d';

    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailVal })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Could not subscribe right now.');
      $('#newsletter-message').textContent = 'You’re on the list. Something sweet is coming your way ♥';
      $('#newsletter-message').style.color = '#79512d';
      input.value = '';
      showAnnouncement('You’re on the list. Welcome to the sweet side ♥');
    } catch (err) {
      $('#newsletter-message').textContent = err.message || 'Something went wrong. Please try again.';
      $('#newsletter-message').style.color = '#b0352b';
    }
  });
  $('#mobile-menu').addEventListener('click', () => {
    $('#sidebar').classList.add('mobile-open');
    $('#mobile-backdrop').classList.add('open');
    document.body.classList.add('no-scroll');
    $('#sidebar-close').focus();
  });
  $('#sidebar-close').addEventListener('click', closeMobileNav);
  $('#mobile-backdrop').addEventListener('click', closeMobileNav);
  $$('.nav-link').forEach(link => link.addEventListener('click', () => {
    closeMobileNav();
    $$('.nav-link').forEach(item => item.classList.toggle('is-active', item === link));
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeCart(); closeQuickView(); closeMobileNav(); $('#toast').classList.remove('show'); }
  });

  // Sticky topbar scroll effect
  const mainTopbar = $('#main-topbar');
  window.addEventListener('scroll', () => {
    if (mainTopbar) {
      if (window.scrollY > 200) {
        mainTopbar.classList.add('topbar-scrolled');
      } else {
        mainTopbar.classList.remove('topbar-scrolled');
      }
    }
  }, { passive: true });

  // Keep the active sidebar item in sync with the section in view.
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        const link = $(`[data-nav="${entry.target.id}"]`);
        if (link) $$('.nav-link').forEach(item => item.classList.toggle('is-active', item === link));
      }
    }), { rootMargin: '-28% 0px -58% 0px', threshold: 0 });
    ['collections', 'shop', 'our-story', 'moments', 'gifting'].forEach(id => { const el = document.getElementById(id); if (el) sectionObserver.observe(el); });
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('in-view'); revealObserver.unobserve(entry.target); }
    }), { threshold: .12 });
    $$('.reveal').forEach(el => revealObserver.observe(el));
  } else {
    $$('.reveal').forEach(el => el.classList.add('in-view'));
  }

  // Small, slow cocoa flecks; disabled for users who request reduced motion.
  (function startCocoaDust() {
    const canvas = $('#cocoa-dust');
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let width = 0, height = 0, particles = [];
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    function resize() {
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: Math.min(28, Math.floor(width / 38)) }, () => ({ x: Math.random() * width, y: Math.random() * height, r: Math.random() * 1.4 + .35, s: Math.random() * .22 + .07, a: Math.random() * .18 + .04, phase: Math.random() * Math.PI * 2 }));
    }
    function frame(t) {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => { p.y -= p.s; p.x += Math.sin(t * .0003 + p.phase) * .1; if (p.y < -4) { p.y = height + 4; p.x = Math.random() * width; } ctx.beginPath(); ctx.fillStyle = `rgba(112,57,27,${p.a})`; ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); });
      requestAnimationFrame(frame);
    }
    resize(); window.addEventListener('resize', resize, { passive: true }); requestAnimationFrame(frame);
  })();


  // One continuous SVG sheet: irregular, rounded drops stretch at different rates under gravity.
  (function animateChocolateSheet() {
    const surface = document.getElementById('melt-path');
    const edge = document.getElementById('melt-edge-path');
    if (!surface || !edge) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Positions, widths and depths are deliberately uneven; the SVG viewBox has room for the longest drop.
    const drips = [
      { x: 79, w: 49, len: 92, p: .3 },
      { x: 236, w: 26, len: 44, p: 2.1 },
      { x: 411, w: 73, len: 145, p: 4.7 },
      { x: 624, w: 34, len: 60, p: 1.3 },
      { x: 806, w: 96, len: 189, p: 5.5 },
      { x: 1034, w: 41, len: 82, p: 3.2 },
      { x: 1199, w: 68, len: 132, p: .8 },
      { x: 1401, w: 78, len: 174, p: 4.0 }
    ];
    const base = (x, phase) => 77
      + Math.sin(x * .0045 + phase) * 7.2
      + Math.sin(x * .0127 - phase * 2) * 4.3
      + Math.sin(x * .025 + phase * 3) * 1.7;

    function draw(phase) {
      const startY = base(0, phase);
      let boundary = `M0 ${startY.toFixed(2)}`;
      let cursor = 0;

      for (const drip of drips) {
        const center = drip.x + Math.sin(phase + drip.p) * 2.8;
        const width = drip.w * (1 + Math.sin(phase * 2 + drip.p) * .018);
        const left = center - width * (.43 + .035 * Math.sin(drip.p));
        const right = center + width * (.51 + .045 * Math.cos(drip.p));
        const yL = base(left, phase);
        const yR = base(right, phase);
        const length = drip.len + (reduceMotion ? 0 : Math.sin(phase + drip.p) * 10 + Math.sin(phase * 2 + drip.p * 1.4) * 4.5);
        const gap = Math.max(3, left - cursor);

        // Ease into each drip from a living, slightly wobbly sheet edge.
        boundary += ` C${(cursor + gap * .36).toFixed(2)} ${(base(cursor, phase) + 2.5).toFixed(2)}, ${(left - gap * .13).toFixed(2)} ${(yL - 5.2).toFixed(2)}, ${left.toFixed(2)} ${yL.toFixed(2)}`;
        // Left shoulder narrows into a long, rounded tongue.
        boundary += ` C${(left + width * .025).toFixed(2)} ${(yL + length * .24).toFixed(2)}, ${(center - width * .48).toFixed(2)} ${(yL + length * .74).toFixed(2)}, ${(center - width * .12).toFixed(2)} ${(yL + length * .92).toFixed(2)}`;
        // A bulb-like tip keeps the bottom soft instead of pointed or cut off.
        boundary += ` C${(center - width * .015).toFixed(2)} ${(yL + length * 1.12).toFixed(2)}, ${(center + width * .31).toFixed(2)} ${(yL + length * 1.08).toFixed(2)}, ${(center + width * .34).toFixed(2)} ${(yL + length * .81).toFixed(2)}`;
        // Uneven right shoulder returns to the flowing edge.
        boundary += ` C${(center + width * .39).toFixed(2)} ${(yL + length * .50).toFixed(2)}, ${(right - 1.5).toFixed(2)} ${(yR + 4.5).toFixed(2)}, ${right.toFixed(2)} ${yR.toFixed(2)}`;
        cursor = right;
      }

      const tail = 1440 - cursor;
      boundary += ` C${(cursor + tail * .30).toFixed(2)} ${(base(cursor, phase) + 4).toFixed(2)}, ${(1440 - tail * .18).toFixed(2)} ${(base(1440, phase) + 3).toFixed(2)}, 1440 ${base(1440, phase).toFixed(2)}`;
      const fillPath = `M0 0 L0 ${startY.toFixed(2)} ${boundary.slice(boundary.indexOf(' C'))} L1440 0 Z`;
      surface.setAttribute('d', fillPath);
      edge.setAttribute('d', boundary);
    }

    draw(0);
    if (reduceMotion) return;
    let currentPhase = 0;
    let nativeFrameId = 0;
    let gsapStarted = false;
    const startGsapMotion = () => {
      if (!window.gsap || typeof window.gsap.timeline !== 'function' || gsapStarted) return;
      gsapStarted = true;
      if (nativeFrameId) cancelAnimationFrame(nativeFrameId);
      const motion = { phase: currentPhase };
      gsap.timeline({ repeat: -1, defaults: { ease: 'none' } })
        .to(motion, { phase: currentPhase + Math.PI * 2, duration: 18, onUpdate: () => { currentPhase = motion.phase; draw(motion.phase); } });
    };
    if (window.gsap && typeof window.gsap.timeline === 'function') {
      startGsapMotion();
    } else {
      const frame = time => {
        if (gsapStarted) return;
        currentPhase = time * .00034;
        draw(currentPhase);
        nativeFrameId = requestAnimationFrame(frame);
      };
      nativeFrameId = requestAnimationFrame(frame);
      window.addEventListener('oiai-gsap-loaded', startGsapMotion, { once: true });
    }
  })();

  // Buttons get one connected wave of chocolate with a stretched tail, never a shower of separate pebbles.
  (function addLiquidButtonMotion() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;
    document.addEventListener('click', event => {
      const target = event.target.closest('.button, .button-ink, .button-paper, .text-arrow, .nav-link, .filter-chip, .round-action, #copy-coupon');
      if (!target || target.disabled || target.classList.contains('mobile-close')) return;
      if (target.querySelector('.button-liquid-shell')) return;
      target.childNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
          const label = document.createElement('span');
          label.className = 'button-label-layer';
          label.textContent = node.textContent;
          node.replaceWith(label);
        }
      });
      const shell = document.createElement('span');
      shell.className = 'button-liquid-shell';
      shell.setAttribute('aria-hidden', 'true');
      const wave = document.createElement('span'); wave.className = 'button-liquid-wave';
      const drop = document.createElement('span'); drop.className = 'button-liquid-drop';
      drop.style.setProperty('--drop-x', `${48 + Math.random() * 44}%`);
      shell.append(wave, drop);
      target.prepend(shell);
      // Three connected, stretched drips run over the lower edge like thick melted chocolate.
      const tails = [];
      const positions = [14 + Math.random() * 12, 45 + Math.random() * 10, 76 + Math.random() * 11];
      positions.forEach((pos, index) => {
        const tail = document.createElement('span');
        tail.className = 'button-liquid-tail';
        tail.setAttribute('aria-hidden', 'true');
        tail.style.setProperty('--tail-x', `${pos}%`);
        tail.style.setProperty('--tail-top', `${68 + Math.random() * 19}%`);
        tail.style.setProperty('--tail-width', `${8 + Math.random() * 7}px`);
        tail.style.setProperty('--tail-height', `${17 + Math.random() * 21}px`);
        tail.style.animationDelay = `${index * 45}ms`;
        target.append(tail);
        tails.push(tail);
      });
      requestAnimationFrame(() => {
        shell.classList.add('is-flowing');
        tails.forEach(tail => tail.classList.add('is-running'));
      });
      const cleanup = () => { if (shell.isConnected) shell.remove(); tails.forEach(tail => tail.remove()); };
      window.setTimeout(cleanup, 1250);
    }, { passive: true });
  })();

  $('#year').textContent = new Date().getFullYear();
  renderProducts();
  renderCart();

  // Load live products from database, prioritizing local canonical elements
  if (typeof fetch === 'function') {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data?.products) && data.products.length > 0) {
          const fallbackMap = new Map(CANONICAL_ELEMENTS.map(f => [String(f.id), f]));
          const fallbackSlugMap = new Map(CANONICAL_ELEMENTS.map(f => [f.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), f]));
          PRODUCTS = data.products.map((p: any, idx: number) => {
            const fb = fallbackMap.get(String(p.id)) || fallbackSlugMap.get(String(p.slug || '').toLowerCase()) || {};
            return {
              id: p.id,
              name: p.name || fb.name || `Chocolate ${idx + 1}`,
              price: Number(p.price) || fb.price || 349,
              weight: p.weight || fb.weight || 'Box of 6 pieces (120g)',
              personality: p.personality || fb.personality || '',
              tagline: p.tagline || fb.tagline || '',
              ingredients: p.ingredients || fb.ingredients || '',
              filter: p.category || fb.category || fb.filter || 'Filled Centres',
              category: p.category || fb.category || 'Filled Centres',
              kind: p.kind || fb.kind || 'DARK CHOCOLATE',
              badge: p.badge || fb.badge || 'SMALL BATCH',
              desc: p.description || fb.description || fb.desc || '',
              description: p.description || fb.description || fb.desc || '',
              notes: p.notes || fb.notes || '',
              image: (p.image && p.image.startsWith('/')) ? p.image : (fb.image || fallbackPhoto),
              tint: fb.tint || '#a56842',
              variants: (Array.isArray(p.variants) && p.variants.length > 0) ? p.variants : (fb.variants || []),
            };
          });
          renderProducts();
          renderCart();
        }
      })
      .catch(() => {});
  }

  /* Analogue album effects: uses the existing nine chocolate photos and respects reduced-motion. */
  (function initOiAIPhotoAlbum() {
    const art = document.querySelector('.hero-art');
    const mainPhoto = document.querySelector('.hero-photo');
    if (!art || !mainPhoto || !Array.isArray(PRODUCTS) || PRODUCTS.length === 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = document.querySelector('.hero-photo-frame');
    const caption = frame && frame.querySelector('.photo-caption b');
    const snapshots = [document.querySelector('.snapshot-image-a'), document.querySelector('.snapshot-image-b')].filter(Boolean);
    let index = -1;
    let resizeColumns = getProductColumns();

    // Put real catalogue photos in the little instant prints before the first animation.
    if (snapshots[0]) snapshots[0].src = PRODUCTS[3]?.image || PRODUCTS[0].image;
    if (snapshots[1]) snapshots[1].src = PRODUCTS[7]?.image || PRODUCTS[1].image;
    snapshots.forEach((img, i) => { img.decoding = 'async'; img.loading = 'lazy'; img.dataset.roll = String(i); });

    const develop = () => {
      if (document.visibilityState === 'hidden') return;
      index = (index + 1) % PRODUCTS.length;
      const product = PRODUCTS[index];
      mainPhoto.classList.add('is-developing');
      art.classList.remove('flash-fired');
      // Force a new CSS animation cycle so the flash is short, not a permanent overlay.
      void art.offsetWidth;
      window.setTimeout(() => {
        mainPhoto.src = product.image;
        mainPhoto.alt = product.name;
        if (caption) caption.textContent = product.badge.toLowerCase().replace(/\b\w/g, ch => ch.toUpperCase());
        mainPhoto.classList.remove('is-developing');
        art.classList.add('flash-fired');
        window.setTimeout(() => art.classList.remove('flash-fired'), 700);
      }, 220);
      if (snapshots.length) {
        const shot = snapshots[index % snapshots.length];
        shot.style.opacity = '.15';
        window.setTimeout(() => { shot.src = product.image; shot.style.opacity = '1'; }, 300);
        shot.closest('.camera-snapshot')?.classList.toggle('snapshot-new');
      }
    };

    if (!reduced) window.setInterval(develop, 4600);
    // If the viewport crosses a breakpoint, rebuild rows so each card still has a rope above it.
    window.addEventListener('resize', () => {
      const nextColumns = getProductColumns();
      if (nextColumns !== resizeColumns) { resizeColumns = nextColumns; renderProducts(); }
    }, { passive: true });
  })();

  /* OiAI intro finish: cocoa, caramel and cream flecks burst out instead of cutting to black. */
  (function runOiAIIntro() {
    const intro = document.getElementById('oiai-intro');
    const canvas = document.getElementById('oiai-intro-particles');
    if (!intro || !canvas) return;
    const ctx = canvas.getContext && canvas.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let particles = [];
    const palette = ['#4b1e0d', '#6e321a', '#98542e', '#c38a50', '#e2bd83', '#f6e8ca', '#fffaf0', '#b67a45'];

    function burst() {
      if (intro.dataset.burstStarted === 'true') return;
      intro.dataset.burstStarted = 'true';
      if (ctx && !reduced) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const width = window.innerWidth;
        const height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cx = width * .5;
        const cy = height * .49;
        const count = Math.min(width < 600 ? 112 : 174, Math.max(76, Math.floor(width * .22)));
        particles = Array.from({ length: count }, (_, i) => {
          const angle = (Math.PI * 2 * i / count) + (Math.random() - .5) * .23;
          const speed = 2.1 + Math.random() * 7.2;
          return {
            x: cx + (Math.random() - .5) * 20,
            y: cy + (Math.random() - .5) * 20,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 1.6 + Math.random() * 4.8,
            rotation: Math.random() * Math.PI,
            spin: (Math.random() - .5) * .22,
            life: .72 + Math.random() * .38,
            decay: .010 + Math.random() * .008,
            color: palette[Math.floor(Math.random() * palette.length)],
            shape: Math.random() > .58 ? 'square' : 'dot'
          };
        });
        const draw = () => {
          ctx.clearRect(0, 0, width, height);
          let alive = 0;
          for (const p of particles) {
            if (p.life <= 0) continue;
            alive++;
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= .986;
            p.vy = p.vy * .986 + .025;
            p.rotation += p.spin;
            p.life -= p.decay;
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            if (p.shape === 'square') {
              ctx.fillRect(-p.size * .7, -p.size * .7, p.size * 1.4, p.size * 1.4);
            } else {
              ctx.beginPath();
              ctx.ellipse(0, 0, p.size, p.size * .72, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          if (alive > 0 && intro.isConnected) frame = window.requestAnimationFrame(draw);
          else ctx.clearRect(0, 0, width, height);
        };
        frame = window.requestAnimationFrame(draw);
      }
      intro.classList.add('is-bursting');
      window.setTimeout(() => {
        if (frame) window.cancelAnimationFrame(frame);
        intro.remove();
        canvas.remove();
        document.body.classList.remove('intro-active');
      }, reduced ? 260 : 1100);
    }

    window.setTimeout(burst, reduced ? 900 : 3800);
  })();
}
