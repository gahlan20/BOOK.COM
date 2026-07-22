// =============================================================
// i18n.js — Full Multilingual Content Support
// =============================================================

// ---- Language config (add new langs here) ----
const LANGS = {
    ar: { dir: 'rtl', label: 'ع',  flag: '🇸🇦', name: 'العربية' },
    en: { dir: 'ltr', label: 'EN', flag: '🇺🇸', name: 'English'  }
};

// ---- UI Strings ----
const UI = {
    ar: {
        searchPlaceholder: 'ابحث عن كتاب، مؤلف، أو تصنيف...',
        nav: { home: 'الرئيسية', available: 'الكتب المتاحة', single: 'نسخة واحدة', categories: 'التصنيفات' },
        hero: { title: 'اكتشف عالم الكتب العربية', sub: 'أفضل الكتب العربية بأسعار منافسة وتوصيل سريع', btn: 'تصفح الكتب' },
        sections: { singleCopies: 'نسخ وحيدة', featured: 'الكتب المميزة', newArrivals: 'وصل حديثاً', categories: 'التصنيفات' },
        footer: { about: 'عن المتجر', quickLinks: 'روابط سريعة', contact: 'تواصل معنا' },
        product: {
            addToCart: 'أضف للسلة', reserve: 'احجز', unavailable: 'غير متاح', reserved: 'محجوز',
            author: 'المؤلف', description: 'الوصف', noDescription: 'لا يوجد وصف متاح',
            available: 'متاح', availableQty: 'الكمية المتاحة', singleCopy: 'نسخة واحدة',
            share: 'مشاركة', details: 'التفاصيل', category: 'غير مصنف'
        },
        cart: {
            empty: 'سلة التسوق فارغة', emptyMsg: 'ابدأ بإضافة بعض الكتب إلى سلتك',
            browse: 'تصفح الكتب', summary: 'ملخص الطلب', subtotal: 'المجموع الفرعي',
            serviceFee: 'رسوم الخدمة', total: 'الإجمالي', checkout: 'إتمام الطلب',
            clear: 'إفراغ السلة', remove: 'حذف', singleCopyLabel: 'نسخة واحدة', qty: 'الكمية'
        },
        checkout: {
            summary: 'ملخص الطلب', qty: 'الكمية', subtotal: 'المجموع الفرعي',
            serviceFee: 'رسوم الخدمة', total: 'الإجمالي'
        },
        search: {
            results: 'نتائج البحث عن', noResults: 'لم يتم العثور على نتائج',
            result: 'نتيجة', error: 'حدث خطأ أثناء البحث'
        },
        categories: { books: 'كتاب' },
        status: { available: 'متاح', unavailable: 'غير متاح', reserved: 'محجوز', new: 'جديد', limitedQty: 'الكمية محدودة' },
        pagination: { prev: 'السابق', next: 'التالي' },
        loading: 'جاري التحميل...',
        errors: { db: 'خطأ في الاتصال بقاعدة البيانات', load: 'حدث خطأ أثناء التحميل', noProducts: 'لا توجد منتجات حالياً', noCategories: 'لا توجد تصنيفات حالياً' },
        validation: { required: 'يرجى ملء جميع الحقول المطلوبة', phone: 'رقم الموبايل غير صحيح', qtyExceeded: 'الكمية المطلوبة غير متوفرة' },
        alerts: { addedToCart: 'تمت إضافة المنتج إلى السلة', reserved: 'تمت إضافة النسخة إلى سلتك', removed: 'تم حذف المنتج من السلة', cleared: 'تم إفراغ السلة بنجاح', copied: 'تم النسخ بنجاح', copyFailed: 'فشل النسخ' },
        count: (n) => `${n} منتج`
    },
    en: {
        searchPlaceholder: 'Search for a book, author, or category...',
        nav: { home: 'Home', available: 'Available Books', single: 'Single Copy', categories: 'Categories' },
        hero: { title: 'Discover Arabic Books', sub: 'Best Arabic books at competitive prices with fast delivery', btn: 'Browse Books' },
        sections: { singleCopies: 'Single Copies', featured: 'Featured Books', newArrivals: 'New Arrivals', categories: 'Categories' },
        footer: { about: 'About Us', quickLinks: 'Quick Links', contact: 'Contact Us' },
        product: {
            addToCart: 'Add to Cart', reserve: 'Reserve', unavailable: 'Unavailable', reserved: 'Reserved',
            author: 'Author', description: 'Description', noDescription: 'No description available',
            available: 'Available', availableQty: 'Available Qty', singleCopy: 'Single Copy',
            share: 'Share', details: 'Details', category: 'Uncategorized'
        },
        cart: {
            empty: 'Your cart is empty', emptyMsg: 'Start adding some books to your cart',
            browse: 'Browse Books', summary: 'Order Summary', subtotal: 'Subtotal',
            serviceFee: 'Service Fee', total: 'Total', checkout: 'Proceed to Checkout',
            clear: 'Clear Cart', remove: 'Remove', singleCopyLabel: 'Single Copy', qty: 'Quantity'
        },
        checkout: {
            summary: 'Order Summary', qty: 'Quantity', subtotal: 'Subtotal',
            serviceFee: 'Service Fee', total: 'Total'
        },
        search: {
            results: 'Search results for', noResults: 'No results found',
            result: 'results', error: 'An error occurred while searching'
        },
        categories: { books: 'books' },
        status: { available: 'Available', unavailable: 'Unavailable', reserved: 'Reserved', new: 'New', limitedQty: 'Limited Qty' },
        pagination: { prev: 'Previous', next: 'Next' },
        loading: 'Loading...',
        errors: { db: 'Database connection error', load: 'An error occurred while loading', noProducts: 'No products available', noCategories: 'No categories available' },
        validation: { required: 'Please fill in all required fields', phone: 'Invalid phone number', qtyExceeded: 'Requested quantity not available' },
        alerts: { addedToCart: 'Product added to cart', reserved: 'Copy added to your cart', removed: 'Product removed from cart', cleared: 'Cart cleared successfully', copied: 'Copied successfully', copyFailed: 'Copy failed' },
        count: (n) => `${n} products`
    }
};

// ============================================================
// Core helpers — used everywhere
// ============================================================

/** Get current language code ('ar' | 'en') */
function getLang() {
    return localStorage.getItem('lang') || 'ar';
}

/** Get UI string by dot-path e.g. ui('product.addToCart') */
function ui(path) {
    const keys = path.split('.');
    let obj = UI[getLang()] || UI.ar;
    for (const k of keys) {
        if (obj == null) return path;
        obj = obj[k];
    }
    return obj ?? (UI.ar[keys[0]] ? ui.call({ lang: 'ar' }, path) : path);
}

/**
 * Get localised field from a DB object.
 * t(product, 'title')  → product.title_en (with fallback to title_ar → title)
 * t(category, 'name')  → category.name_en  (with fallback to name_ar  → name)
 */
function t(obj, field) {
    if (!obj) return '';
    const lang = getLang();
    return obj[`${field}_${lang}`] || obj[`${field}_ar`] || obj[field] || '';
}

// ============================================================
// Language Switcher UI
// ============================================================
const LangSwitcher = {

    init() {
        const saved = localStorage.getItem('lang') || 'ar';
        this._apply(saved, false);
        this._renderButton();
    },

    switch(lang) {
        this._apply(lang, true);
        // Re-render dynamic content (product cards, category cards etc.)
        if (typeof window.__reloadPageContent === 'function') {
            window.__reloadPageContent();
        }
    },

    _apply(lang, save) {
        if (!LANGS[lang]) return;
        if (save) localStorage.setItem('lang', lang);

        const { dir } = LANGS[lang];
        document.documentElement.lang = lang;
        document.documentElement.dir = dir;

        this._translateStatic();
        this._renderButton();
    },

    _translateStatic() {
        const lang = getLang();
        const u    = UI[lang] || UI.ar;

        // Search placeholder
        const inp = document.getElementById('search-input');
        if (inp) inp.placeholder = u.searchPlaceholder;

        // Nav
        document.querySelectorAll('.main-nav a').forEach(a => {
            const h = a.getAttribute('href') || '';
            if      (h.includes('index.html') || h === './') a.textContent = u.nav.home;
            else if (h.includes('fixed-stock'))               a.textContent = u.nav.available;
            else if (h.includes('single-copy'))               a.textContent = u.nav.single;
            else if (h.includes('categories'))                a.textContent = u.nav.categories;
        });

        // Hero
        const heroTitle = document.querySelector('.banner-content h1');
        const heroSub   = document.querySelector('.banner-content p');
        const heroBtn   = document.querySelector('.banner-content .btn');
        if (heroTitle) heroTitle.textContent = u.hero.title;
        if (heroSub)   heroSub.textContent   = u.hero.sub;
        if (heroBtn)   heroBtn.textContent   = u.hero.btn;

        // Section titles
        const singleTitle = document.querySelector('.single-copy-banner-section .section-title');
        if (singleTitle) singleTitle.textContent = u.sections.singleCopies;

        // Footer
        const fh = document.querySelectorAll('.footer-section h3');
        if (fh[0]) fh[0].textContent = u.footer.about;
        if (fh[1]) fh[1].textContent = u.footer.quickLinks;
        if (fh[2]) fh[2].textContent = u.footer.contact;

        document.querySelectorAll('.footer-section ul a').forEach(a => {
            const h = a.getAttribute('href') || '';
            if      (h.includes('index.html'))   a.textContent = u.nav.home;
            else if (h.includes('fixed-stock'))  a.textContent = u.nav.available;
            else if (h.includes('single-copy'))  a.textContent = u.nav.single;
        });
    },

    _renderButton() {
        const old = document.getElementById('lang-switcher-wrapper');
        if (old) old.remove();

        const lang = getLang();
        const cfg  = LANGS[lang];

        const wrapper  = document.createElement('div');
        wrapper.id     = 'lang-switcher-wrapper';
        wrapper.className = 'lang-switcher-wrapper';

        const btn = document.createElement('button');
        btn.id    = 'lang-btn';
        btn.className = 'lang-btn';
        btn.setAttribute('aria-label', 'Language');
        btn.innerHTML = `<i class="fas fa-globe"></i><span class="lang-label">${cfg.label}</span>`;

        const drop = document.createElement('div');
        drop.className = 'lang-dropdown';
        drop.innerHTML = Object.entries(LANGS).map(([code, c]) =>
            `<button class="lang-option${code === lang ? ' active' : ''}" data-lang="${code}">
                ${c.flag} ${c.name}
             </button>`
        ).join('');

        wrapper.append(btn, drop);

        btn.addEventListener('click', e => { e.stopPropagation(); drop.classList.toggle('open'); });
        drop.querySelectorAll('.lang-option').forEach(opt => {
            opt.addEventListener('click', () => {
                drop.classList.remove('open');
                LangSwitcher.switch(opt.dataset.lang);
            });
        });
        document.addEventListener('click', () => drop.classList.remove('open'));

        const headerTop = document.querySelector('.header-top');
        if (headerTop) headerTop.appendChild(wrapper);
    }
};

document.addEventListener('DOMContentLoaded', () => LangSwitcher.init());
