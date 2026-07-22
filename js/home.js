// Home Page — uses css/theme.css classes

document.addEventListener('DOMContentLoaded', async () => {
    loadSingleCopyProducts();
    loadWebsiteSettings();
    setupSearch();
    window.__reloadPageContent = () => loadSingleCopyProducts();
});

async function loadSingleCopyProducts() {
    const container = document.getElementById('single-copy-products');
    if (!container) return;

    // show skeleton
    container.innerHTML = Array(4).fill(`
        <div class="skeleton-card">
            <div class="skeleton skeleton-img"></div>
            <div style="padding:12px">
                <div class="skeleton skeleton-line w-75" style="margin-bottom:8px"></div>
                <div class="skeleton skeleton-line w-50"></div>
            </div>
        </div>`).join('');

    try {
        const client = getSupabase();
        if (!client) { showEmptyState(container, ui('errors.db'), 'fa-exclamation-circle'); return; }

        const { data, error } = await client
            .from('products')
            .select('*, categories(name,name_ar,name_en)')
            .eq('type', 'single')
            .eq('visible', true)
            .eq('available', true)
            .limit(8);

        if (error || !data) { showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle'); return; }
        if (data.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column:1/-1">
                    <div class="empty-state-icon"><i class="fas fa-bookmark"></i></div>
                    <h3>${ui('errors.noProducts')}</h3>
                </div>`;
            return;
        }

        container.innerHTML = data.map(p => createProductCard(p)).join('');
    } catch (e) {
        console.error(e);
        showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle');
    }
}

function createProductCard(product) {
    const mainImage = product.images?.[0] ||
        (typeof generateProductPlaceholder === 'function'
            ? generateProductPlaceholder(t(product,'title') || 'Book')
            : 'images/placeholder.jpg');

    const title   = t(product, 'title');
    const author  = t(product, 'author');
    const catName = product.categories ? t(product.categories, 'name') : '';

    let badge = '', actionBtn = '', overlayBtn = '';

    if (product.type === 'normal') {
        if (product.available && product.quantity > 0) {
            badge      = `<span class="product-badge badge-new">${ui('status.new')}</span>`;
            actionBtn  = `<button type="button" class="btn btn-primary" onclick="event.stopPropagation();addToCart('${product.id}')">${ui('product.addToCart')}</button>`;
            overlayBtn = `<button class="product-overlay-btn" onclick="event.stopPropagation();addToCart('${product.id}')"><i class="fas fa-shopping-bag"></i> ${ui('product.addToCart')}</button>`;
        } else {
            badge     = `<span class="product-badge badge-sale">${ui('status.unavailable')}</span>`;
            actionBtn = `<button type="button" class="btn btn-secondary" disabled>${ui('product.unavailable')}</button>`;
        }
    } else if (product.type === 'single') {
        badge      = `<span class="product-badge badge-single"><i class="fas fa-gem"></i> ${ui('product.singleCopy')}</span>`;
        actionBtn  = `<button type="button" class="btn btn-gold" onclick="event.stopPropagation();reserveAndAddToCart('${product.id}')">${ui('product.reserve')}</button>`;
        overlayBtn = `<button class="product-overlay-btn" onclick="event.stopPropagation();reserveAndAddToCart('${product.id}')"><i class="fas fa-bookmark"></i> ${ui('product.reserve')}</button>`;
    }

    return `
        <div class="product-card clickable" onclick="window.location.href='product.html?id=${product.id}'">
            <div class="product-image">
                <img src="${mainImage}" alt="${title}" loading="lazy">
                ${badge}
                <div class="product-overlay">${overlayBtn}</div>
            </div>
            <div class="product-info">
                <p class="product-category">${catName}</p>
                <h3 class="product-title">${truncateText(title, 50)}</h3>
                <p class="product-author">${author}</p>
                <div class="product-price-row">
                    <span class="product-price">${formatPrice(product.price)}</span>
                </div>
                <div class="product-actions">${actionBtn}</div>
            </div>
        </div>`;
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
        if (el('footer-about')   && data.about_text)    el('footer-about').textContent   = data.about_text;
        if (el('footer-contact') && data.contact_email) el('footer-contact').textContent = data.contact_email;
        if (el('facebook-link')  && data.facebook_url)  el('facebook-link').href         = data.facebook_url;
        if (el('instagram-link') && data.instagram_url) el('instagram-link').href        = data.instagram_url;
        if (el('twitter-link')   && data.twitter_url)   el('twitter-link').href          = data.twitter_url;
        if (data.service_fee) CONFIG.defaultServiceFee = data.service_fee;
    } catch (e) { console.error(e); }
}
