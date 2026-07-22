// Checkout Page JavaScript

let cartItems = [];
let websiteSettings = null;

document.addEventListener('DOMContentLoaded', async () => {
    loadCartItems();
    loadWebsiteSettings();
    setupForm();
    setupSearch();
});

// Load cart items
function loadCartItems() {
    cartItems = storage.get('checkout_cart') || cart.getItems();
    
    if (cartItems.length === 0) {
        window.location.href = 'cart.html';
        return;
    }
    
    renderOrderSummary();
}

// Render order summary
function renderOrderSummary() {
    const container = document.getElementById('checkout-summary');
    if (!container) return;
    
    const subtotal = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    const serviceFee = CONFIG.defaultServiceFee;
    const total = subtotal + serviceFee;
    
    container.innerHTML = `
        <div class="summary-card">
            <h3>ملخص الطلب</h3>
            <div class="order-items">
                ${cartItems.map(item => `
                    <div class="order-item">
                        <div class="order-item-info">
                            <p class="order-item-title">${item.title}</p>
                            <p class="order-item-quantity">الكمية: ${item.quantity}</p>
                        </div>
                        <p class="order-item-price">${formatPrice(item.price * item.quantity)}</p>
                    </div>
                `).join('')}
            </div>
            <div class="summary-row">
                <span>المجموع الفرعي</span>
                <span>${formatPrice(subtotal)}</span>
            </div>
            <div class="summary-row">
                <span>رسوم الخدمة</span>
                <span>${formatPrice(serviceFee)}</span>
            </div>
            <div class="summary-row total">
                <span>الإجمالي</span>
                <span>${formatPrice(total)}</span>
            </div>
        </div>
    `;
}

// Load website settings
async function loadWebsiteSettings() {
    const { data } = await db.getSettings();
    
    if (data) {
        websiteSettings = data;
        
        // Update pickup message
        const pickupMessage = document.getElementById('pickup-message-text');
        if (pickupMessage && data.pickup_message) {
            pickupMessage.textContent = data.pickup_message;
        }
        
        // Update site name
        const siteNameElement = document.getElementById('site-name');
        if (siteNameElement && data.site_name) {
            siteNameElement.textContent = data.site_name;
        }
        
        // Update logo
        const logoImg = document.getElementById('logo-img');
        if (logoImg && data.logo) {
            logoImg.src = data.logo;
        }
        
        // Update footer about
        const footerAbout = document.getElementById('footer-about');
        if (footerAbout && data.about_text) {
            footerAbout.textContent = data.about_text;
        }
        
        // Update footer contact
        const footerContact = document.getElementById('footer-contact');
        if (footerContact && data.contact_email) {
            footerContact.textContent = data.contact_email;
        }
        
        // Update social links
        const facebookLink = document.getElementById('facebook-link');
        if (facebookLink && data.facebook_url) {
            facebookLink.href = data.facebook_url;
        }
        
        const instagramLink = document.getElementById('instagram-link');
        if (instagramLink && data.instagram_url) {
            instagramLink.href = data.instagram_url;
        }
        
        const twitterLink = document.getElementById('twitter-link');
        if (twitterLink && data.twitter_url) {
            twitterLink.href = data.twitter_url;
        }
        
        // Update service fee
        if (data.service_fee) {
            CONFIG.defaultServiceFee = data.service_fee;
            renderOrderSummary();
        }
        
        // Update shipping options based on settings
        updateShippingOptions(data);
    }
}

// Update shipping options based on settings
function updateShippingOptions(settings) {
    const shippingType = document.getElementById('shipping-type');
    if (!shippingType) return;
    
    // Disable Egypt Post if not enabled
    if (!settings.enable_egypt_post) {
        const egyptPostOptions = shippingType.querySelectorAll('option[value^="egypt_post"]');
        egyptPostOptions.forEach(option => option.disabled = true);
    }
    
    // Disable courier if not enabled
    if (!settings.enable_courier) {
        const courierOption = shippingType.querySelector('option[value="courier"]');
        if (courierOption) courierOption.disabled = true;
    }
}

// Setup form
function setupForm() {
    const form = document.getElementById('checkout-form');
    if (form) {
        form.addEventListener('submit', handleCheckout);
    }
}

// Toggle delivery method
function toggleDeliveryMethod() {
    const deliveryMethod = document.querySelector('input[name="delivery_method"]:checked').value;
    const pickupSection = document.getElementById('pickup-section');
    const shippingSection = document.getElementById('shipping-section');
    
    if (deliveryMethod === 'pickup') {
        pickupSection.style.display = 'block';
        shippingSection.style.display = 'none';
    } else {
        pickupSection.style.display = 'none';
        shippingSection.style.display = 'block';
    }
}

// Toggle shipping type
function toggleShippingType() {
    const shippingType = document.getElementById('shipping-type').value;
    const egyptPostDetails = document.getElementById('egypt-post-details');
    const courierDetails = document.getElementById('courier-details');
    
    egyptPostDetails.style.display = 'none';
    courierDetails.style.display = 'none';
    
    if (shippingType.startsWith('egypt_post')) {
        egyptPostDetails.style.display = 'block';
    } else if (shippingType === 'courier') {
        courierDetails.style.display = 'block';
    }
}

// Handle checkout
async function handleCheckout(e) {
    e.preventDefault();
    
    const form = e.target;
    
    if (!validateForm(form)) {
        showAlert('يرجى ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
    
    const formData = new FormData(form);
    const deliveryMethod = formData.get('delivery_method');
    
    // Validate phone
    const mobile = formData.get('mobile');
    if (!validatePhone(mobile)) {
        showAlert('رقم الموبايل غير صحيح', 'error');
        return;
    }
    
    // Validate shipping details if shipping selected
    if (deliveryMethod === 'shipping') {
        const shippingType = formData.get('shipping_type');
        
        if (!shippingType) {
            showAlert('يرجى اختيار نوع الشحن', 'warning');
            return;
        }
        
        if (shippingType.startsWith('egypt_post')) {
            const governorate = formData.get('governorate');
            const postOffice = formData.get('post_office');
            
            if (!governorate || !postOffice) {
                showAlert('يرجى ملء تفاصيل بريد مصر', 'warning');
                return;
            }
        } else if (shippingType === 'courier') {
            const shippingAddress = formData.get('shipping_address');
            
            if (!shippingAddress) {
                showAlert('يرجى إدخال عنوان الشحن', 'warning');
                return;
            }
        }
    }
    
    // Create order data
    const subtotal = cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
    const serviceFee = CONFIG.defaultServiceFee;
    const total = subtotal + serviceFee;
    
    const orderData = {
        customer_name: formData.get('customer_name'),
        mobile: formData.get('mobile'),
        facebook_name: formData.get('facebook_name'),
        delivery_method: deliveryMethod,
        shipping_type: deliveryMethod === 'shipping' ? formData.get('shipping_type') : null,
        governorate: deliveryMethod === 'shipping' && formData.get('shipping_type')?.startsWith('egypt_post') ? formData.get('governorate') : null,
        post_office_name: deliveryMethod === 'shipping' && formData.get('shipping_type')?.startsWith('egypt_post') ? formData.get('post_office') : null,
        postal_code: deliveryMethod === 'shipping' && formData.get('shipping_type')?.startsWith('egypt_post') ? formData.get('postal_code') : null,
        shipping_address: deliveryMethod === 'shipping' && formData.get('shipping_type') === 'courier' ? formData.get('shipping_address') : null,
        subtotal: subtotal,
        service_fee: serviceFee,
        total: total,
        notes: formData.get('notes'),
        status: 'pending',
        items: cartItems.map(item => ({
            product_id: item.id,
            product_title: item.title,
            product_author: item.author,
            price: item.price,
            quantity: item.quantity
        }))
    };
    
    // Show loading
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'جاري معالجة الطلب...';
    
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'تأكيد الطلب';
            return;
        }
        
        // Generate order number
        const orderNumber = 'ORD-' + Date.now();
        
        // Create order
        const { data: order, error } = await client
            .from('orders')
            .insert([{
                order_number: orderNumber,
                customer_name: orderData.customer_name,
                mobile: orderData.mobile,
                facebook_name: orderData.facebook_name,
                delivery_method: orderData.delivery_method,
                shipping_type: orderData.shipping_type,
                governorate: orderData.governorate,
                post_office_name: orderData.post_office_name,
                postal_code: orderData.postal_code,
                shipping_address: orderData.shipping_address,
                subtotal: orderData.subtotal,
                service_fee: orderData.service_fee,
                total: orderData.total,
                notes: orderData.notes,
                status: 'pending'
            }])
            .select()
            .single();
        
        if (error) {
            throw error;
        }
        
        // Create order items
        const orderItems = orderData.items.map(item => ({
            order_id: order.id,
            product_id: item.product_id,
            product_title: item.product_title,
            product_author: item.product_author,
            price: item.price,
            quantity: item.quantity
        }));
        
        const { error: itemsError } = await client
            .from('order_items')
            .insert(orderItems);
        
        if (itemsError) {
            throw itemsError;
        }
        
        // Decrease quantities in database for each item in the order
        for (const item of orderData.items) {
            await updateProductQuantity(item.product_id, -item.quantity);
        }
        
        // Clear cart
        cart.clear();
        storage.remove('checkout_cart');
        
        // Save order data for instant display on success page
        localStorage.setItem('last_order_data', JSON.stringify({
            order: {
                order_number: orderNumber,
                customer_name: orderData.customer_name,
                mobile: orderData.mobile,
                facebook_name: orderData.facebook_name,
                delivery_method: orderData.delivery_method,
                shipping_type: orderData.shipping_type,
                governorate: orderData.governorate,
                post_office_name: orderData.post_office_name,
                shipping_address: orderData.shipping_address,
                subtotal: orderData.subtotal,
                service_fee: orderData.service_fee,
                total: orderData.total,
                created_at: new Date().toISOString()
            },
            items: orderData.items.map(i => ({
                product_title: i.product_title,
                product_author: i.product_author,
                price: i.price,
                quantity: i.quantity
            }))
        }));
        
        // Show success message
        showAlert(`تم استلام طلبك بنجاح! رقم الطلب: ${orderNumber}`, 'success');
        
        // Redirect to success page
        setTimeout(() => {
            window.location.href = `order-success.html?order=${orderNumber}`;
        }, 2000);
        
    } catch (error) {
        console.error('Checkout error:', error);
        showAlert('حدث خطأ أثناء معالجة الطلب. يرجى المحاولة مرة أخرى.', 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = 'تأكيد الطلب';
    }
}

// Setup search
function setupSearch() {
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    
    const performSearch = debounce(() => {
        const searchTerm = searchInput.value.trim();
        if (searchTerm) {
            window.location.href = `search.html?q=${encodeURIComponent(searchTerm)}`;
        }
    }, 300);
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
    
    if (searchBtn) {
        searchBtn.addEventListener('click', performSearch);
    }
}
