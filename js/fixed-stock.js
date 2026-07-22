// Fixed Stock Books Page JavaScript

let currentPage = 1;
let totalPages  = 1;
let currentFilters = {};
let currentSort = 'newest';

document.addEventListener('DOMContentLoaded', async () => {
    loadCategories();
    loadProducts();
    setupFilters();
    setupSorting();
    setupSearch();
    loadWebsiteSettings();
    window.__reloadPageContent = () => { loadCategories(); loadProducts(); };
});

// Load categories for filter dropdown
async function loadCategories() {
    const select = document.getElementById('category-filter');
    if (!select) return;

    // clear existing options (keep first placeholder)
    while (select.options.length > 1) select.remove(1);

    try {
        const client = getSupabase();
        if (!client) return;

        const { data, error } = await client.from('categories').select('*').eq('visible', true);
        if (error || !data) return;

        data.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = t(cat, 'name');
            select.appendChild(opt);
        });

        const catParam = getUrlParam('category');
        if (catParam) { select.value = catParam; currentFilters.category = catParam; }
    } catch (e) { console.error(e); }
}

// Load products
async function loadProducts() {
    const container    = document.getElementById('products-grid');
    const countElement = document.getElementById('products-count');
    if (!container) return;

    showLoading(container);

    try {
        const client = getSupabase();
        if (!client) { showEmptyState(container, ui('errors.db'), 'fa-exclamation-circle'); return; }

        const buildQuery = (head = false) => {
            let q = client
                .from('products')
                .select(head ? 'id' : '*, categories(name,name_ar,name_en)', head ? { count: 'exact', head: true } : undefined)
                .eq('type', 'normal')
                .eq('visible', true);

            if (currentFilters.availability === 'unavailable') q = q.eq('available', false);
            else q = q.eq('available', true);

            if (currentFilters.category) q = q.eq('category_id', currentFilters.category);
            if (currentFilters.minPrice)  q = q.gte('price', parseFloat(currentFilters.minPrice));
            if (currentFilters.maxPrice)  q = q.lte('price', parseFloat(currentFilters.maxPrice));
            return q;
        };

        const { count } = await buildQuery(true);
        const totalCount = count || 0;
        totalPages = Math.ceil(totalCount / CONFIG.productsPerPage);

        let dataQ = buildQuery();
        if      (currentSort === 'newest')     dataQ = dataQ.order('created_at', { ascending: false });
        else if (currentSort === 'price-low')  dataQ = dataQ.order('price', { ascending: true });
        else if (currentSort === 'price-high') dataQ = dataQ.order('price', { ascending: false });
        else if (currentSort === 'name')       dataQ = dataQ.order('title_ar', { ascending: true });

        const from = (currentPage - 1) * CONFIG.productsPerPage;
        const to   = Math.min(currentPage * CONFIG.productsPerPage - 1, totalCount - 1);
        const { data, error } = await dataQ.range(from, to);

        if (error || !data) { showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle'); return; }
        if (data.length === 0) {
            showEmptyState(container, ui('errors.noProducts'), 'fa-book');
            if (countElement) countElement.textContent = ui('count')(0);
            return;
        }

        container.innerHTML = data.map(p => createProductCard(p)).join('');
        if (countElement) countElement.textContent = ui('count')(totalCount);
        updatePagination();
    } catch (e) {
        console.error(e);
        showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle');
    }
}

// Create product card
function createProductCard(product) {
    const mainImage = product.images && product.images.length > 0
        ? product.images[0]
        : (typeof generateProductPlaceholder === 'function' ? generateProductPlaceholder(t(product, 'title') || 'Book') : 'images/placeholder.jpg');

    const title   = t(product, 'title');
    const author  = t(product, 'author');
    const catName = product.categories ? t(product.categories, 'name') : '';
    const isAvail = product.available && product.quantity > 0;

    let badge = '';
    if (!isAvail) badge = `<span class="product-badge badge-sale">${ui('status.unavailable')}</span>`;
    else if (product.quantity <= 5) badge = `<span class="product-badge badge-warning">${ui('status.limitedQty')}</span>`;

    let actionBtn = isAvail
        ? `<div class="quantity-selector">
               <button type="button" onclick="event.stopPropagation();decrementQuantity('${product.id}')">-</button>
               <input type="number" id="qty-${product.id}" value="1" min="1" max="${product.quantity}">
               <button type="button" onclick="event.stopPropagation();incrementQuantity('${product.id}',${product.quantity})">+</button>
           </div>
           <button type="button" class="btn btn-primary" onclick="event.stopPropagation();addToCartWithQuantity('${product.id}')">${ui('product.addToCart')}</button>`
        : `<button type="button" class="btn btn-secondary" disabled>${ui('product.unavailable')}</button>`;

    return `
        <div class="product-card clickable" onclick="window.location.href='product.html?id=${product.id}'">
            <div class="product-image">
                <img src="${mainImage}" alt="${title}" loading="lazy">
                ${badge}
            </div>
            <div class="product-info">
                <p class="product-category">${catName}</p>
                <h3 class="product-title">${truncateText(title, 50)}</h3>
                <p class="product-author">${author}</p>
                <p class="product-price">${formatPrice(product.price)}</p>
                <p class="product-quantity">${ui('product.availableQty')}: ${product.quantity}</p>
                <div class="product-actions">${actionBtn}</div>
            </div>
        </div>`;
}

function incrementQuantity(id, max) {
    const inp = document.getElementById(`qty-${id}`);
    if (inp && parseInt(inp.value) < max) inp.value = parseInt(inp.value) + 1;
}
function decrementQuantity(id) {
    const inp = document.getElementById(`qty-${id}`);
    if (inp && parseInt(inp.value) > 1) inp.value = parseInt(inp.value) - 1;
}

async function addToCartWithQuantity(productId) {
    const inp = document.getElementById(`qty-${productId}`);
    const qty = inp ? parseInt(inp.value) : 1;
    const client = getSupabase();
    if (!client) { showAlert(ui('errors.db'), 'error'); return; }

    const { data, error } = await client.from('products').select('*').eq('id', productId).single();
    if (error || !data) { showAlert(ui('errors.load'), 'error'); return; }
    if (qty > data.quantity) { showAlert(ui('validation.qtyExceeded'), 'warning'); return; }

    cart.addItem(data, qty);
    showAlert(ui('alerts.addedToCart'), 'success');
}

function setupFilters() {
    const applyBtn = document.getElementById('apply-filters');
    if (!applyBtn) return;
    applyBtn.addEventListener('click', () => {
        currentFilters = {};
        const cat   = document.getElementById('category-filter');
        const avail = document.getElementById('availability-filter');
        const pMin  = document.getElementById('price-min');
        const pMax  = document.getElementById('price-max');
        if (cat   && cat.value)   currentFilters.category     = cat.value;
        if (avail && avail.value) currentFilters.availability = avail.value;
        if (pMin  && pMin.value)  currentFilters.minPrice     = pMin.value;
        if (pMax  && pMax.value)  currentFilters.maxPrice     = pMax.value;
        currentPage = 1;
        loadProducts();
    });
}

function setupSorting() {
    const s = document.getElementById('sort-by');
    if (s) s.addEventListener('change', e => { currentSort = e.target.value; loadProducts(); });
}

function setupSearch() {
    const input = document.getElementById('search-input');
    const btn   = document.getElementById('search-btn');
    const go = debounce(() => {
        const q = input.value.trim();
        if (q) window.location.href = `search.html?q=${encodeURIComponent(q)}`;
    }, 300);
    if (input) input.addEventListener('keypress', e => e.key === 'Enter' && go());
    if (btn)   btn.addEventListener('click', go);
}

function updatePagination() {
    const c = document.getElementById('pagination');
    if (!c) return;
    const { prev, next } = UI[getLang()].pagination;
    let html = `<button ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage-1})">${prev}</button>`;
    for (let i = 1; i <= Math.min(totalPages, 5); i++)
        html += `<button class="${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    html += `<button ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage+1})">${next}</button>`;
    c.innerHTML = html;
}

function goToPage(p) {
    if (p < 1 || p > totalPages) return;
    currentPage = p;
    loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadWebsiteSettings() {
    try {
        const client = getSupabase();
        if (!client) return;
        const { data } = await client.from('settings').select('*').single();
        if (!data) return;
        const el = id => document.getElementById(id);
        if (el('site-name') && data.site_name)     el('site-name').textContent = data.site_name;
        if (el('footer-about') && data.about_text) el('footer-about').textContent = data.about_text;
        if (el('footer-contact') && data.contact_email) el('footer-contact').textContent = data.contact_email;
        if (el('facebook-link') && data.facebook_url)   el('facebook-link').href = data.facebook_url;
        if (el('instagram-link') && data.instagram_url) el('instagram-link').href = data.instagram_url;
        if (el('twitter-link') && data.twitter_url)     el('twitter-link').href = data.twitter_url;
        if (data.service_fee) CONFIG.defaultServiceFee = data.service_fee;
    } catch (e) { console.error(e); }
}
