// Supabase Client Initialization
let client = null;

// Initialize Supabase
function initSupabase() {
    const config = getSupabaseConfig();
    
    if (!config.url || !config.key || config.url === 'YOUR_SUPABASE_URL') {
        console.error('Supabase not configured. Please set your credentials in config.js or localStorage.');
        return null;
    }
    
    try {
        // Check if supabase is already loaded
        if (typeof window.supabase !== 'undefined') {
            client = window.supabase.createClient(config.url, config.key);
            console.log('Supabase initialized successfully');
            return client;
        }
        
        console.error('Supabase SDK not loaded. Please add the script tag to your HTML.');
        return null;
    } catch (error) {
        console.error('Error initializing Supabase:', error);
        return null;
    }
}

// Get Supabase instance
function getSupabase() {
    if (!client) {
        return initSupabase();
    }
    return client;
}

// Database Operations
const db = {
    // Products
    async getProducts(filters = {}) {
        const client = getSupabase();
        if (!client) return { data: [], error: 'Supabase not initialized' };
        
        let query = client.from('products').select('*');
        
        if (filters.type) {
            query = query.eq('type', filters.type);
        } else {
            query = query.neq('type', 'auction');
        }
        
        if (filters.category) {
            query = query.eq('category_id', filters.category);
        }
        
        if (filters.featured) {
            query = query.eq('featured', true);
        }
        
        if (filters.available !== undefined) {
            query = query.eq('available', filters.available);
        } else {
            query = query.eq('available', true);
        }
        
        if (filters.minPrice) {
            query = query.gte('price', filters.minPrice);
        }
        
        if (filters.maxPrice) {
            query = query.lte('price', filters.maxPrice);
        }
        
        query = query.eq('visible', true).order('created_at', { ascending: false });
        
        if (filters.limit) {
            query = query.limit(filters.limit);
        }
        
        if (filters.offset) {
            query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
        }
        
        const { data, error } = await query;
        return { data, error };
    },
    
    async getProductById(id) {
        const client = getSupabase();
        if (!client) return { data: null, error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('products')
            .select('*, categories(*)')
            .eq('id', id)
            .single();
        
        return { data, error };
    },
    
    async searchProducts(searchTerm) {
        const client = getSupabase();
        if (!client) return { data: [], error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('products')
            .select('*')
            .or(`title.ilike.%${searchTerm}%,author.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
            .eq('visible', true)
            .neq('type', 'auction')
            .eq('available', true)
            .order('created_at', { ascending: false });
        
        return { data, error };
    },
    
    // Categories
    async getCategories() {
        const client = getSupabase();
        if (!client) return { data: [], error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('categories')
            .select('*')
            .eq('visible', true)
            .order('name');
        
        return { data, error };
    },
    
    async getCategoryById(id) {
        const client = getSupabase();
        if (!client) return { data: null, error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('categories')
            .select('*')
            .eq('id', id)
            .single();
        
        return { data, error };
    },
    
    // Orders
    async createOrder(orderData) {
        const client = getSupabase();
        if (!client) return { data: null, error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('orders')
            .insert([orderData])
            .select()
            .single();
        
        return { data, error };
    },
    
    async getOrderById(id) {
        const client = getSupabase();
        if (!client) return { data: null, error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('orders')
            .select('*, order_items(*)')
            .eq('id', id)
            .single();
        
        return { data, error };
    },
    
    // Settings
    async getSettings() {
        const client = getSupabase();
        if (!client) return { data: null, error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .from('settings')
            .select('*')
            .limit(1);
        
        if (error) return { data: null, error };
        
        return { data: data && data.length > 0 ? data[0] : null, error: null };
    },
    
    // Images
    async uploadImage(file, path) {
        const client = getSupabase();
        if (!client) return { data: null, error: 'Supabase not initialized' };
        
        const { data, error } = await client
            .storage
            .from(CONFIG.storageBucket)
            .upload(path, file);
        
        return { data, error };
    },
    
    async getPublicUrl(path) {
        const client = getSupabase();
        if (!client) return { url: null, error: 'Supabase not initialized' };
        
        const { data } = client
            .storage
            .from(CONFIG.storageBucket)
            .getPublicUrl(path);
        
        return { url: data ? data.publicUrl : null, error: null };
    }
};

// Initialize immediately (not on DOMContentLoaded)
initSupabase();
