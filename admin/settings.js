// Admin Settings Management JavaScript

let uploadedLogo = null;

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
    
    loadSettings();
});

// Load settings
async function loadSettings() {
    try {
        const client = getSupabase();
        if (!client) {
            console.error('Error loading settings: Supabase not initialized');
            return;
        }
        
        const { data, error } = await client
            .from('settings')
            .select('*')
            .single();
        
        if (error) {
            console.error('Error loading settings:', error);
            return;
        }
        
        if (data) {
            // Website settings
            document.getElementById('site-name').value = data.site_name || 'مكتبتي';
            document.getElementById('currency').value = data.currency || 'EGP';
            document.getElementById('about-text').value = data.about_text || '';
            document.getElementById('contact-email').value = data.contact_email || '';
            document.getElementById('contact-phone').value = data.contact_phone || '';
            
            // Social settings
            document.getElementById('facebook-url').value = data.facebook_url || '';
            document.getElementById('instagram-url').value = data.instagram_url || '';
            document.getElementById('twitter-url').value = data.twitter_url || '';
            
            // Shipping settings
            document.getElementById('pickup-message').value = data.pickup_message || '';
            document.getElementById('enable-egypt-post').checked = data.enable_egypt_post !== false;
            document.getElementById('enable-courier').checked = data.enable_courier !== false;
            
            // Service fee
            document.getElementById('service-fee').value = data.service_fee || 5;
            
            // Logo
            if (data.logo) {
                uploadedLogo = data.logo;
                renderLogoPreview(data.logo);
            }
        }
        
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Handle logo upload
function handleLogoUpload(event) {
    const file = event.target.files[0];
    
    if (!file) return;
    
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
        uploadedLogo = e.target.result;
        renderLogoPreview(uploadedLogo);
    };
    reader.readAsDataURL(file);
}

// Render logo preview
function renderLogoPreview(src) {
    const container = document.getElementById('logo-preview');
    if (!container) return;
    
    container.innerHTML = `
        <div class="preview-item">
            <img src="${src}" alt="Logo Preview" style="max-width: 200px; max-height: 100px;">
            <button type="button" onclick="removeLogo()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
}

// Remove logo
function removeLogo() {
    uploadedLogo = null;
    document.getElementById('logo-preview').innerHTML = '';
    document.getElementById('logo-upload').value = '';
}

// Save all settings
async function saveAllSettings() {
    const settingsData = {
        // Website settings
        site_name: document.getElementById('site-name').value,
        currency: document.getElementById('currency').value,
        about_text: document.getElementById('about-text').value,
        contact_email: document.getElementById('contact-email').value,
        contact_phone: document.getElementById('contact-phone').value,
        
        // Social settings
        facebook_url: document.getElementById('facebook-url').value,
        instagram_url: document.getElementById('instagram-url').value,
        twitter_url: document.getElementById('twitter-url').value,
        
        // Shipping settings
        pickup_message: document.getElementById('pickup-message').value,
        enable_egypt_post: document.getElementById('enable-egypt-post').checked,
        enable_courier: document.getElementById('enable-courier').checked,
        
        // Service fee
        service_fee: parseFloat(document.getElementById('service-fee').value),
        
        // Logo
        logo: uploadedLogo
    };
    
    // Validate required fields
    if (!settingsData.site_name) {
        showAlert('يرجى إدخال اسم الموقع', 'warning');
        return;
    }
    
    if (!settingsData.service_fee || settingsData.service_fee < 0) {
        showAlert('يرجى إدخال رسوم خدمة صحيحة', 'warning');
        return;
    }
    
    try {
        const client = getSupabase();
        if (!client) {
            showAlert('خطأ في الاتصال بقاعدة البيانات', 'error');
            return;
        }
        
        // Check if settings record exists
        const { data: existingSettings } = await client
            .from('settings')
            .select('id')
            .limit(1);
        
        const existingRecord = existingSettings && existingSettings.length > 0 ? existingSettings[0] : null;
        
        if (existingRecord) {
            // Update existing settings
            const { error } = await client
                .from('settings')
                .update(settingsData)
                .eq('id', existingRecord.id);
            
            if (error) throw error;
        } else {
            // Insert new settings
            const { error } = await client
                .from('settings')
                .insert([settingsData]);
            
            if (error) throw error;
        }
        
        showAlert('تم حفظ الإعدادات بنجاح', 'success');
        
        // Update config
        CONFIG.defaultServiceFee = settingsData.service_fee;
        
    } catch (error) {
        console.error('Error saving settings:', error);
        showAlert('حدث خطأ أثناء حفظ الإعدادات', 'error');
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
