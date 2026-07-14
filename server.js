const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DIRECTORY = __dirname;

const MIME_TYPES = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = 1;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

const server = http.createServer((req, res) => {
    // 1. API Endpoint to list images in directory
    if (req.url === '/api/images' && req.method === 'GET') {
        fs.readdir(DIRECTORY, (err, files) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Failed to read directory' }));
                return;
            }

            const imageFiles = [];
            
            // Filter and gather stats synchronously for simplicity in directory list
            files.forEach(file => {
                const ext = path.extname(file).toLowerCase();
                if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
                    try {
                        const filePath = path.join(DIRECTORY, file);
                        const stats = fs.statSync(filePath);
                        if (stats.isFile()) {
                            imageFiles.push({
                                name: path.basename(file, ext),
                                filename: file,
                                size: formatBytes(stats.size),
                                sizeBytes: stats.size
                            });
                        }
                    } catch (e) {
                        // Skip if file stats fail
                    }
                }
            });

            // Sort images so newer files or custom files are prominent (excluding bioluminescent_forest if desired, or keep it sorted)
            // Let's sort alphabetically or by modified time. Sorting by modified time is best!
            imageFiles.sort((a, b) => {
                const statA = fs.statSync(path.join(DIRECTORY, a.filename));
                const statB = fs.statSync(path.join(DIRECTORY, b.filename));
                return statB.mtimeMs - statA.mtimeMs; // Newer first
            });

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(imageFiles));
        });
        return;
    }

    // 2. Static File Server
    let filePath = path.join(DIRECTORY, req.url === '/' ? 'index.html' : req.url);
    
    // Safety check to prevent directory traversal
    if (!filePath.startsWith(DIRECTORY)) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Access Denied');
        return;
    }

    fs.exists(filePath, (exists) => {
        if (!exists) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('404 Not Found');
            return;
        }

        // If it's a directory, try to serve index.html inside it
        if (fs.statSync(filePath).isDirectory()) {
            filePath = path.join(filePath, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';

        fs.readFile(filePath, (err, content) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end(`Server Error: ${err.code}`);
                return;
            }
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        });
    });
});

server.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
