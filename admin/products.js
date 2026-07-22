// Admin Products Management JavaScript

let uploadedImages = [];
let currentProducts = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    const adminToken = localStorage.getItem('admin_token');
    if (!adminToken) {
        window.location.href = 'login.html';
        return;
    }
    
    // Clear any cached data
    currentProducts = [];
    uploadedImages = [];
    
    // Update admin email
    const adminEmail = localStorage.getItem('admin_email');
    const emailElement = document.getElementById('admin-email');
    if (emailElement && adminEmail) {
        emailElement.textContent = adminEmail;
    }
    
    loadCategories();
    loadProducts();
});

// Load categories
async function loadCategories() {
    const categorySelect = document.getElementById('product-category');
    const filterCategory = document.getElementById('filter-category');
    
    if (!categorySelect || !filterCategory) return;
    
    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading categories: Supabase not initialized');
            return;
        }
        
        const { data, error } = await client
            .from('categories')
            .select('*');
        
        if (error) {
            console.error('Error loading categories:', error);
            return;
        }
        
        if (data && data.length > 0) {
            data.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                categorySelect.appendChild(option);
                
                const filterOption = option.cloneNode(true);
                filterCategory.appendChild(filterOption);
            });
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Load products
async function loadProducts() {
    const container = document.getElementById('products-table');
    if (!container) return;
    
    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading products: Supabase not initialized');
            container.innerHTML = '<tr><td colspan="8" class="text-center">خطأ في الاتصال بقاعدة البيانات</td></tr>';
            return;
        }
        
        // Build query - by default hide reserved single copies (available=false + type=single)
        let query = client
            .from('products')
            .select('*, categories(name)');
        
        const statusFilter = document.getElementById('filter-status').value;
        if (statusFilter === 'reserved') {
            // Show only reserved single copies
            query = query.eq('type', 'single').eq('available', false);
        } else if (statusFilter !== 'all') {
            // Default: hide unavailable single copies, but show everything else
            // We'll filter in JS below
        }
        
        const { data, error } = await query;
        
        if (error) {
            console.error('Error loading products:', error);
            container.innerHTML = '<tr><td colspan="8" class="text-center">حدث خطأ أثناء تحميل المنتجات</td></tr>';
            return;
        }
        
        let products = data || [];
        
        // Default filter: hide reserved single copies (available=false + type=single)
        if (!statusFilter || statusFilter === 'available') {
            // Show only available single copies and all normal products
            products = products.filter(p => {
                if (p.type === 'single') return p.available === true;
                return true;
            });
        }
        
        currentProducts = products;
        container.innerHTML = currentProducts.map(product => createProductRow(product)).join('');
        
    } catch (error) {
        console.error('Error loading products:', error);
        container.innerHTML = '<tr><td colspan="8" class="text-center">حدث خطأ أثناء تحميل المنتجات</td></tr>';
    }
}

// Create product row
function createProductRow(product) {
    const mainImage = product.images && product.images.length > 0 ? product.images[0] : generateThumbnailPlaceholder(product.title || 'Book');
    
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
            <td>${product.author}</td>
            <td>${formatPrice(product.price)}</td>
            <td>${typeText}</td>
            <td>${product.type === 'normal' ? product.quantity : '-'}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn view" onclick="viewProduct(${productIdStr})" title="عرض">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn edit" onclick="editProduct(${productIdStr})" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteProduct(${productIdStr})" title="حذف">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// Show product form
function showProductForm(productId = null) {
    const modal = document.getElementById('product-modal');
    const modalTitle = document.getElementById('modal-title');
    const form = document.getElementById('product-form');
    
    if (!modal) return;
    
    // Reset form
    form.reset();
    uploadedImages = [];
    document.getElementById('image-preview').innerHTML = '';
    document.getElementById('product-id').value = '';
    
    if (productId) {
        // Edit mode
        const product = currentProducts.find(p => p.id === productId);
        if (product) {
            modalTitle.textContent = 'تعديل المنتج';
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-title').value = product.title_ar || product.title || '';
            document.getElementById('product-title-en').value = product.title_en || '';
            document.getElementById('product-author').value = product.author_ar || product.author || '';
            document.getElementById('product-author-en').value = product.author_en || '';
            document.getElementById('product-category').value = product.category_id;
            document.getElementById('product-type').value = product.type;
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-quantity').value = product.quantity || 0;
            document.getElementById('product-description').value = product.description_ar || product.description || '';
            document.getElementById('product-description-en').value = product.description_en || '';
            document.getElementById('product-featured').checked = product.featured;
            document.getElementById('product-visible').checked = product.visible;
            
            // Load images
            if (product.images && product.images.length > 0) {
                uploadedImages = [...product.images];
                renderImagePreview();
            }
            
            toggleProductTypeFields();
        }
    } else {
        // Add mode
        modalTitle.textContent = 'إضافة منتج جديد';
        toggleProductTypeFields();
    }
    
    modal.classList.add('active');
}

// Close product modal
function closeProductModal() {
    const modal = document.getElementById('product-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// Toggle product type fields
function toggleProductTypeFields() {
    const productType = document.getElementById('product-type').value;
    const quantityGroup = document.getElementById('quantity-group');
    const quantityInput = document.getElementById('product-quantity');
    
    if (productType === 'normal') {
        quantityGroup.style.display = 'block';
        quantityInput.required = true;
    } else {
        quantityGroup.style.display = 'none';
        quantityInput.required = false;
        quantityInput.value = 0;
    }
}

// Handle image upload
function handleImageUpload(event) {
    const files = event.target.files;
    
    if (!files || files.length === 0) return;
    
    Array.from(files).forEach(file => {
        if (file.size > CONFIG.maxImageSize) {
            showAlert('حجم الصورة كبير جداً. الحد الأقصى 5MB', 'error');
            return;
        }
        
        if (!CONFIG.allowedImageTypes.includes(file.type)) {
            showAlert('نوع الصورة غير مدعوم', 'error');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            uploadedImages.push(e.target.result);
            renderImagePreview();
        };
        reader.readAsDataURL(file);
    });
}

// Render image preview
function renderImagePreview() {
    const container = document.getElementById('image-preview');
    if (!container) return;
    
    container.innerHTML = uploadedImages.map((img, index) => `
        <div class="preview-item">
            <img src="${img}" alt="Preview">
            <button type="button" onclick="removeImage(${index})">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `).join('');
}

// Remove image
function removeImage(index) {
    uploadedImages.splice(index, 1);
    renderImagePreview();
}

// Save product
async function saveProduct() {
    const form = document.getElementById('product-form');
    
    if (!validateForm(form)) {
        showAlert('يرجى ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
    
    const productId = document.getElementById('product-id').value;
    const productType = document.getElementById('product-type').value;
    
    const productData = {
        title: document.getElementById('product-title').value,
        title_ar: document.getElementById('product-title').value,
        title_en: document.getElementById('product-title-en').value || null,
        author: document.getElementById('product-author').value,
        author_ar: document.getElementById('product-author').value,
        author_en: document.getElementById('product-author-en').value || null,
        category_id: document.getElementById('product-category').value,
        type: productType,
        price: parseFloat(document.getElementById('product-price').value),
        description: document.getElementById('product-description').value,
        description_ar: document.getElementById('product-description').value || null,
        description_en: document.getElementById('product-description-en').value || null,
        images: uploadedImages,
        featured: document.getElementById('product-featured').checked,
        visible: document.getElementById('product-visible').checked,
        available: true
    };
    
    if (productType === 'normal') {
        productData.quantity = parseInt(document.getElementById('product-quantity').value);
    } else {
        productData.quantity = 0;
    }
    
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        if (productId) {
            // Update existing product
            const { error } = await client
                .from('products')
                .update(productData)
                .eq('id', productId);
            
            if (error) throw error;
            showAlert('تم تحديث المنتج بنجاح', 'success');
        } else {
            // Add new product
            const { error } = await client
                .from('products')
                .insert([productData]);
            
            if (error) throw error;
            showAlert('تم إضافة المنتج بنجاح', 'success');
        }
        
        closeProductModal();
        loadProducts();
        
    } catch (error) {
        console.error('Error saving product:', error);
        showAlert('حدث خطأ أثناء حفظ المنتج', 'error');
    }
}

// View product
function viewProduct(productId) {
    window.location.href = `../product.html?id=${productId}`;
}

// Edit product
function editProduct(productId) {
    showProductForm(productId);
}

// Delete product
async function deleteProduct(productId) {
    if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
        try {
            const client = getSupabase();
            if (!client) {
                showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
                return;
            }
            
            const { error } = await client
                .from('products')
                .delete()
                .eq('id', productId);
            
            if (error) throw error;
            showAlert('تم حذف المنتج بنجاح', 'success');
            loadProducts();
        } catch (error) {
            console.error('Error deleting product:', error);
            showAlert('حدث خطأ أثناء حذف المنتج', 'error');
        }
    }
}

// Filter products
function filterProducts() {
    const statusFilter = document.getElementById('filter-status').value;
    
    // When status filter is 'reserved' or 'all', we need to reload products
    // because the default loadProducts() hides reserved single copies.
    // For other filters (available, unavailable, or empty), reload too.
    loadProducts();
}

// Logout
function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_email');
        window.location.href = 'login.html';
    }
}

// Add CSS for section header
const style = document.createElement('style');
style.textContent = `
    .section-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 20px;
    }
    
    .section-header h2 {
        margin: 0;
    }
    
    .text-center {
        text-align: center;
    }
`;
document.head.appendChild(style);
