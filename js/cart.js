// Shopping Cart — uses css/theme.css classes

document.addEventListener('DOMContentLoaded', () => {
    loadCart();
    setupSearch();
    loadWebsiteSettings();
    window.__reloadPageContent = () => loadCart();
});

function loadCart() {
    const itemsContainer   = document.getElementById('cart-items');
    const summaryContainer = document.getElementById('cart-summary');
    if (!itemsContainer || !summaryContainer) return;

    const items = cart.getItems();

    if (items.length === 0) {
        itemsContainer.innerHTML = `
            <div class="cart-panel">
                <div class="empty-state">
                    <div class="empty-state-icon"><i class="fas fa-shopping-bag"></i></div>
                    <h3>${ui('cart.empty')}</h3>
                    <p>${ui('cart.emptyMsg')}</p>
                    <a href="fixed-stock.html" class="btn btn-primary" style="margin-top:16px">${ui('cart.browse')}</a>
                </div>
            </div>`;
        summaryContainer.innerHTML = '';
        return;
    }

    itemsContainer.innerHTML = `
        <div class="cart-panel">
            <div class="cart-panel-header">
                <i class="fas fa-shopping-bag"></i>
                ${ui('cart.summary')} (${items.length})
            </div>
            ${items.map(item => createCartItem(item)).join('')}
        </div>`;

    const subtotal = cart.getTotal();
    const service  = CONFIG.defaultServiceFee;
    const total    = subtotal + service;

    summaryContainer.innerHTML = `
        <div class="summary-card">
            <div class="summary-card-header">
                <i class="fas fa-receipt"></i>
                ${ui('cart.summary')}
            </div>
            <div class="summary-card-body">
                <div class="summary-row">
                    <span>${ui('cart.subtotal')}</span>
                    <span>${formatPrice(subtotal)}</span>
                </div>
                <div class="summary-row">
                    <span>${ui('cart.serviceFee')}</span>
                    <span>${formatPrice(service)}</span>
                </div>
                <div class="summary-row total-row">
                    <span>${ui('cart.total')}</span>
                    <span class="price">${formatPrice(total)}</span>
                </div>
            </div>
            <div class="summary-actions">
                <button type="button" class="btn btn-success btn-full btn-lg" onclick="proceedToCheckout()">
                    <i class="fas fa-check-circle"></i> ${ui('cart.checkout')}
                </button>
                <button type="button" class="btn btn-ghost btn-full" onclick="clearCart()">
                    <i class="fas fa-trash"></i> ${ui('cart.clear')}
                </button>
            </div>
        </div>`;
}

function createCartItem(item) {
    const title  = item[`title_${getLang()}`] || item.title_ar || item.title || '';
    const author = item[`author_${getLang()}`] || item.author_ar || item.author || '';

    const qtyControl = item.type === 'single'
        ? `<span style="font-size:12px;color:var(--gold);font-weight:600;background:rgba(201,162,39,.1);padding:4px 10px;border-radius:20px">${ui('cart.singleCopyLabel')}</span>`
        : `<div class="qty-control">
               <button class="qty-btn" onclick="updateCartItemQuantity('${item.id}',-1)">−</button>
               <input class="qty-input" type="number" id="qty-${item.id}" value="${item.quantity}" min="1" readonly>
               <button class="qty-btn" onclick="updateCartItemQuantity('${item.id}',1)">+</button>
           </div>`;

    return `
        <div class="cart-item" data-id="${item.id}">
            <div class="cart-item-image">
                <img src="${item.image || 'images/placeholder.jpg'}" alt="${title}">
            </div>
            <div style="flex:1;min-width:0">
                <h3 class="cart-item-title"><a href="product.html?id=${item.id}">${title}</a></h3>
                <p class="cart-item-author">${author}</p>
                <p class="cart-item-price">${formatPrice(item.price)}</p>
                <div style="margin-top:8px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                    ${qtyControl}
                    <span style="font-size:15px;font-weight:800;color:var(--navy)">${formatPrice(item.price * item.quantity)}</span>
                </div>
            </div>
            <button class="cart-item-remove" onclick="removeFromCart('${item.id}')" title="حذف">
                <i class="fas fa-times"></i>
            </button>
        </div>`;
}

function updateCartItemQuantity(productId, change) {
    const items = cart.getItems();
    const item  = items.find(i => i.id === productId);
    if (!item) return;
    const newQty = item.quantity + change;
    if (newQty <= 0) { removeFromCart(productId); return; }
    cart.updateQuantity(productId, newQty);
    loadCart();
}

function removeFromCart(productId) {
    cart.removeItem(productId);
    loadCart();
    showAlert(ui('alerts.removed'), 'success');
}

function clearCart() {
    cart.clear();
    loadCart();
    showAlert(ui('alerts.cleared'), 'success');
}

function proceedToCheckout() {
    const items = cart.getItems();
    if (items.length === 0) { showAlert(ui('cart.empty'), 'warning'); return; }
    storage.set('checkout_cart', items);
    window.location.href = 'checkout.html';
}

function setupSearch() {
    const input = document.getElementById('search-input');
    const btn   = document.getElementById('search-btn');
    const go = debounce(() => {
        const q = input?.value.trim();
        if (q) window.location.href = `search.html?q=${encodeURIComponent(q)}`;
    }, 300);
    if (input) input.addEventListener('keypress', e => e.key === 'Enter' && go());
    if (btn)   btn.addEventListener('click', go);
}

async function loadWebsiteSettings() {
    try {
        const client = getSupabase();
        if (!client) return;
        const { data } = await client.from('settings').select('*').single();
        if (!data) return;
        const el = id => document.getElementById(id);
        if (el('footer-about')   && data.about_text)      el('footer-about').textContent   = data.about_text;
        if (el('footer-contact') && data.contact_email)   el('footer-contact').textContent = data.contact_email;
        if (el('facebook-link')  && data.facebook_url)    el('facebook-link').href         = data.facebook_url;
        if (el('instagram-link') && data.instagram_url)   el('instagram-link').href        = data.instagram_url;
        if (el('twitter-link')   && data.twitter_url)     el('twitter-link').href          = data.twitter_url;
        if (data.service_fee) { CONFIG.defaultServiceFee = data.service_fee; loadCart(); }
    } catch (e) { console.error(e); }
}
