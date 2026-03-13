/* ══════════════════════════════════════════════════════════════
   Rainfall Prediction System – Main JavaScript
   GSAP animations, AOS init, Rain canvas, Form handling
   ══════════════════════════════════════════════════════════════ */

const API_BASE = 'http://127.0.0.1:5000';

// ── Initialize on DOM ready ──────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    initAOS();
    initRainCanvas();
    initNavbar();
    initHeroAnimations();
    initPredictionForm();
    fetchModelStats();
});


// ── AOS (Animate On Scroll) ─────────────────────────────────
function initAOS() {
    AOS.init({
        duration: 800,
        easing: 'ease-out-cubic',
        once: true,
        offset: 80
    });
}


// ── Rain Canvas Animation ───────────────────────────────────
function initRainCanvas() {
    const canvas = document.getElementById('rainCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let drops = [];
    const dropCount = 120;

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function createDrop() {
        return {
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height * -1,
            length: Math.random() * 18 + 8,
            speed: Math.random() * 6 + 4,
            opacity: Math.random() * 0.3 + 0.1,
            width: Math.random() * 1.5 + 0.5
        };
    }

    function initDrops() {
        drops = [];
        for (let i = 0; i < dropCount; i++) {
            drops.push(createDrop());
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (let drop of drops) {
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x + 0.5, drop.y + drop.length);
            ctx.strokeStyle = `rgba(56, 189, 248, ${drop.opacity})`;
            ctx.lineWidth = drop.width;
            ctx.lineCap = 'round';
            ctx.stroke();

            drop.y += drop.speed;

            if (drop.y > canvas.height) {
                Object.assign(drop, createDrop());
                drop.y = -drop.length;
            }
        }

        requestAnimationFrame(animate);
    }

    resize();
    initDrops();
    animate();
    window.addEventListener('resize', () => {
        resize();
        initDrops();
    });
}


// ── Navbar scroll effect & mobile toggle ────────────────────
function initNavbar() {
    const navbar = document.getElementById('navbar');
    const toggle = document.getElementById('mobileToggle');
    const links = document.querySelector('.nav-links');

    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 50);
    });

    if (toggle && links) {
        toggle.addEventListener('click', () => {
            links.classList.toggle('active');
        });

        // Close mobile menu on link click
        links.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                links.classList.remove('active');
            });
        });
    }
}


// ── GSAP Hero Animations ────────────────────────────────────
function initHeroAnimations() {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.from('.hero-badge', { y: 30, opacity: 0, duration: 0.8 })
      .from('.title-line', { y: 50, opacity: 0, duration: 0.8, stagger: 0.15 }, '-=0.4')
      .from('.hero-description', { y: 30, opacity: 0, duration: 0.8 }, '-=0.4')
      .from('.hero-buttons .btn', { y: 20, opacity: 0, duration: 0.6, stagger: 0.1 }, '-=0.4')
      .from('.stat-item', { y: 20, opacity: 0, duration: 0.6, stagger: 0.1 }, '-=0.3')
      .from('.scroll-indicator', { opacity: 0, duration: 1 }, '-=0.2');

    // Floating cloud parallax
    gsap.to('.cloud-1', { x: 100, duration: 20, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.cloud-2', { x: -80, duration: 18, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.cloud-3', { x: 60, duration: 22, repeat: -1, yoyo: true, ease: 'sine.inOut' });
}


// ── Fetch Model Stats for Hero ──────────────────────────────
async function fetchModelStats() {
    try {
        const res = await fetch(`${API_BASE}/`);
        const data = await res.json();

        // Animate stat values
        animateValue('statAccuracy', 0, Math.round(data.accuracy * 100), 1500, '%');
        
        const analyticsRes = await fetch(`${API_BASE}/analytics`);
        const analytics = await analyticsRes.json();
        animateValue('statRecords', 0, analytics.overall.total_records, 1500, '');
        
        const modelEl = document.getElementById('statModel');
        if (modelEl) modelEl.textContent = data.model;
    } catch (err) {
        console.warn('API not available:', err.message);
        document.getElementById('statAccuracy').textContent = '~92%';
        document.getElementById('statRecords').textContent = '2000';
        document.getElementById('statModel').textContent = 'Random Forest';
    }
}

function animateValue(id, start, end, duration, suffix) {
    const el = document.getElementById(id);
    if (!el) return;
    
    const range = end - start;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(start + range * eased);
        el.textContent = current.toLocaleString() + suffix;
        
        if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}


// ── Prediction Form ─────────────────────────────────────────
function initPredictionForm() {
    const form = document.getElementById('predictionForm');
    const resetBtn = document.getElementById('resetBtn');

    if (form) {
        form.addEventListener('submit', handlePrediction);
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', resetPrediction);
    }
}

async function handlePrediction(e) {
    e.preventDefault();

    const btn = document.getElementById('predictBtn');
    const btnText = btn.querySelector('.btn-text');
    const btnLoader = btn.querySelector('.btn-loader');

    // Show loading
    btnText.style.display = 'none';
    btnLoader.style.display = 'inline-flex';
    btn.disabled = true;

    const payload = {
        temperature: parseFloat(document.getElementById('temperature').value),
        humidity: parseFloat(document.getElementById('humidity').value),
        wind_speed: parseFloat(document.getElementById('windSpeed').value),
        pressure: parseFloat(document.getElementById('pressure').value)
    };

    try {
        const res = await fetch(`${API_BASE}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Prediction failed');
        }

        const data = await res.json();
        showResult(data);
    } catch (err) {
        alert('⚠️ Error: ' + err.message + '\n\nMake sure the Flask server is running on port 5000.');
    } finally {
        btnText.style.display = 'inline-flex';
        btnLoader.style.display = 'none';
        btn.disabled = false;
    }
}

function showResult(data) {
    const placeholder = document.getElementById('resultPlaceholder');
    const card = document.getElementById('resultCard');
    const icon = document.getElementById('resultIcon');
    const title = document.getElementById('resultTitle');
    const fill = document.getElementById('confidenceFill');
    const confText = document.getElementById('confidenceText');
    const rainProb = document.getElementById('rainProb');
    const noRainProb = document.getElementById('noRainProb');
    const modelUsed = document.getElementById('modelUsed');

    const isRain = data.prediction === 'Rain';

    // Hide placeholder, show result
    placeholder.style.display = 'none';
    card.style.display = 'flex';

    // Set content
    icon.textContent = isRain ? '🌧️' : '☀️';
    title.textContent = data.prediction;
    title.className = 'result-title ' + (isRain ? 'rain' : 'no-rain');

    // Confidence bar
    const confidence = Math.round(data.confidence * 100);
    fill.style.width = '0%';
    fill.className = 'confidence-fill ' + (isRain ? 'rain' : 'no-rain');
    confText.textContent = `Confidence: ${confidence}%`;

    // Animate confidence bar
    setTimeout(() => {
        fill.style.width = confidence + '%';
    }, 100);

    // Details
    rainProb.textContent = (data.rain_probability * 100).toFixed(1) + '%';
    noRainProb.textContent = (data.no_rain_probability * 100).toFixed(1) + '%';
    modelUsed.textContent = data.model_used;

    // GSAP entrance animation
    gsap.from(card, {
        scale: 0.9,
        opacity: 0,
        duration: 0.5,
        ease: 'back.out(1.7)'
    });
}

function resetPrediction() {
    const placeholder = document.getElementById('resultPlaceholder');
    const card = document.getElementById('resultCard');

    card.style.display = 'none';
    placeholder.style.display = 'flex';

    document.getElementById('predictionForm').reset();

    gsap.from(placeholder, {
        opacity: 0,
        y: 20,
        duration: 0.4
    });
}
