// Utility Functions

// Format price
function formatPrice(price) {
    return new Intl.NumberFormat('ar-EG', {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(price) + ' ' + CONFIG.currency;
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }).format(date);
}

// Format date time
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Local Storage
const storage = {
    get(key) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return null;
        }
    },
    
    set(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error writing to localStorage:', error);
            return false;
        }
    },
    
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (error) {
            console.error('Error removing from localStorage:', error);
            return false;
        }
    }
};

// Cart Management
const cart = {
    getItems() {
        return storage.get('cart') || [];
    },
    
    addItem(product, quantity = 1) {
        const items = this.getItems();
        const existingItem = items.find(item => item.id === product.id);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            items.push({
                id: product.id,
                title: product.title,
                author: product.author,
                price: product.price,
                image: product.images ? product.images[0] : '',
                quantity: quantity,
                type: product.type
            });
        }
        
        storage.set('cart', items);
        this.updateCount();
        return items;
    },
    
    removeItem(productId) {
        const items = this.getItems().filter(item => item.id !== productId);
        storage.set('cart', items);
        this.updateCount();
        return items;
    },
    
    updateQuantity(productId, quantity) {
        const items = this.getItems();
        const item = items.find(item => item.id === productId);
        
        if (item) {
            if (quantity <= 0) {
                return this.removeItem(productId);
            }
            item.quantity = quantity;
            storage.set('cart', items);
        }
        
        return items;
    },
    
    clear() {
        storage.remove('cart');
        this.updateCount();
        return [];
    },
    
    getTotal() {
        const items = this.getItems();
        return items.reduce((total, item) => total + (item.price * item.quantity), 0);
    },
    
    getCount() {
        const items = this.getItems();
        return items.reduce((count, item) => count + item.quantity, 0);
    },
    
    updateCount() {
        const count = this.getCount();
        const countElement = document.getElementById('cart-count');
        if (countElement) {
            countElement.textContent = count;
        }
    }
};

// Show toast notification
function showAlert(message, type = 'info') {
    const existingToast = document.querySelector('.toast-notification');
    if (existingToast) existingToast.remove();

    const icons  = { success: 'fa-check-circle', error: 'fa-exclamation-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
    const colors = { success: '#059669', error: '#DC2626', warning: '#D97706', info: '#2563EB' };

    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.innerHTML = `
        <div class="toast-icon" style="background:${colors[type]||colors.info}">
            <i class="fas ${icons[type]||icons.info}"></i>
        </div>
        <div class="toast-message">${message}</div>
        <button class="toast-close">&times;</button>
        <div class="toast-progress" style="background:${colors[type]||colors.info}"></div>`;

    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    const timeout = setTimeout(() => dismissToast(toast), 3500);
    toast.querySelector('.toast-close').addEventListener('click', () => { clearTimeout(timeout); dismissToast(toast); });
}

function dismissToast(toast) {
    toast.classList.remove('show');
    toast.classList.add('hide');
    setTimeout(() => {
        if (toast.parentNode) {
            toast.remove();
        }
    }, 300);
}

// Show modal
function showModal(content) {
    const existingModal = document.querySelector('.modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = content;
    document.body.appendChild(modal);
    
    const closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => modal.remove());
    }
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    return modal;
}

// Close modal
function closeModal() {
    const modal = document.querySelector('.modal');
    if (modal) {
        modal.remove();
    }
}

// Show loading
function showLoading(container) {
    container.innerHTML = `
        <div class="loading" style="grid-column:1/-1">
            <div class="loading-spinner"></div>
            <p style="color:var(--gray-400);font-size:14px">جاري التحميل...</p>
        </div>`;
}

// Show empty state
function showEmptyState(container, message, icon = 'fa-book') {
    container.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
            <div class="empty-state-icon"><i class="fas ${icon}"></i></div>
            <h3>${message}</h3>
        </div>`;
}

// Validate form
function validateForm(form) {
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            input.style.borderColor = '#e74c3c';
            isValid = false;
        } else {
            input.style.borderColor = '#ddd';
        }
    });
    
    return isValid;
}

// Validate phone number (Egyptian format)
function validatePhone(phone) {
    const egyptianPhoneRegex = /^(01|00201)[0-9]{9}$/;
    return egyptianPhoneRegex.test(phone);
}

// Truncate text
function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// Generate slug
function generateSlug(text) {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

// Get URL parameter
function getUrlParam(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

// Set URL parameter
function setUrlParam(name, value) {
    const url = new URL(window.location);
    url.searchParams.set(name, value);
    window.history.pushState({}, '', url);
}

// Lazy load images
function lazyLoadImages() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                observer.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// Copy to clipboard
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showAlert(typeof ui === 'function' ? ui('alerts.copied') : 'تم النسخ بنجاح', 'success');
    }).catch(() => {
        showAlert(typeof ui === 'function' ? ui('alerts.copyFailed') : 'فشل النسخ', 'error');
    });
}

// Share product
function shareProduct(product) {
    const shareData = {
        title: product.title,
        text: `${product.title} - ${product.author}`,
        url: window.location.href
    };
    
    if (navigator.share) {
        navigator.share(shareData);
    } else {
        copyToClipboard(window.location.href);
    }
}

// Initialize cart count
function initCartCount() {
    cart.updateCount();
}

// Update product quantity in database (decrease when adding to cart, increase when removing)
async function updateProductQuantity(productId, change) {
    try {
        const client = getSupabase();
        if (!client) return;
        
        const { data, error } = await client
            .from('products')
            .select('quantity, type')
            .eq('id', productId)
            .single();
        
        if (error || !data) return;
        
        if (data.type === 'single') {
            if (change < 0) {
                await client.from('products').update({ available: false }).eq('id', productId);
            } else {
                await client.from('products').update({ available: true }).eq('id', productId);
            }
            return;
        }
        
        // Normal products: update quantity
        const newQuantity = Math.max(0, (data.quantity || 0) + change);
        await client
            .from('products')
            .update({ quantity: newQuantity, available: newQuantity > 0 })
            .eq('id', productId);
    } catch (error) {
        console.error('Error updating product quantity:', error);
    }
}

// Add to cart handler (for normal products) - only updates local cart, NOT database
// Database quantity is only decreased when order is confirmed (checkout)
async function addToCart(productId) {
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        const { data, error } = await client
            .from('products')
            .select('*')
            .eq('id', productId)
            .single();
        
        if (error || !data) {
            showAlert('حدث خطأ أثناء تحميل المنتج', 'error');
            return;
        }
        
        if (data.type !== 'normal') {
            showAlert('لا يمكن إضافة هذا المنتج إلى السلة', 'warning');
            return;
        }
        
        if (!data.available || data.quantity <= 0) {
            showAlert('هذا المنتج غير متاح حالياً', 'warning');
            return;
        }
        
        // Add to local cart only (database quantity unchanged until checkout)
        cart.addItem(data, 1);
        showAlert('تمت إضافة المنتج إلى السلة', 'success');
    } catch (error) {
        console.error('Error adding to cart:', error);
        showAlert('حدث خطأ أثناء إضافة المنتج', 'error');
    }
}

// Reserve and add to cart - للنسخة الواحدة: يضيف للسلة ويخفي المنتج
async function reserveAndAddToCart(productId, quantity = 1) {
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        const { data, error } = await client
            .from('products')
            .select('*')
            .eq('id', productId)
            .single();
        
        if (error || !data) {
            showAlert('حدث خطأ أثناء تحميل المنتج', 'error');
            return;
        }
        
        if (data.type !== 'single') {
            showAlert('هذا المنتج ليس من نوع النسخة الواحدة', 'warning');
            return;
        }
        
        if (!data.available) {
            showAlert('هذه النسخة محجوزة بالفعل', 'warning');
            return;
        }
        
        // Mark as unavailable in database
        await updateProductQuantity(productId, -1);
        
        // Add to cart
        cart.addItem(data, quantity);
        showAlert('تمت إضافة النسخة إلى سلتك', 'success');
        
        setTimeout(() => {
            window.location.reload();
        }, 1500);
        
    } catch (error) {
        console.error('Error reserving product:', error);
        showAlert('حدث خطأ أثناء الحجز', 'error');
    }
}

// Reserve product handler
async function reserveProduct(productId) {
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        const { data, error } = await client
            .from('products')
            .select('*')
            .eq('id', productId)
            .single();
        
        if (error || !data) {
            showAlert('حدث خطأ أثناء تحميل المنتج', 'error');
            return;
        }
        
        if (data.type !== 'single') {
            showAlert('هذا المنتج ليس من نوع النسخة الواحدة', 'warning');
            return;
        }
        
        const modalContent = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>حجز النسخة الواحدة</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <p>أنت بصدد حجز: <strong>${data.title}</strong></p>
                    <p>السعر: <strong>${formatPrice(data.price)}</strong></p>
                    <form id="reserve-form">
                        <div class="form-group">
                            <label for="reserve-name">الاسم الكامل *</label>
                            <input type="text" id="reserve-name" required>
                        </div>
                        <div class="form-group">
                            <label for="reserve-mobile">رقم الموبايل *</label>
                            <input type="tel" id="reserve-mobile" required>
                        </div>
                        <div class="form-group">
                            <label for="reserve-facebook">اسم حساب فيسبوك *</label>
                            <input type="text" id="reserve-facebook" required>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeModal()">إلغاء</button>
                    <button type="button" class="btn btn-primary" onclick="confirmReservation(${productId})">تأكيد الحجز</button>
                </div>
            </div>
        `;
        
        showModal(modalContent);
    } catch (error) {
        console.error('Error loading product:', error);
        showAlert('حدث خطأ أثناء تحميل المنتج', 'error');
    }
}

// Confirm reservation
async function confirmReservation(productId) {
    const form = document.getElementById('reserve-form');
    if (!validateForm(form)) {
        showAlert('يرجى ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
    
    const name = document.getElementById('reserve-name').value;
    const mobile = document.getElementById('reserve-mobile').value;
    const facebook = document.getElementById('reserve-facebook').value;
    
    if (!validatePhone(mobile)) {
        showAlert('رقم الموبايل غير صحيح', 'error');
        return;
    }
    
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        const { data: product } = await client
            .from('products')
            .select('price, type, available')
            .eq('id', productId)
            .single();
        
        if (!product || product.type !== 'single' || !product.available) {
            showAlert('هذا المنتج غير متاح للحجز', 'warning');
            return;
        }

        const orderNumber = 'RES-' + Date.now();
        
        const { data: order, error } = await client
            .from('orders')
            .insert([{
                order_number: orderNumber,
                customer_name: name,
                mobile: mobile,
                facebook_name: facebook,
                delivery_method: 'pickup',
                subtotal: product.price,
                service_fee: CONFIG.defaultServiceFee,
                total: product.price + CONFIG.defaultServiceFee,
                status: 'pending'
            }])
            .select()
            .single();
        
        if (error) throw error;
        
        const { error: itemError } = await client
            .from('order_items')
            .insert([{
                order_id: order.id,
                product_id: productId,
                quantity: 1
            }]);
        
        if (itemError) throw itemError;

        // Mark single copy as unavailable
        await updateProductQuantity(productId, -1);
        
        closeModal();
        showAlert('تم حجز النسخة بنجاح! سنتواصل معك قريباً', 'success');
        
        setTimeout(() => {
            window.location.reload();
        }, 2000);
    } catch (error) {
        console.error('Error creating reservation:', error);
        showAlert('حدث خطأ أثناء الحجز', 'error');
    }
}

// Restore single copy availability in database (used when removing from cart or cancelling order)
async function restoreSingleCopyAvailability(productId) {
    try {
        const client = getSupabase();
        if (!client) return;
        
        const { error } = await client
            .from('products')
            .update({ available: true })
            .eq('id', productId)
            .eq('type', 'single');
        
        if (error) {
            console.error('Error restoring single copy availability:', error);
        } else {
            console.log('Single copy availability restored:', productId);
        }
    } catch (error) {
        console.error('Error restoring single copy availability:', error);
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    initCartCount();
    lazyLoadImages();
});