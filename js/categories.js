// Categories Page JavaScript

document.addEventListener('DOMContentLoaded', async () => {
    loadCategories();
    setupSearch();
    loadWebsiteSettings();
    window.__reloadPageContent = () => loadCategories();
});

async function loadCategories() {
    const container = document.getElementById('categories-grid');
    if (!container) return;
    showLoading(container);

    try {
        const client = getSupabase();
        if (!client) { showEmptyState(container, ui('errors.db'), 'fa-exclamation-circle'); return; }

        const { data: categories, error } = await client
            .from('categories').select('*').eq('visible', true).order('name_ar');

        if (error || !categories) { showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle'); return; }
        if (categories.length === 0) { showEmptyState(container, ui('errors.noCategories'), 'fa-folder'); return; }

        // Count products per category
        const { data: products } = await client
            .from('products').select('category_id')
            .eq('type', 'normal').eq('visible', true).eq('available', true);

        const counts = {};
        if (products) products.forEach(p => {
            if (p.category_id) counts[p.category_id] = (counts[p.category_id] || 0) + 1;
        });

        const booksLabel = ui('categories.books');
        container.innerHTML = categories.map(cat => {
            const name = t(cat, 'name');
            const desc = t(cat, 'description');
            const cnt  = counts[cat.id] || 0;
            return `
                <a href="fixed-stock.html?category=${cat.id}" class="category-card">
                    <div class="category-icon">
                        <i class="fas ${cat.icon || 'fa-book'}"></i>
                    </div>
                    <h3>${name}</h3>
                    <p>${desc}</p>
                    <div class="category-count">${cnt} ${booksLabel}</div>
                </a>`;
        }).join('');
    } catch (e) {
        console.error(e);
        showEmptyState(container, ui('errors.load'), 'fa-exclamation-circle');
    }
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
    } catch (e) { console.error(e); }
}
