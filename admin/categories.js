// Admin Categories Management JavaScript

let currentCategories = [];

document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    const adminToken = localStorage.getItem('admin_token');
    if (!adminToken) {
        window.location.href = 'login.html';
        return;
    }
    
    // Clear any cached data
    currentCategories = [];
    
    // Update admin email
    const adminEmail = localStorage.getItem('admin_email');
    const emailElement = document.getElementById('admin-email');
    if (emailElement && adminEmail) {
        emailElement.textContent = adminEmail;
    }
    
    loadCategories();
});

// Load categories
async function loadCategories() {
    const container = document.getElementById('categories-table');
    if (!container) return;
    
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
            container.innerHTML = '<tr><td colspan="5" class="text-center">حدث خطأ أثناء تحميل التصنيفات</td></tr>';
            return;
        }
        
        currentCategories = data || [];
        container.innerHTML = currentCategories.map(category => createCategoryRow(category)).join('');
        
    } catch (error) {
        console.error('Error loading categories:', error);
        container.innerHTML = '<tr><td colspan="5" class="text-center">حدث خطأ أثناء تحميل التصنيفات</td></tr>';
    }
}

// Create category row
function createCategoryRow(category) {
    const statusText = category.visible ? 'ظاهر' : 'مخفي';
    const statusClass = category.visible ? 'status-delivered' : 'status-cancelled';
    
    return `
        <tr>
            <td>${category.name}</td>
            <td>${category.description || '-'}</td>
            <td>${category.product_count || 0}</td>
            <td><span class="status-badge ${statusClass}">${statusText}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit" onclick="editCategory('${category.id}')" title="تعديل">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete" onclick="deleteCategory('${category.id}')" title="حذف">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `;
}

// Show category form
function showCategoryForm(categoryId = null) {
    const modal = document.getElementById('category-modal');
    const modalTitle = document.getElementById('modal-title');
    const form = document.getElementById('category-form');
    
    if (!modal) return;
    
    // Reset form
    form.reset();
    document.getElementById('category-id').value = '';
    
    if (categoryId) {
        // Edit mode
        const category = currentCategories.find(c => c.id === categoryId);
        if (category) {
            modalTitle.textContent = 'تعديل التصنيف';
            document.getElementById('category-id').value = category.id;
            document.getElementById('category-name').value = category.name_ar || category.name || '';
            document.getElementById('category-name-en').value = category.name_en || '';
            document.getElementById('category-description').value = category.description_ar || category.description || '';
            document.getElementById('category-description-en').value = category.description_en || '';
            document.getElementById('category-visible').checked = category.visible;
        }
    } else {
        // Add mode
        modalTitle.textContent = 'إضافة تصنيف جديد';
    }
    
    modal.classList.add('active');
}

// Close category modal
function closeCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// Save category
async function saveCategory() {
    const form = document.getElementById('category-form');
    
    if (!validateForm(form)) {
        showAlert('يرجى ملء جميع الحقول المطلوبة', 'warning');
        return;
    }
    
    const categoryId = document.getElementById('category-id').value;
    
    const categoryData = {
        name: document.getElementById('category-name').value,
        name_ar: document.getElementById('category-name').value,
        name_en: document.getElementById('category-name-en').value || null,
        description: document.getElementById('category-description').value,
        description_ar: document.getElementById('category-description').value || null,
        description_en: document.getElementById('category-description-en').value || null,
        visible: document.getElementById('category-visible').checked
    };
    
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        if (categoryId) {
            // Update existing category
            const { error } = await client
                .from('categories')
                .update(categoryData)
                .eq('id', categoryId);
            
            if (error) throw error;
            showAlert('تم تحديث التصنيف بنجاح', 'success');
        } else {
            // Add new category
            const { error } = await client
                .from('categories')
                .insert([categoryData]);
            
            if (error) throw error;
            showAlert('تم إضافة التصنيف بنجاح', 'success');
        }
        
        closeCategoryModal();
        loadCategories();
        
    } catch (error) {
        console.error('Error saving category:', error);
        showAlert('حدث خطأ أثناء حفظ التصنيف', 'error');
    }
}

// Edit category
function editCategory(categoryId) {
    showCategoryForm(categoryId);
}

// Delete category
async function deleteCategory(categoryId) {
    const category = currentCategories.find(c => c.id === categoryId);
    if (!category) return;
    
    if (category.product_count > 0) {
        showAlert('لا يمكن حذف تصنيف يحتوي على منتجات', 'error');
        return;
    }
    
    if (confirm('هل أنت متأكد من حذف هذا التصنيف؟')) {
        try {
            const client = getSupabase();
            if (!client) {
                showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
                return;
            }
            
            const { error } = await client
                .from('categories')
                .delete()
                .eq('id', categoryId);
            
            if (error) throw error;
            showAlert('تم حذف التصنيف بنجاح', 'success');
            loadCategories();
        } catch (error) {
            console.error('Error deleting category:', error);
            showAlert('حدث خطأ أثناء حذف التصنيف', 'error');
        }
    }
}

// Logout
function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_email');
        window.location.href = 'login.html';
    }
}
