const fs = require('fs');
const path = require('path');

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = 1;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

module.exports = (req, res) => {
    // Set CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method !== 'GET') {
        res.status(405).json({ error: 'Method Not Allowed' });
        return;
    }

    // In Vercel, process.cwd() is the root of the project
    const DIRECTORY = process.cwd();

    fs.readdir(DIRECTORY, (err, files) => {
        if (err) {
            res.status(500).json({ error: 'Failed to read directory', details: err.message });
            return;
        }

        const imageFiles = [];
        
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
                            sizeBytes: stats.size,
                            mtimeMs: stats.mtimeMs
                        });
                    }
                } catch (e) {
                    // Skip if file stats fail
                }
            }
        });

        // Sort by modified time: newer first
        imageFiles.sort((a, b) => b.mtimeMs - a.mtimeMs);

        // Map to response format
        const result = imageFiles.map(img => ({
            name: img.name,
            filename: img.filename,
            size: img.size,
            sizeBytes: img.sizeBytes
        }));

        res.status(200).json(result);
    });
};
