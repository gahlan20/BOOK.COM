// Admin Dashboard JavaScript

document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    const adminToken = localStorage.getItem('admin_token');
    if (!adminToken) {
        window.location.href = 'login.html';
        return;
    }
    
    // Update admin email
    const adminEmail = localStorage.getItem('admin_email');
    const emailElement = document.getElementById('admin-email');
    if (emailElement && adminEmail) {
        emailElement.textContent = adminEmail;
    }
    
    loadStatistics();
    loadRecentOrders();
    loadRecentProducts();
});

// Load statistics
async function loadStatistics() {
    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading statistics: Supabase not initialized');
            return;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const [{ data: ordersData, error: ordersError }, { data: productsData, error: productsError }] = await Promise.all([
            client.from('orders').select('total, service_fee, created_at, status'),
            client.from('products').select('id')
        ]);

        if (ordersError) throw ordersError;
        if (productsError) throw productsError;

        // Orders today
        const todayOrders = ordersData ? ordersData.filter(order => new Date(order.created_at) >= today) : [];
        const ordersToday = todayOrders.length;
        
        // Total orders (non-cancelled)
        const validOrders = ordersData ? ordersData.filter(o => o.status !== 'cancelled') : [];
        const totalOrders = validOrders.length;
        
        // Total sales (sum of total - service_fee for non-cancelled orders)
        const totalSales = validOrders.reduce((sum, order) => {
            return sum + Number(order.total || 0);
        }, 0);
        
        // Total service fees (sum of service_fee for non-cancelled orders)
        const totalServiceFees = validOrders.reduce((sum, order) => {
            return sum + Number(order.service_fee || 0);
        }, 0);

        const totalProducts = productsData ? productsData.length : 0;

        animateValue('orders-today', 0, ordersToday, 1000);
        animateValue('total-orders', 0, totalOrders, 1000);
        animateValue('total-sales', 0, totalSales, 1000, ' ج.م');
        animateValue('total-service-fees', 0, totalServiceFees, 1000, ' ج.م');
        animateValue('total-products', 0, totalProducts, 1000);
    } catch (error) {
        console.error('Error loading statistics:', error);
        animateValue('orders-today', 0, 0, 0);
        animateValue('total-orders', 0, 0, 0);
        animateValue('total-sales', 0, 0, 0, ' ج.م');
        animateValue('total-service-fees', 0, 0, 0, ' ج.م');
        animateValue('total-products', 0, 0, 0);
    }
}

// Collect service fees - تصفر إجمالي رسوم الخدمة
function collectServiceFees() {
    const totalElement = document.getElementById('total-service-fees');
    const currentTotal = parseFloat(totalElement.textContent.replace(/[^0-9.-]/g, '')) || 0;
    
    if (currentTotal <= 0) {
        showAlert('لا توجد رسوم خدمة لتحصيلها', 'warning');
        return;
    }
    
    // تصفير إجمالي رسوم الخدمة
    animateValue('total-service-fees', currentTotal, 0, 500, ' ج.م');
    
    // Show success
    const resultDiv = document.getElementById('collect-result');
    resultDiv.style.display = 'block';
    resultDiv.innerHTML = `<div class="alert alert-success">تم تحصيل <strong>${formatPrice(currentTotal)}</strong> بنجاح!</div>`;
    
    showAlert(`تم تحصيل ${formatPrice(currentTotal)}`, 'success');
    
    setTimeout(() => {
        resultDiv.style.display = 'none';
    }, 5000);
}

// Load recent orders
async function loadRecentOrders() {
    const container = document.getElementById('recent-orders');
    if (!container) return;

    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading recent orders: Supabase not initialized');
            container.innerHTML = '<tr><td colspan="8" class="text-center">خطأ في الاتصال بقاعدة البيانات</td></tr>';
            return;
        }

        const { data, error } = await client
            .from('orders')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(10);

        if (error) throw error;

        if (!data || data.length === 0) {
            container.innerHTML = '<tr><td colspan="8" class="text-center">لا توجد طلبات لعرضها</td></tr>';
            return;
        }

        container.innerHTML = data.map(order => createOrderRow(order)).join('');
    } catch (error) {
        console.error('Error loading recent orders:', error);
        container.innerHTML = '<tr><td colspan="8" class="text-center">حدث خطأ أثناء تحميل الطلبات</td></tr>';
    }
}

// Create order row
function createOrderRow(order) {
    const statusClass = `status-${order.status}`;
    const statusText = {
        'pending': 'قيد الانتظار',
        'confirmed': 'مؤكد',
        'shipping': 'قيد الشحن',
        'delivered': 'تم التوصيل',
        'cancelled': 'ملغي',
        'completed': 'مكتمل'
    }[order.status] || order.status;

    const salesAmount = Number(order.total || 0);
    const serviceFee = Number(order.service_fee || 0);
    
    // Check if this order's fee was already collected
    const collectedFeeStr = localStorage.getItem('collected_service_fees') || '0';
    const collectedFee = parseFloat(collectedFeeStr);
    
    return `
        <tr>
            <td>${order.order_number}</td>
            <td>${order.customer_name}</td>
            <td>${formatPrice(salesAmount)}</td>
            <td>${formatPrice(serviceFee)}</td>
            <td><span class="status-badge ${collectedFee > 0 ? 'status-delivered' : 'status-pending'}">${collectedFee > 0 ? 'تم' : 'لم يتم'}</span></td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>${formatDate(order.created_at)}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewOrder('${order.order_number}')" title="عرض">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// Load recent products
async function loadRecentProducts() {
    const container = document.getElementById('recent-products');
    if (!container) return;

    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading recent products: Supabase not initialized');
            container.innerHTML = '<tr><td colspan="6" class="text-center">خطأ في الاتصال بقاعدة البيانات</td></tr>';
            return;
        }

        const { data, error } = await client
            .from('products')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5);

        if (error) throw error;

        if (!data || data.length === 0) {
            container.innerHTML = '<tr><td colspan="6" class="text-center">لا توجد منتجات لعرضها</td></tr>';
            return;
        }

        container.innerHTML = data.map(product => createProductRow(product)).join('');
    } catch (error) {
        console.error('Error loading recent products:', error);
        container.innerHTML = '<tr><td colspan="6" class="text-center">حدث خطأ أثناء تحميل المنتجات</td></tr>';
    }
}

// Create product row
function createProductRow(product) {
    const mainImage = product.images && product.images.length > 0
        ? product.images[0]
        : generateThumbnailPlaceholder(product.title || 'Book');

    const typeText = {
        'normal': 'عادي',
        'single': 'نسخة واحدة'
    }[product.type] || product.type;

    const statusText = product.available ? 'متاح' : 'غير متاح';
    const statusClass = product.available ? 'status-delivered' : 'status-cancelled';
    const productIdStr = `'${product.id}'`;

    return `
        <tr>
            <td><img src="${mainImage}" alt="${product.title}"></td>
            <td>${product.title}</td>
            <td>${formatPrice(product.price)}</td>
            <td>${typeText}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewProduct(${productIdStr})" title="عرض">
                        <i class="fas fa-eye"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// Animate value
function animateValue(elementId, start, end, duration, suffix = '') {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (typeof end !== 'number' || !Number.isFinite(end)) {
        element.textContent = '0' + suffix;
        return;
    }

    if (start === end || duration <= 0) {
        element.textContent = end + suffix;
        return;
    }

    const range = end - start;
    const increment = end > start ? 1 : -1;
    const stepTime = Math.max(10, Math.abs(Math.floor(duration / range)));
    let current = start;

    element.textContent = current + suffix;

    const timer = setInterval(() => {
        current += increment;
        element.textContent = current + suffix;

        if (current === end) {
            clearInterval(timer);
        }
    }, stepTime);
}

// View order
function viewOrder(orderNumber) {
    window.location.href = `orders.html?order=${orderNumber}`;
}

// View product
function viewProduct(productId) {
    window.location.href = `products.html?id=${productId}`;
}

// Logout
function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_email');
        window.location.href = 'login.html';
    }
}