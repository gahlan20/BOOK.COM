// Product Details Page — uses css/theme.css classes

let currentProduct    = null;
let currentImageIndex = 0;

document.addEventListener('DOMContentLoaded', async () => {
    const productId = getUrlParam('id');
    if (!productId) { window.location.href = 'index.html'; return; }
    loadProduct(productId);
    setupSearch();
    loadWebsiteSettings();
    window.__reloadPageContent = () => loadProduct(productId);
});

async function loadProduct(productId) {
    const container = document.getElementById('product-details');
    if (!container) return;
    showLoading(container);

    try {
        const client = getSupabase();
        if (!client) { showEmptyState(container, ui('errors.db'), 'fa-exclamation-circle'); return; }

        const { data, error } = await client
            .from('products')
            .select('*, categories(name,name_ar,name_en)')
            .eq('id', productId)
            .single();

        if (error || !data) { showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle'); return; }
        currentProduct = data;

        const bcCat  = document.getElementById('breadcrumb-category');
        const bcProd = document.getElementById('breadcrumb-product');
        if (bcCat) {
            bcCat.textContent = data.categories ? t(data.categories, 'name') : ui('product.category');
            bcCat.href = data.category_id ? `fixed-stock.html?category=${data.category_id}` : '#';
        }
        if (bcProd) bcProd.textContent = t(data, 'title');

        container.innerHTML = createProductDetails(data);
        setupImageGallery(data.images);
        loadRelatedProducts(data.category_id, data.id);
    } catch (e) {
        console.error(e);
        showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle');
    }
}

function createProductDetails(product) {
    const images    = product.images || [];
    const mainImage = images.length > 0 ? images[0] : 'images/placeholder.jpg';
    const title     = t(product, 'title');
    const author    = t(product, 'author');
    const desc      = t(product, 'description') || ui('product.noDescription');
    const catName   = product.categories ? t(product.categories, 'name') : ui('product.category');

    // Availability badge
    let availBadge = '', actionBtn = '';

    if (product.type === 'normal') {
        if (product.available && product.quantity > 0) {
            availBadge = `<span class="availability-badge available"><i class="fas fa-check-circle"></i> ${ui('product.available')} · ${product.quantity} ${ui('product.availableQty')}</span>`;
            actionBtn  = `
                <div class="qty-section">
                    <span class="qty-label">${ui('cart.qty')}:</span>
                    <div class="qty-control">
                        <button class="qty-btn" onclick="decrementQuantity()">−</button>
                        <input class="qty-input" type="number" id="product-quantity" value="1" min="1" max="${product.quantity}">
                        <button class="qty-btn" onclick="incrementQuantity(${product.quantity})">+</button>
                    </div>
                </div>
                <div class="product-detail-actions">
                    <button type="button" class="btn btn-primary btn-lg" onclick="addToCartFromDetails()">
                        <i class="fas fa-shopping-bag"></i> ${ui('product.addToCart')}
                    </button>
                    <button type="button" class="btn btn-ghost btn-lg" onclick="shareProduct(currentProduct)">
                        <i class="fas fa-share-alt"></i> ${ui('product.share')}
                    </button>
                </div>`;
        } else {
            availBadge = `<span class="availability-badge unavailable"><i class="fas fa-times-circle"></i> ${ui('product.unavailable')}</span>`;
            actionBtn  = `<button type="button" class="btn btn-secondary btn-lg" disabled>${ui('product.unavailable')}</button>`;
        }
    } else if (product.type === 'single') {
        if (product.available) {
            availBadge = `<span class="availability-badge single"><i class="fas fa-gem"></i> ${ui('product.singleCopy')}</span>`;
            actionBtn  = `
                <div class="product-detail-actions">
                    <button type="button" class="btn btn-gold btn-lg" onclick="reserveSingleFromDetails()">
                        <i class="fas fa-bookmark"></i> ${ui('product.reserve')}
                    </button>
                    <button type="button" class="btn btn-ghost btn-lg" onclick="shareProduct(currentProduct)">
                        <i class="fas fa-share-alt"></i> ${ui('product.share')}
                    </button>
                </div>`;
        } else {
            availBadge = `<span class="availability-badge reserved"><i class="fas fa-lock"></i> ${ui('status.reserved')}</span>`;
            actionBtn  = `<button type="button" class="btn btn-secondary btn-lg" disabled>${ui('status.reserved')}</button>`;
        }
    }

    const thumbStrip = images.length > 1
        ? `<div class="thumbnail-strip">
               ${images.map((img, i) => `
                   <div class="thumb ${i===0?'active':''}" onclick="changeMainImage('${img}', this)" data-index="${i}">
                       <img src="${img}" alt="${title}">
                   </div>`).join('')}
           </div>`
        : '';

    return `
        <div class="product-detail-layout">
            <!-- Gallery -->
            <div class="product-gallery-sticky">
                <div class="main-image-wrap" onclick="openImageModal('${mainImage}')">
                    <img id="main-product-image" src="${mainImage}" alt="${title}">
                </div>
                ${thumbStrip}
            </div>

            <!-- Info -->
            <div class="product-info-panel">
                <div class="product-info-category">
                    <i class="fas fa-folder-open"></i> ${catName}
                </div>
                <h1>${title}</h1>
                <p class="product-info-author">${ui('product.author')}: ${author}</p>
                ${availBadge}
                <div class="product-info-price">
                    ${formatPrice(product.price)}
                </div>
                <div class="divider"></div>
                <p class="product-desc-title">${ui('product.description')}</p>
                <p class="product-desc-text">${desc}</p>
                <div class="divider"></div>
                ${actionBtn}
            </div>
        </div>`;
}

function setupImageGallery(images) {
    if (!images || images.length <= 1) return;
    document.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft')  navigateImage(1);
        if (e.key === 'ArrowRight') navigateImage(-1);
    });
}

function changeMainImage(src, thumbEl) {
    const main = document.getElementById('main-product-image');
    if (main) { main.src = src; }
    // update wrap click
    const wrap = document.querySelector('.main-image-wrap');
    if (wrap) wrap.onclick = () => openImageModal(src);
    document.querySelectorAll('.thumb').forEach(th => th.classList.remove('active'));
    if (thumbEl) { thumbEl.classList.add('active'); currentImageIndex = parseInt(thumbEl.dataset.index); }
}

function navigateImage(dir) {
    if (!currentProduct?.images?.length) return;
    const imgs = currentProduct.images;
    currentImageIndex = (currentImageIndex + dir + imgs.length) % imgs.length;
    changeMainImage(imgs[currentImageIndex], document.querySelectorAll('.thumb')[currentImageIndex]);
}

function openImageModal(src) {
    const modal = document.getElementById('image-modal');
    const img   = document.getElementById('zoomed-image');
    if (modal && img) { img.src = src; modal.classList.add('active'); }
}

function closeImageModal() {
    const modal = document.getElementById('image-modal');
    if (modal) modal.classList.remove('active');
}

function incrementQuantity(max) {
    const inp = document.getElementById('product-quantity');
    if (inp && parseInt(inp.value) < max) inp.value = parseInt(inp.value) + 1;
}
function decrementQuantity() {
    const inp = document.getElementById('product-quantity');
    if (inp && parseInt(inp.value) > 1) inp.value = parseInt(inp.value) - 1;
}

async function addToCartFromDetails() {
    if (!currentProduct) return;
    const inp = document.getElementById('product-quantity');
    const qty = inp ? parseInt(inp.value) : 1;
    if (qty > currentProduct.quantity) { showAlert(ui('validation.qtyExceeded'), 'warning'); return; }
    cart.addItem(currentProduct, qty);
    showAlert(ui('alerts.addedToCart'), 'success');
}

function reserveSingleFromDetails() {
    if (!currentProduct) return;
    reserveAndAddToCart(currentProduct.id);
}

async function loadRelatedProducts(categoryId, currentProductId) {
    const container = document.getElementById('related-products');
    if (!container) return;
    try {
        const client = getSupabase();
        if (!client) return;
        const { data } = await client
            .from('products')
            .select('*, categories(name,name_ar,name_en)')
            .eq('category_id', categoryId)
            .eq('visible', true)
            .neq('id', currentProductId)
            .limit(4);
        if (!data || data.length === 0) { container.innerHTML = ''; return; }
        container.innerHTML = data.map(p => createRelatedCard(p)).join('');
    } catch (e) { console.error(e); }
}

function createRelatedCard(product) {
    const mainImage = product.images?.[0] || 'images/placeholder.jpg';
    const title     = t(product, 'title');
    const author    = t(product, 'author');
    const catName   = product.categories ? t(product.categories, 'name') : '';
    const actionBtn = product.type === 'normal'
        ? `<button type="button" class="btn btn-primary" onclick="event.stopPropagation();addToCart('${product.id}')">${ui('product.addToCart')}</button>`
        : `<button type="button" class="btn btn-gold" onclick="event.stopPropagation();reserveAndAddToCart('${product.id}')">${ui('product.reserve')}</button>`;

    return `
        <div class="product-card clickable" onclick="window.location.href='product.html?id=${product.id}'">
            <div class="product-image">
                <img src="${mainImage}" alt="${title}" loading="lazy">
            </div>
            <div class="product-info">
                <p class="product-category">${catName}</p>
                <h3 class="product-title">${truncateText(title, 45)}</h3>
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

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeImageModal(); });
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('image-modal');
    if (modal) modal.addEventListener('click', e => { if (e.target.id === 'image-modal') closeImageModal(); });
});
