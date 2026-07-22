// Configuration
const CONFIG = {
    // Supabase Configuration
    supabase: {
        url: 'https://meahwauaoabmjkkszgje.supabase.co',
        anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1lYWh3YXVhb2FibWpra3N6Z2plIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQxNTQ1MDAsImV4cCI6MjA5OTczMDUwMH0.WC2Nne2cG3hIiHJdEBv0DXco0XHx-VICs6gFsQ575m0'
    },
    
    // Website Settings
    currency: 'EGP',
    language: 'ar',
    defaultServiceFee: 5,
    
    // Pagination
    productsPerPage: 12,
    
    // Image Settings
    maxImageSize: 5 * 1024 * 1024, // 5MB
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp'],
    
    // Storage
    storageBucket: 'product-images',
    
    // Cache Duration (in milliseconds)
    cacheDuration: 5 * 60 * 1000, // 5 minutes
};

// Get Supabase credentials from environment or config
function getSupabaseConfig() {
    // Check for environment variables first
    const supabaseUrl = localStorage.getItem('supabase_url') || CONFIG.supabase.url;
    const supabaseKey = localStorage.getItem('supabase_key') || CONFIG.supabase.anonKey;
    
    return {
        url: supabaseUrl,
        key: supabaseKey
    };
}
