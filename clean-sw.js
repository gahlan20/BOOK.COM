const fs = require('fs');
const files = ['cart.html','checkout.html','fixed-stock.html','single-copy.html','search.html','product.html','order-success.html','categories.html','index.html'];

files.forEach(f => {
  try {
    let content = fs.readFileSync(f, 'utf8');
    // Remove service worker registration blocks
    content = content.replace(/<script>[\s\S]*?serviceWorker[\s\S]*?<\/script>/g, '');
    // Remove empty script tags left behind
    content = content.replace(/<script>\s*<\/script>/g, '');
    // Remove orphaned comments about service worker
    content = content.replace(/<!--\s*KILL ANY EXISTING SERVICE WORKER IMMEDIATELY\s*-->/g, '');
    fs.writeFileSync(f, content, 'utf8');
    console.log(f + ': cleaned');
  } catch(e) { console.log(f + ': ERROR ' + e.message); }
});
console.log('Done');