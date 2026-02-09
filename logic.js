// static/script.js
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('upload-form');
    const fileInput = document.getElementById('file-input');
    const dropZone = document.getElementById('drop-zone');
    const genderSelect = document.getElementById('gender-select');
    const loading = document.getElementById('loading');
    const resultsDiv = document.getElementById('results');
    const recommendations = document.getElementById('recommendations');
    const skinToneSpan = document.getElementById('skin-tone');
    const rgbSpan = document.getElementById('rgb');
    const tryAgainBtn = document.getElementById('try-again');
    const dropContentP = dropZone.querySelector('p');

    // File validation constants
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    // Helper function to validate file
    function validateFile(file) {
        if (!file) return 'No file selected';
        if (!ALLOWED_TYPES.includes(file.type)) return 'Invalid file type. Only JPG, PNG, GIF, WEBP allowed.';
        if (file.size > MAX_FILE_SIZE) return 'File too large. Max 10MB.';
        return null;
    }

    // Preview uploaded image
    function previewImage(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            dropContentP.innerHTML = `
                <img src="${e.target.result}" alt="Preview" style="max-width: 200px; max-height: 200px; margin-bottom: 10px;">
                <br>Selected: ${file.name}
            `;
        };
        reader.readAsDataURL(file);
    }

    // Reset drop zone
    function resetDropZone() {
        dropContentP.innerHTML = 'Drag & drop your photo here<br>or <span class="highlight">click to browse</span>';
    }

    // Click to open file dialog
    dropZone.addEventListener('click', () => fileInput.click());

    // File input change handler
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        const error = validateFile(file);
        if (error) {
            alert(error);
            fileInput.value = '';
            resetDropZone();
            return;
        }
        dropContentP.textContent = `Selected: ${file.name}`;
        previewImage(file);
    });

    // Drag & Drop handlers
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        const error = validateFile(file);
        if (error) {
            alert(error);
            return;
        }
        fileInput.files = e.dataTransfer.files;
        dropContentP.textContent = `Selected: ${file.name}`;
        previewImage(file);
    });

    // Form submit handler
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (genderSelect.value === '') {
            alert('Please select a gender.');
            return;
        }

        const file = fileInput.files[0];
        const validationError = validateFile(file);
        if (validationError) {
            alert(validationError);
            return;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('gender', genderSelect.value);

        loading.style.display = 'block';
        resultsDiv.style.display = 'none';
        recommendations.innerHTML = ''; // Clear previous results

        try {
            const response = await fetch('/analyze', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            if (data.success) {
                skinToneSpan.textContent = data.skin_tone;
                rgbSpan.textContent = data.rgb.join(', ');

                const rec = data.recommendations;
                let html = '';

                if (rec.error) {
                    html = `<div class="recommendation-card full-width">
                        <h3>Error</h3>
                        <p style="color: red;">${rec.error}</p>
                        <pre>${rec.raw || ''}</pre>
                    </div>`;
                } else {
                    html += `
                        <div class="recommendation-card">
                            <h3>Dress Codes</h3>
                            <ul>${rec.dress_codes.map(code => `<li>${code}</li>`).join('')}</ul>
                        </div>
                        <div class="recommendation-card">
                            <h3>Suggested Outfit</h3>
                            <p>${rec.suggested_outfit}</p>
                        </div>
                        <div class="recommendation-card">
                            <h3>Shirt Details</h3>
                            <p>Color: ${rec.shirt_details.color}<br>
                               Type: ${rec.shirt_details.type}<br>
                               Brand: ${rec.shirt_details.brand}<br>
                               Fabric: ${rec.shirt_details.fabric}</p>
                            <a href="${rec.shopping_links.shirt}" target="_blank" class="btn secondary">Buy Shirt</a>
                        </div>
                        <div class="recommendation-card">
                            <h3>Pant Details</h3>
                            <p>Color: ${rec.pant_details.color}<br>
                               Type: ${rec.pant_details.type}<br>
                               Brand: ${rec.pant_details.brand}<br>
                               Fabric: ${rec.pant_details.fabric}</p>
                            <a href="${rec.shopping_links.pants}" target="_blank" class="btn secondary">Buy Pants</a>
                        </div>
                        <div class="recommendation-card">
                            <h3>Shoes Details</h3>
                            <p>Color: ${rec.shoes_details.color}<br>
                               Type: ${rec.shoes_details.type}<br>
                               Brand: ${rec.shoes_details.brand}</p>
                            <a href="${rec.shopping_links.shoes}" target="_blank" class="btn secondary">Buy Shoes</a>
                        </div>
                        <div class="recommendation-card">
                            <h3>Hairstyle</h3>
                            <p>Style: ${rec.hairstyle.style}<br>
                               How-to: ${rec.hairstyle.how_to}</p>
                        </div>
                        <div class="recommendation-card">
                            <h3>Accessories</h3>
                            <ul>${rec.accessories.map(acc => `<li>${acc}</li>`).join('')}</ul>
                            <a href="${rec.shopping_links.accessories}" target="_blank" class="btn secondary">Buy Accessories</a>
                        </div>
                        <div class="recommendation-card">
                            <h3>Color Palette</h3>
                            <p>Primary: ${rec.color_palette.primary}<br>
                               Secondary: ${rec.color_palette.secondary}<br>
                               Accent: ${rec.color_palette.accent}</p>
                        </div>
                        <div class="recommendation-card full-width">
                            <h3>Why It Works</h3>
                            <p>${rec.why_it_works}</p>
                        </div>
                    `;
                }

                recommendations.innerHTML = html;

                // Animate cards
                const cards = recommendations.querySelectorAll('.recommendation-card');
                cards.forEach((card, index) => {
                    card.style.opacity = '0';
                    card.style.transform = 'translateY(20px)';
                    setTimeout(() => {
                        card.style.transition = 'opacity 0.5s, transform 0.5s';
                        card.style.opacity = '1';
                        card.style.transform = 'translateY(0)';
                    }, index * 100);
                });

                resultsDiv.style.display = 'block';
                resultsDiv.scrollIntoView({ behavior: 'smooth' });
            } else {
                throw new Error(data.error || 'Unknown error');
            }
        } catch (err) {
            console.error('Upload error:', err);
            alert(`Error: ${err.message}. Please try again.`);
        } finally {
            loading.style.display = 'none';
        }
    });

    // Try again button
    tryAgainBtn.addEventListener('click', () => {
        resultsDiv.style.display = 'none';
        form.reset();
        genderSelect.value = '';
        fileInput.value = '';
        resetDropZone();
        window.scrollTo({ top: document.getElementById('upload').offsetTop, behavior: 'smooth' });
    });
});
// Add ripple at click position (optional – very cool)
document.querySelectorAll('.btn.primary, .analyze-btn').forEach(btn => {
    btn.addEventListener('click', function (e) {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const ripple = document.createElement('span');
        ripple.classList.add('ripple');
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        btn.appendChild(ripple);

        setTimeout(() => ripple.remove(), 600);
    });
});