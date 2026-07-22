// Local Placeholder Image Generator
// Replaces external via.placeholder.com with inline SVG data URIs

var PLACEHOLDER_COLORS = [
    '#2c3e50', '#3498db', '#e74c3c', '#27ae60', 
    '#9b59b6', '#f39c12', '#8e44ad', '#1abc9c',
    '#d35400', '#c0392b', '#16a085', '#2980b9'
];

function getPlaceholderColor(index) {
    return PLACEHOLDER_COLORS[index % PLACEHOLDER_COLORS.length];
}

function hashCode(str) {
    var hash = 0;
    for (var i = 0; i < str.length; i++) {
        var char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return hash;
}

function escapeHtml(str) {
    var amp = String.fromCharCode(38, 97, 109, 112, 59); // &
    var lt = String.fromCharCode(38, 108, 116, 59);  // <
    var gt = String.fromCharCode(38, 103, 116, 59);  // >
    var quot = String.fromCharCode(38, 113, 117, 111, 116, 59); // "
    str = str.split('&').join(amp);
    str = str.split('<').join(lt);
    str = str.split('>').join(gt);
    str = str.split('"').join(quot);
    return str;
}

function generatePlaceholderSVG(text, width, height, bgColor) {
    if (width === undefined) width = 400;
    if (height === undefined) height = 600;
    if (bgColor === null || bgColor === undefined) {
        bgColor = getPlaceholderColor(Math.abs(hashCode(text)) % PLACEHOLDER_COLORS.length);
    }
    
    var escapedText = escapeHtml(text);
    
    var fontSize = Math.min(32, Math.max(14, width / (escapedText.length * 0.6)));
    
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">';
    svg += '<rect width="' + width + '" height="' + height + '" fill="' + bgColor + '"/>';
    svg += '<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" ';
    svg += 'fill="#ffffff" font-size="' + fontSize + 'px" font-family="Arial, sans-serif">';
    svg += escapedText + '</text></svg>';
    
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function generateThumbnailPlaceholder(text, bgColor) {
    return generatePlaceholderSVG(text, 50, 50, bgColor);
}

function generateProductPlaceholder(text, bgColor) {
    return generatePlaceholderSVG(text, 400, 600, bgColor);
}