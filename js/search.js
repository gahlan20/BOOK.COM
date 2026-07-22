// Search Page JavaScript

let currentPage    = 1;
let totalPages     = 1;
let currentFilters = {};
let currentSort    = 'newest';
let searchTerm     = '';

document.addEventListener('DOMContentLoaded', async () => {
    searchTerm = getUrlParam('q') || '';
    if (!searchTerm) { window.location.href = 'index.html'; return; }

    const display = document.getElementById('search-query-display');
    if (display) display.textContent = `${ui('search.results')}: "${searchTerm}"`;

    const inp = document.getElementById('search-input');
    if (inp) inp.value = searchTerm;

    loadCategories();
    performSearch();
    setupFilters();
    setupSorting();
    setupSearch();
    loadWebsiteSettings();
    window.__reloadPageContent = () => { loadCategories(); performSearch(); };
});

async function loadCategories() {
    const select = document.getElementById('category-filter');
    if (!select) return;
    while (select.options.length > 1) select.remove(1);
    try {
        const client = getSupabase();
        if (!client) return;
        const { data } = await client.from('categories').select('*').eq('visible', true);
        if (data) data.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.id;
            opt.textContent = t(cat, 'name');
            select.appendChild(opt);
        });
    } catch (e) { console.error(e); }
}

async function performSearch() {
    const container    = document.getElementById('search-results');
    const countElement = document.getElementById('results-count');
    if (!container) return;
    showLoading(container);

    try {
        const client = getSupabase();
        if (!client) { showEmptyState(container, ui('errors.db'), 'fa-exclamation-circle'); return; }

        const lang = getLang();
        // Search in both language fields + fallback fields
        const searchFields = lang === 'ar'
            ? `title_ar.ilike.%${searchTerm}%,author_ar.ilike.%${searchTerm}%,title.ilike.%${searchTerm}%,author.ilike.%${searchTerm}%`
            : `title_en.ilike.%${searchTerm}%,author_en.ilike.%${searchTerm}%,title_ar.ilike.%${searchTerm}%,title.ilike.%${searchTerm}%`;

        let query = client
            .from('products')
            .select('*, categories(name,name_ar,name_en)')
            .eq('visible', true)
            .eq('available', true)
            .neq('type', 'auction')
            .or(searchFields);

        if (currentFilters.category) query = query.eq('category_id', currentFilters.category);
        if (currentFilters.type)     query = query.eq('type', currentFilters.type);
        if (currentFilters.minPrice) query = query.gte('price', parseFloat(currentFilters.minPrice));
        if (currentFilters.maxPrice) query = query.lte('price', parseFloat(currentFilters.maxPrice));

        if      (currentSort === 'newest')     query = query.order('created_at', { ascending: false });
        else if (currentSort === 'price-low')  query = query.order('price', { ascending: true });
        else if (currentSort === 'price-high') query = query.order('price', { ascending: false });
        else if (currentSort === 'name')       query = query.order('title_ar', { ascending: true });

        // Count
        const { count } = await query;
        totalPages = Math.ceil((count || 0) / CONFIG.productsPerPage);

        const { data, error } = await query.range(
            (currentPage-1)*CONFIG.productsPerPage,
            currentPage*CONFIG.productsPerPage - 1
        );

        if (error || !data) { showEmptyState(container, ui('search.error'), 'fa-exclamation-circle'); return; }
        if (data.length === 0) {
            showEmptyState(container, ui('search.noResults'), 'fa-search');
            if (countElement) countElement.textContent = `0 ${ui('search.result')}`;
            return;
        }

        container.innerHTML = data.map(p => createProductCard(p)).join('');
        if (countElement) countElement.textContent = `${count} ${ui('search.result')}`;
        updatePagination();
    } catch (e) {
        console.error(e);
        showEmptyState(container, ui('search.error'), 'fa-exclamation-circle');
    }
}

function createProductCard(product) {
    const mainImage = product.images && product.images.length > 0 ? product.images[0] : 'images/placeholder.jpg';
    const title   = t(product, 'title');
    const author  = t(product, 'author');
    const catName = product.categories ? t(product.categories, 'name') : '';

    let badge = '', actionBtn = '';
    if (product.type === 'normal') {
        const avail = product.available && product.quantity > 0;
        badge     = avail ? '' : `<span class="product-badge badge-sale">${ui('status.unavailable')}</span>`;
        actionBtn = avail
            ? `<button type="button" class="btn btn-primary" onclick="event.stopPropagation();addToCart('${product.id}')">${ui('product.addToCart')}</button>`
            : `<button type="button" class="btn btn-secondary" disabled>${ui('product.unavailable')}</button>`;
    } else if (product.type === 'single') {
        if (product.available) {
            badge     = `<span class="product-badge badge-single">${ui('product.singleCopy')}</span>`;
            actionBtn = `<button type="button" class="btn btn-success" onclick="event.stopPropagation();reserveAndAddToCart('${product.id}')">${ui('product.reserve')}</button>`;
        } else {
            badge     = `<span class="product-badge badge-sale">${ui('status.reserved')}</span>`;
            actionBtn = `<button type="button" class="btn btn-secondary" disabled>${ui('status.reserved')}</button>`;
        }
    }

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
                <div class="product-actions">${actionBtn}</div>
            </div>
        </div>`;
}

function setupFilters() {
    const applyBtn = document.getElementById('apply-filters');
    if (!applyBtn) return;
    applyBtn.addEventListener('click', () => {
        currentFilters = {};
        const cat  = document.getElementById('category-filter');
        const type = document.getElementById('type-filter');
        const pMin = document.getElementById('price-min');
        const pMax = document.getElementById('price-max');
        if (cat  && cat.value)  currentFilters.category = cat.value;
        if (type && type.value) currentFilters.type     = type.value;
        if (pMin && pMin.value) currentFilters.minPrice = pMin.value;
        if (pMax && pMax.value) currentFilters.maxPrice = pMax.value;
        currentPage = 1;
        performSearch();
    });
}

function setupSorting() {
    const s = document.getElementById('sort-by');
    if (s) s.addEventListener('change', e => { currentSort = e.target.value; performSearch(); });
}

function setupSearch() {
    const input = document.getElementById('search-input');
    const btn   = document.getElementById('search-btn');
    const go = debounce(() => {
        const q = input.value.trim();
        if (q && q !== searchTerm) window.location.href = `search.html?q=${encodeURIComponent(q)}`;
    }, 300);
    if (input) input.addEventListener('keypress', e => e.key === 'Enter' && go());
    if (btn)   btn.addEventListener('click', go);
}

function updatePagination() {
    const c = document.getElementById('pagination');
    if (!c || totalPages <= 1) { if (c) c.innerHTML = ''; return; }
    const { prev, next } = UI[getLang()].pagination;
    let html = `<button ${currentPage===1?'disabled':''} onclick="goToPage(${currentPage-1})">${prev}</button>`;
    for (let i = 1; i <= Math.min(totalPages, 5); i++)
        html += `<button class="${i===currentPage?'active':''}" onclick="goToPage(${i})">${i}</button>`;
    html += `<button ${currentPage===totalPages?'disabled':''} onclick="goToPage(${currentPage+1})">${next}</button>`;
    c.innerHTML = html;
}

function goToPage(p) {
    if (p < 1 || p > totalPages) return;
    currentPage = p;
    performSearch();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function loadWebsiteSettings() {
    try {
        const client = getSupabase();
        if (!client) return;
        const { data } = await client.from('settings').select('*').single();
        if (!data) return;
        const el = id => document.getElementById(id);
        if (el('site-name') && data.site_name)          el('site-name').textContent = data.site_name;
        if (el('footer-about') && data.about_text)      el('footer-about').textContent = data.about_text;
        if (el('footer-contact') && data.contact_email) el('footer-contact').textContent = data.contact_email;
        if (el('facebook-link') && data.facebook_url)   el('facebook-link').href = data.facebook_url;
        if (el('instagram-link') && data.instagram_url) el('instagram-link').href = data.instagram_url;
        if (el('twitter-link') && data.twitter_url)     el('twitter-link').href = data.twitter_url;
        if (data.service_fee) CONFIG.defaultServiceFee = data.service_fee;
    } catch (e) { console.error(e); }
}
