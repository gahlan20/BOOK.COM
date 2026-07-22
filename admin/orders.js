// Admin Orders Management JavaScript

let currentOrders = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    const adminToken = localStorage.getItem('admin_token');
    if (!adminToken) {
        window.location.href = 'login.html';
        return;
    }
    
    // Clear any cached data
    currentOrders = [];
    
    // Update admin email
    const adminEmail = localStorage.getItem('admin_email');
    const emailElement = document.getElementById('admin-email');
    if (emailElement && adminEmail) {
        emailElement.textContent = adminEmail;
    }
    
    loadOrders();
});

// Load orders
async function loadOrders() {
    const container = document.getElementById('orders-table');
    if (!container) return;
    
    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading orders: Supabase not initialized');
            container.innerHTML = '<tr><td colspan="8" class="text-center">خطأ في الاتصال بقاعدة البيانات</td></tr>';
            return;
        }

        const { data, error } = await client
            .from('orders')
            .select('*, order_items(*)')
            .order('created_at', { ascending: false });

        if (error) throw error;

        if (!data || data.length === 0) {
            container.innerHTML = '<tr><td colspan="8" class="text-center">لا توجد طلبات لعرضها حالياً</td></tr>';
            currentOrders = [];
            return;
        }

        currentOrders = data.map(order => ({
            ...order,
            items: order.order_items || []
        }));

        container.innerHTML = currentOrders.map(order => createOrderRow(order)).join('');
    } catch (error) {
        console.error('Error loading orders:', error);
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
    
    const deliveryMethodText = {
        'pickup': 'استلام من المتجر',
        'shipping': 'شحن'
    }[order.delivery_method] || order.delivery_method;
    
    return `
        <tr>
            <td>${order.order_number}</td>
            <td>${order.customer_name}</td>
            <td>${order.mobile}</td>
            <td>${deliveryMethodText}</td>
            <td>${formatPrice(order.total)}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>${formatDate(order.created_at)}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewOrder('${order.id}')" title="عرض">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="showStatusModal('${order.id}')" title="تحديث الحالة">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="cancelOrder('${order.id}')" title="إلغاء">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// View order details
function viewOrder(orderId) {
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return;
    
    const modal = document.getElementById('order-modal');
    const container = document.getElementById('order-details');
    
    if (!modal || !container) return;
    
    const deliveryMethodText = {
        'pickup': 'استلام من المتجر',
        'shipping': 'شحن'
    }[order.delivery_method] || order.delivery_method;
    
    const shippingTypeText = {
        'egypt_post_ems': 'بريد مصر - EMS',
        'egypt_post_easybox': 'بريد مصر - Easy Box',
        'egypt_post_regular': 'بريد مصر - عادي',
        'courier': 'شركة شحن'
    }[order.shipping_type] || order.shipping_type;
    
    const itemsHtml = order.items.map(item => `
        <div class="order-item-card">
            <div class="order-item-card-header">
                <span class="item-title">${item.product_title}</span>
                <span class="item-qty">× ${item.quantity}</span>
            </div>
            <div class="order-item-card-body">
                <span class="item-author">${item.product_author || ''}</span>
                <span class="item-price">${formatPrice(item.price * item.quantity)}</span>
            </div>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="order-details-content">
            <div class="order-info-grid">
                <div class="info-item">
                    <label>رقم الطلب</label>
                    <span>${order.order_number}</span>
                </div>
                <div class="info-item">
                    <label>التاريخ</label>
                    <span>${formatDateTime(order.created_at)}</span>
                </div>
                <div class="info-item">
                    <label>العميل</label>
                    <span>${order.customer_name}</span>
                </div>
                <div class="info-item">
                    <label>الموبايل</label>
                    <span>${order.mobile}</span>
                </div>
                <div class="info-item">
                    <label>فيسبوك</label>
                    <span>${order.facebook_name}</span>
                </div>
                <div class="info-item">
                    <label>طريقة التوصيل</label>
                    <span>${deliveryMethodText}</span>
                </div>
                ${order.shipping_type ? `
                    <div class="info-item">
                        <label>نوع الشحن</label>
                        <span>${shippingTypeText}</span>
                    </div>
                ` : ''}
                ${order.shipping_address ? `
                    <div class="info-item full-width">
                        <label>عنوان الشحن</label>
                        <span>${order.shipping_address}</span>
                    </div>
                ` : ''}
                ${order.notes ? `
                    <div class="info-item full-width">
                        <label>ملاحظات</label>
                        <span>${order.notes}</span>
                    </div>
                ` : ''}
            </div>
            
            <h4>المنتجات</h4>
            <div class="order-items-list">
                ${itemsHtml}
            </div>
            
            <div class="order-totals">
                <div class="total-row">
                    <span>المجموع الفرعي</span>
                    <span>${formatPrice(order.subtotal)}</span>
                </div>
                <div class="total-row">
                    <span>رسوم الخدمة</span>
                    <span>${formatPrice(order.service_fee)}</span>
                </div>
                <div class="total-row final">
                    <span>الإجمالي</span>
                    <span>${formatPrice(order.total)}</span>
                </div>
            </div>
        </div>
    `;
    
    modal.classList.add('active');
}

// Close order modal
function closeOrderModal() {
    const modal = document.getElementById('order-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// Show status modal
function showStatusModal(orderId) {
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return;
    
    const modal = document.getElementById('status-modal');
    const statusSelect = document.getElementById('order-status');
    const orderIdInput = document.getElementById('status-order-id');
    
    if (!modal || !statusSelect || !orderIdInput) return;
    
    statusSelect.value = order.status;
    orderIdInput.value = orderId;
    
    modal.classList.add('active');
}

// Close status modal
function closeStatusModal() {
    const modal = document.getElementById('status-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// Update order status
async function updateOrderStatus() {
    const orderId = document.getElementById('status-order-id').value;
    const newStatus = document.getElementById('order-status').value;
    
    if (!orderId || !newStatus) {
        showAlert('يرجى اختيار الحالة الجديدة', 'warning');
        return;
    }
    
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        // If cancelling, restore product quantities
        if (newStatus === 'cancelled') {
            const { data: orderItems, error: itemsError } = await client
                .from('order_items')
                .select('product_id, quantity')
                .eq('order_id', orderId);
            
            if (itemsError) throw itemsError;
            
            if (orderItems && orderItems.length > 0) {
                for (const item of orderItems) {
                    // Restore quantity (+1 for each item) - works for both normal and single
                    await updateProductQuantity(item.product_id, item.quantity || 1);
                }
            }
        }
        
        const { error } = await client
            .from('orders')
            .update({ status: newStatus })
            .eq('id', orderId);
        
        if (error) throw error;
        
        const orderIndex = currentOrders.findIndex(o => o.id === orderId);
        if (orderIndex !== -1) {
            currentOrders[orderIndex].status = newStatus;
            loadOrders();
            showAlert('تم تحديث حالة الطلب بنجاح', 'success');
        }
        
        closeStatusModal();
    } catch (error) {
        console.error('Error updating order status:', error);
        showAlert('حدث خطأ أثناء تحديث حالة الطلب', 'error');
    }
}

// Cancel order
async function cancelOrder(orderId) {
    if (confirm('هل أنت متأكد من إلغاء هذا الطلب؟')) {
        try {
            const client = getSupabase();
            if (!client) {
                showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
                return;
            }
            
            // Get order items
            const { data: orderItems, error: itemsError } = await client
                .from('order_items')
                .select('product_id, quantity')
                .eq('order_id', orderId);
            
            if (itemsError) throw itemsError;
            
            // Update order status to cancelled
            const { error } = await client
                .from('orders')
                .update({ status: 'cancelled' })
                .eq('id', orderId);
            
            if (error) throw error;
            
            // Restore quantities for all products in this order
            if (orderItems && orderItems.length > 0) {
                for (const item of orderItems) {
                    await updateProductQuantity(item.product_id, item.quantity || 1);
                }
            }
            
            const orderIndex = currentOrders.findIndex(o => o.id === orderId);
            if (orderIndex !== -1) {
                currentOrders[orderIndex].status = 'cancelled';
                loadOrders();
                showAlert('تم إلغاء الطلب بنجاح', 'success');
            }
        } catch (error) {
            console.error('Error cancelling order:', error);
            showAlert('حدث خطأ أثناء إلغاء الطلب', 'error');
        }
    }
}

// Print order
function printOrder() {
    window.print();
}

// Filter orders
function filterOrders() {
    const statusFilter = document.getElementById('filter-status').value;
    const orderNumberFilter = document.getElementById('filter-order-number').value.toLowerCase();
    const customerFilter = document.getElementById('filter-customer').value.toLowerCase();
    
    let filtered = [...currentOrders];
    
    if (statusFilter) {
        filtered = filtered.filter(o => o.status === statusFilter);
    }
    
    if (orderNumberFilter) {
        filtered = filtered.filter(o => o.order_number.toLowerCase().includes(orderNumberFilter));
    }
    
    if (customerFilter) {
        filtered = filtered.filter(o => o.customer_name.toLowerCase().includes(customerFilter));
    }
    
    const container = document.getElementById('orders-table');
    container.innerHTML = filtered.map(order => createOrderRow(order)).join('');
}

// Logout
function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_email');
        window.location.href = 'login.html';
    }
}

// Clear cache
function clearCache() {
    if (confirm('هل أنت متأكد من مسح البيانات المخزنة مؤقتاً؟')) {
        currentOrders = [];
        localStorage.clear();
        sessionStorage.clear();
        loadOrders();
        showAlert('تم مسح البيانات المخزنة بنجاح', 'success');
    }
}

// Add CSS for order details
const style = document.createElement('style');
style.textContent = `
    .order-details-content {
        padding: 10px 0;
    }
    
    .order-info-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 15px;
        margin-bottom: 30px;
    }
    
    .info-item {
        display: flex;
        flex-direction: column;
        gap: 5px;
    }
    
    .info-item.full-width {
        grid-column: 1 / -1;
    }
    
    .info-item label {
        font-weight: 600;
        color: var(--text-light);
        font-size: 14px;
    }
    
    .info-item span {
        color: var(--primary-color);
        font-size: 16px;
        word-break: break-word;
    }
    
    .order-details-content h4 {
        font-size: 18px;
        margin-bottom: 15px;
        color: var(--primary-color);
    }
    
    /* Order Items Cards */
    .order-items-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 20px;
    }
    
    .order-item-card {
        background: var(--light-color);
        border-radius: 8px;
        padding: 15px;
        border: 1px solid var(--border-color);
    }
    
    .order-item-card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
        gap: 10px;
    }
    
    .order-item-card-header .item-title {
        font-weight: 600;
        color: var(--primary-color);
        font-size: 15px;
        flex: 1;
    }
    
    .order-item-card-header .item-qty {
        background: var(--accent-color);
        color: white;
        padding: 3px 10px;
        border-radius: 20px;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
    }
    
    .order-item-card-body {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
    }
    
    .order-item-card-body .item-author {
        color: var(--text-light);
        font-size: 13px;
    }
    
    .order-item-card-body .item-price {
        font-weight: bold;
        color: var(--secondary-color);
        font-size: 16px;
        white-space: nowrap;
    }
    
    .order-totals {
        margin-top: 20px;
        padding-top: 20px;
        border-top: 2px solid var(--border-color);
    }
    
    .total-row {
        display: flex;
        justify-content: space-between;
        padding: 10px 0;
        font-size: 16px;
    }
    
    .total-row.final {
        font-size: 20px;
        font-weight: bold;
        color: var(--secondary-color);
        border-top: 1px solid var(--border-color);
        margin-top: 10px;
        padding-top: 15px;
    }
    
    /* Responsive Modal for Order Details */
    @media (max-width: 767px) {
        .order-info-grid {
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 20px;
        }
        
        .info-item label {
            font-size: 12px;
        }
        
        .info-item span {
            font-size: 14px;
        }
        
        .order-item-card {
            padding: 12px;
        }
        
        .order-item-card-header .item-title {
            font-size: 14px;
        }
        
        .order-item-card-body .item-price {
            font-size: 14px;
        }
    }
    
    @media (max-width: 480px) {
        .order-info-grid {
            grid-template-columns: 1fr;
            gap: 10px;
        }
        
        .order-item-card {
            padding: 10px;
        }
        
        .order-item-card-header {
            flex-direction: row;
        }
        
        .order-item-card-header .item-title {
            font-size: 13px;
        }
        
        .order-item-card-body .item-author {
            font-size: 12px;
        }
        
        .order-item-card-body .item-price {
            font-size: 13px;
        }
        
        .total-row {
            font-size: 14px;
            padding: 8px 0;
        }
        
        .total-row.final {
            font-size: 17px;
        }
    }
    
    @media print {
        .admin-sidebar,
        .admin-header,
        .modal-footer {
            display: none !important;
        }
        
        .modal-content {
            box-shadow: none;
            max-width: 100% !important;
        }
        
        .modal {
            position: static;
            background: white;
        }
    }
`;
document.head.appendChild(style);
