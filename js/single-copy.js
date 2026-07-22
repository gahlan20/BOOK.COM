// Single Copy Books Page JavaScript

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

async function loadProducts() {
    const container    = document.getElementById('products-grid');
    const countElement = document.getElementById('products-count');
    if (!container) return;
    showLoading(container);

    try {
        const client = getSupabase();
        if (!client) { showEmptyState(container, ui('errors.db'), 'fa-exclamation-circle'); return; }

        let cq = client.from('products').select('id', { count: 'exact', head: true })
            .eq('type', 'single').eq('visible', true).eq('available', true);
        if (currentFilters.category) cq = cq.eq('category_id', currentFilters.category);
        if (currentFilters.minPrice)  cq = cq.gte('price', parseFloat(currentFilters.minPrice));
        if (currentFilters.maxPrice)  cq = cq.lte('price', parseFloat(currentFilters.maxPrice));

        const { count } = await cq;
        const total = count || 0;
        totalPages = Math.ceil(total / CONFIG.productsPerPage);

        let dq = client.from('products').select('*, categories(name,name_ar,name_en)')
            .eq('type', 'single').eq('visible', true).eq('available', true);
        if (currentFilters.category) dq = dq.eq('category_id', currentFilters.category);
        if (currentFilters.minPrice)  dq = dq.gte('price', parseFloat(currentFilters.minPrice));
        if (currentFilters.maxPrice)  dq = dq.lte('price', parseFloat(currentFilters.maxPrice));

        if      (currentSort === 'newest')     dq = dq.order('created_at', { ascending: false });
        else if (currentSort === 'price-low')  dq = dq.order('price', { ascending: true });
        else if (currentSort === 'price-high') dq = dq.order('price', { ascending: false });
        else if (currentSort === 'name')       dq = dq.order('title_ar', { ascending: true });

        const { data, error } = await dq.range(
            (currentPage-1)*CONFIG.productsPerPage,
            Math.min(currentPage*CONFIG.productsPerPage-1, total-1)
        );

        if (error || !data) { showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle'); return; }
        if (data.length === 0) {
            showEmptyState(container, ui('errors.noProducts'), 'fa-bookmark');
            if (countElement) countElement.textContent = ui('count')(0);
            return;
        }

        container.innerHTML = data.map(p => createProductCard(p)).join('');
        if (countElement) countElement.textContent = ui('count')(total);
        updatePagination();
    } catch (e) {
        console.error(e);
        showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle');
    }
}

function createProductCard(product) {
    const mainImage = product.images && product.images.length > 0 ? product.images[0] : 'images/placeholder.jpg';
    const title   = t(product, 'title');
    const author  = t(product, 'author');
    const catName = product.categories ? t(product.categories, 'name') : '';

    return `
        <div class="product-card clickable" onclick="window.location.href='product.html?id=${product.id}'">
            <div class="product-image">
                <img src="${mainImage}" alt="${title}" loading="lazy">
                <span class="product-badge badge-single">${ui('product.singleCopy')}</span>
            </div>
            <div class="product-info">
                <p class="product-category">${catName}</p>
                <h3 class="product-title">${truncateText(title, 50)}</h3>
                <p class="product-author">${author}</p>
                <p class="product-price">${formatPrice(product.price)}</p>
                <div class="product-actions">
                    <button type="button" class="btn btn-success"
                        onclick="event.stopPropagation();reserveAndAddToCart('${product.id}')">
                        ${ui('product.reserve')}
                    </button>
                </div>
            </div>
        </div>`;
}

function setupFilters() {
    const applyBtn = document.getElementById('apply-filters');
    if (!applyBtn) return;
    applyBtn.addEventListener('click', () => {
        currentFilters = {};
        const cat  = document.getElementById('category-filter');
        const pMin = document.getElementById('price-min');
        const pMax = document.getElementById('price-max');
        if (cat  && cat.value)  currentFilters.category = cat.value;
        if (pMin && pMin.value) currentFilters.minPrice = pMin.value;
        if (pMax && pMax.value) currentFilters.maxPrice = pMax.value;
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
    let html = `<button ${currentPage===1?'disabled':''} onclick="goToPage(${currentPage-1})">${prev}</button>`;
    for (let i = 1; i <= Math.min(totalPages, 5); i++)
        html += `<button class="${i===currentPage?'active':''}" onclick="goToPage(${i})">${i}</button>`;
    html += `<button ${currentPage===totalPages?'disabled':''} onclick="goToPage(${currentPage+1})">${next}</button>`;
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
        if (el('site-name') && data.site_name)          el('site-name').textContent = data.site_name;
        if (el('footer-about') && data.about_text)      el('footer-about').textContent = data.about_text;
        if (el('footer-contact') && data.contact_email) el('footer-contact').textContent = data.contact_email;
        if (el('facebook-link') && data.facebook_url)   el('facebook-link').href = data.facebook_url;
        if (el('instagram-link') && data.instagram_url) el('instagram-link').href = data.instagram_url;
        if (el('twitter-link') && data.twitter_url)     el('twitter-link').href = data.twitter_url;
        if (data.service_fee) CONFIG.defaultServiceFee = data.service_fee;
    } catch (e) { console.error(e); }
}
