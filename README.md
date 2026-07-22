# مكتبتي - Arabic Online Bookstore

A modern Arabic online book marketplace built with HTML5, CSS3, Vanilla JavaScript, and Supabase.

## Features

### Customer Features
- **Home Page**: Featured books, new arrivals, categories, search, and filters
- **Fixed Stock Books**: Normal books with quantity management and add to cart
- **Single Copy Books**: Reserve functionality for unique items
- **Product Details**: Image gallery with zoom, product information, and related products
- **Shopping Cart**: Add/remove items, quantity management
- **Checkout**: Customer information, delivery methods (Pickup/Shipping), order processing
- **Search**: Search by book name, author, or category
- **Categories**: Browse books by category

### Admin Features
- **Dashboard**: Statistics (orders today, revenue, products, customers)
- **Product Management**: Add, edit, delete products with image upload
- **Orders Management**: View orders, update status, print orders, cancel orders
- **Categories Management**: Create, edit, delete categories
- **Settings**: Website settings, social media links, shipping settings, service fee

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Supabase (Database, Authentication, Storage, Realtime)
- **Hosting**: Vercel
- **Language**: Arabic (RTL)
- **Currency**: Egyptian Pound (EGP)

## Project Structure

```
BOOK/
├── admin/
│   ├── admin.css              # Admin dashboard styles
│   ├── categories.html        # Admin categories management
│   ├── categories.js          # Admin categories logic
│   ├── dashboard.html         # Admin dashboard
│   ├── dashboard.js           # Admin dashboard logic
│   ├── login.html             # Admin login page
│   ├── orders.html            # Admin orders management
│   ├── orders.js              # Admin orders logic
│   ├── products.html          # Admin product management
│   ├── products.js            # Admin product logic
│   ├── settings.html          # Admin settings
│   └── settings.js            # Admin settings logic
├── css/
│   ├── responsive.css         # Responsive styles
│   └── styles.css             # Main styles
├── images/
│   └── logo.png               # Website logo
├── js/
│   ├── config.js              # Configuration settings
│   ├── supabase-client.js     # Supabase client and database operations
│   ├── utils.js               # Utility functions
│   ├── cart.js                # Shopping cart logic
│   ├── checkout.js            # Checkout page logic
│   ├── fixed-stock.js         # Fixed stock page logic
│   ├── home.js                # Home page logic
│   ├── product.js             # Product details logic
│   ├── search.js              # Search page logic
│   └── single-copy.js         # Single copy page logic
├── supabase/
│   └── schema.sql             # Database schema and RLS policies
├── cart.html                  # Shopping cart page
├── categories.html            # Categories page
├── checkout.html              # Checkout page
├── fixed-stock.html           # Fixed stock books page
├── index.html                 # Home page
├── order-success.html         # Order success page
├── product.html               # Product details page
├── search.html                # Search page
└── single-copy.html           # Single copy books page
```

## Setup Instructions

### 1. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor in your Supabase dashboard
3. Copy and run the entire `supabase/schema.sql` file
4. This will create all tables, indexes, triggers, and RLS policies

### 2. Configure Supabase Credentials

Open `js/config.js` and replace the placeholder values:

```javascript
const CONFIG = {
    supabase: {
        url: 'YOUR_SUPABASE_URL',        // Your Supabase project URL
        anonKey: 'YOUR_SUPABASE_ANON_KEY' // Your Supabase anon/public key
    },
    // ... other config
};
```

You can find these values in your Supabase project settings under "API".

### 3. Create Storage Bucket

1. Go to Storage in your Supabase dashboard
2. Create a new bucket named `product-images`
3. Make it public
4. Configure bucket policies to allow public read and admin write

### 4. Admin Access

For demo purposes, the admin login accepts any email and password. In production:

1. Enable Supabase Authentication
2. Create an admin user
3. Update `admin/login.html` to use Supabase Auth
4. Implement proper authentication in admin pages

## Deployment to Vercel

### Option 1: Using Vercel CLI

1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Login to Vercel:
```bash
vercel login
```

3. Deploy:
```bash
cd BOOK
vercel
```

### Option 2: Using Vercel Dashboard

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Configure build settings (if needed)
6. Click "Deploy"

### Environment Variables

Add these environment variables in Vercel:

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon key

Update `js/config.js` to use these variables:

```javascript
function getSupabaseConfig() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || CONFIG.supabase.url;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || CONFIG.supabase.anonKey;
    return { url: supabaseUrl, key: supabaseKey };
}
```

## Database Schema

The database includes the following tables:

- **categories**: Product categories
- **products**: Books/products with different types (normal, single)
- **orders**: Customer orders
- **order_items**: Items in each order
- **settings**: Website configuration

All tables have Row Level Security (RLS) policies configured for public read access and admin management.

## Product Types

### Normal Products
- Have quantity
- Can be added to cart
- Quantity decreases when ordered

- No quantity
- Bidding system
- Countdown timer
- Highest bidder wins

### Single Copy Products
- Only one copy available
- Reserve functionality
- Hidden after reservation

## Delivery Methods

### Pickup
- Customer picks up from store
- Customizable pickup message

### Shipping
- Egypt Post (EMS, Easy Box, Regular Mail)
- Courier shipping
- Governorate, post office, and address fields

## Service Fee

- Default: 5 EGP
- Configurable in admin settings
- Added to all orders automatically

## Performance Optimization

The project includes:

- Lazy loading for images
- Caching for frequently accessed data
- Optimized database queries
- Debounced search input
- Responsive images

## Security

- Row Level Security (RLS) on all Supabase tables
- Input validation on all forms
- Phone number validation
- File upload size and type restrictions
- XSS protection through proper escaping

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Responsive Design

The website is fully responsive and optimized for:

- Desktop (1200px+)
- Laptop (992px - 1199px)
- Tablet (768px - 991px)
- Mobile (480px - 767px)
- Small Mobile (< 480px)

## Customization

### Colors

Edit CSS variables in `css/styles.css`:

```css
:root {
    --primary-color: #2c3e50;
    --accent-color: #3498db;
    --secondary-color: #e74c3c;
    --success-color: #27ae60;
    --warning-color: #f39c12;
    /* ... */
}
```

### Currency

Change the currency in `js/config.js`:

```javascript
const CONFIG = {
    currency: 'EGP',
    // ...
};
```

## Support

For issues or questions, please contact the development team.

## License

This project is proprietary software. All rights reserved.
