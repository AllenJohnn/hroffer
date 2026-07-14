document.addEventListener('DOMContentLoaded', () => {
    const fullScreenImg = document.getElementById('full-screen-img');

    loadLatestImage();

    async function loadLatestImage() {
        try {
            const response = await fetch('/api/images');
            if (!response.ok) throw new Error('API server unreachable');
            const images = await response.json();
            
            if (images.length > 0) {
                // Load the latest image (which is the first one in the sorted list from the server)
                const latestImg = images[0];
                fullScreenImg.src = latestImg.filename;
            } else {
                console.warn('No images found in the directory.');
            }
        } catch (err) {
            console.error('Error loading latest image:', err);
        }
    }
});
