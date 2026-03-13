/* ══════════════════════════════════════════════════════════════
   Weather Analytics Dashboard – Chart.js Charts
   Fetches data from Flask API and renders interactive charts
   ══════════════════════════════════════════════════════════════ */

const API_BASE = 'http://127.0.0.1:5000';

// Chart.js global config for dark theme
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.06)';
Chart.defaults.font.family = "'Inter', sans-serif";

// ── Fetch and render all charts ─────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    try {
        const res = await fetch(`${API_BASE}/analytics`);
        if (!res.ok) throw new Error('API unavailable');
        const data = await res.json();

        updateSummaryCards(data);
        renderRainfallTrend(data.monthly);
        renderRainfallDist(data.overall);
        renderScatterChart(data.scatter_data);
        renderAccuracyChart(data.model_accuracy, data.best_model);
        renderWeatherParams(data.monthly);

        // Fetch prediction history
        fetchHistory();
    } catch (err) {
        console.warn('Failed to fetch analytics:', err);
        showFallbackData();
    }
});


// ── Update Summary Cards ────────────────────────────────────
function updateSummaryCards(data) {
    animateCounter('totalRecords', data.overall.total_records);
    animateCounter('rainDays', data.overall.rain_days);
    animateCounter('noRainDays', data.overall.no_rain_days);
    
    const accEl = document.getElementById('accuracy');
    if (accEl) {
        const pct = Math.round(data.best_accuracy * 100);
        animateCounter('accuracy', pct, '%');
    }
}

function animateCounter(id, target, suffix = '') {
    const el = document.getElementById(id);
    if (!el) return;
    
    let current = 0;
    const duration = 1500;
    const startTime = performance.now();

    function update(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        current = Math.round(target * eased);
        el.textContent = current.toLocaleString() + suffix;
        if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}


// ── 1. Monthly Rainfall Trend (Bar Chart) ───────────────────
function renderRainfallTrend(monthly) {
    const ctx = document.getElementById('rainfallTrendChart');
    if (!ctx) return;

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: monthly.map(m => m.month),
            datasets: [{
                label: 'Rainy Days',
                data: monthly.map(m => m.rain_days),
                backgroundColor: createGradientBar(ctx, '#0ea5e9', '#38bdf8'),
                borderColor: '#38bdf8',
                borderWidth: 1,
                borderRadius: 6,
                borderSkipped: false,
                hoverBackgroundColor: '#7dd3fc'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    borderColor: 'rgba(56, 189, 248, 0.3)',
                    borderWidth: 1,
                    padding: 12,
                    titleFont: { weight: '600' },
                    callbacks: {
                        afterLabel: (ctx) => {
                            const m = monthly[ctx.dataIndex];
                            return `Rain %: ${m.rain_percentage}%\nTotal Days: ${m.total_days}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: 'rgba(255,255,255,0.04)' }
                },
                x: {
                    grid: { display: false }
                }
            }
        }
    });
}


// ── 2. Rainfall Distribution (Doughnut) ─────────────────────
function renderRainfallDist(overall) {
    const ctx = document.getElementById('rainfallDistChart');
    if (!ctx) return;

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Rain Days', 'Clear Days'],
            datasets: [{
                data: [overall.rain_days, overall.no_rain_days],
                backgroundColor: ['#0ea5e9', '#f59e0b'],
                borderColor: ['#0284c7', '#d97706'],
                borderWidth: 2,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true,
                        pointStyleWidth: 12,
                        font: { size: 13 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    borderColor: 'rgba(56, 189, 248, 0.3)',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: (ctx) => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = ((ctx.raw / total) * 100).toFixed(1);
                            return ` ${ctx.label}: ${ctx.raw} (${pct}%)`;
                        }
                    }
                }
            }
        }
    });
}


// ── 3. Temperature vs Humidity Scatter ──────────────────────
function renderScatterChart(scatterData) {
    const ctx = document.getElementById('scatterChart');
    if (!ctx) return;

    const rainPoints = [];
    const noRainPoints = [];

    for (let i = 0; i < scatterData.temperature.length; i++) {
        const point = { x: scatterData.temperature[i], y: scatterData.humidity[i] };
        if (scatterData.rainfall[i] === 1) {
            rainPoints.push(point);
        } else {
            noRainPoints.push(point);
        }
    }

    new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Rain',
                    data: rainPoints,
                    backgroundColor: 'rgba(14, 165, 233, 0.6)',
                    borderColor: '#0ea5e9',
                    borderWidth: 1,
                    pointRadius: 5,
                    pointHoverRadius: 8
                },
                {
                    label: 'No Rain',
                    data: noRainPoints,
                    backgroundColor: 'rgba(245, 158, 11, 0.5)',
                    borderColor: '#f59e0b',
                    borderWidth: 1,
                    pointRadius: 5,
                    pointHoverRadius: 8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: { usePointStyle: true, pointStyleWidth: 12 }
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    borderColor: 'rgba(56, 189, 248, 0.3)',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: (ctx) => `Temp: ${ctx.raw.x}°C, Humidity: ${ctx.raw.y}%`
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Temperature (°C)', color: '#94a3b8' },
                    grid: { color: 'rgba(255,255,255,0.04)' }
                },
                y: {
                    title: { display: true, text: 'Humidity (%)', color: '#94a3b8' },
                    grid: { color: 'rgba(255,255,255,0.04)' }
                }
            }
        }
    });
}


// ── 4. Model Accuracy Comparison (Horizontal Bar) ───────────
function renderAccuracyChart(accuracies, bestModel) {
    const ctx = document.getElementById('accuracyChart');
    if (!ctx) return;

    const models = Object.keys(accuracies);
    const values = Object.values(accuracies).map(v => (v * 100).toFixed(1));
    const colors = models.map(m => {
        const label = m.replace('_', ' ');
        return label.toLowerCase().includes(bestModel.toLowerCase().split(' ')[0].toLowerCase())
            ? '#10b981' : '#6366f1';
    });

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: models.map(m => m.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())),
            datasets: [{
                label: 'Accuracy (%)',
                data: values,
                backgroundColor: colors.map(c => c + '33'),
                borderColor: colors,
                borderWidth: 2,
                borderRadius: 8,
                borderSkipped: false
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    borderColor: 'rgba(56, 189, 248, 0.3)',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: (ctx) => ` Accuracy: ${ctx.raw}%`
                    }
                }
            },
            scales: {
                x: {
                    min: 0,
                    max: 100,
                    ticks: { callback: v => v + '%' },
                    grid: { color: 'rgba(255,255,255,0.04)' }
                },
                y: {
                    grid: { display: false },
                    ticks: { font: { size: 14, weight: '600' } }
                }
            }
        }
    });
}


// ── 5. Average Weather Parameters (Line Chart) ─────────────
function renderWeatherParams(monthly) {
    const ctx = document.getElementById('weatherParamsChart');
    if (!ctx) return;

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: monthly.map(m => m.month),
            datasets: [
                {
                    label: 'Avg Temperature (°C)',
                    data: monthly.map(m => m.avg_temp),
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    tension: 0.4,
                    fill: false,
                    pointRadius: 4,
                    pointHoverRadius: 7
                },
                {
                    label: 'Avg Humidity (%)',
                    data: monthly.map(m => m.avg_humidity),
                    borderColor: '#0ea5e9',
                    backgroundColor: 'rgba(14, 165, 233, 0.1)',
                    tension: 0.4,
                    fill: false,
                    pointRadius: 4,
                    pointHoverRadius: 7
                },
                {
                    label: 'Avg Wind Speed (km/h)',
                    data: monthly.map(m => m.avg_wind),
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4,
                    fill: false,
                    pointRadius: 4,
                    pointHoverRadius: 7
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: {
                    position: 'top',
                    labels: { usePointStyle: true, pointStyleWidth: 12, padding: 20 }
                },
                tooltip: {
                    backgroundColor: 'rgba(17, 24, 39, 0.9)',
                    borderColor: 'rgba(56, 189, 248, 0.3)',
                    borderWidth: 1,
                    padding: 12
                }
            },
            scales: {
                y: { grid: { color: 'rgba(255,255,255,0.04)' } },
                x: { grid: { display: false } }
            }
        }
    });
}


// ── Prediction History ──────────────────────────────────────
async function fetchHistory() {
    try {
        const res = await fetch(`${API_BASE}/history`);
        const data = await res.json();

        if (data.history && data.history.length > 0) {
            renderHistory(data.history);
        }
    } catch (err) {
        console.warn('Could not fetch history:', err);
    }
}

function renderHistory(history) {
    const tbody = document.getElementById('historyBody');
    if (!tbody) return;

    tbody.innerHTML = history.map(h => {
        const isRain = h.prediction === 'Rain';
        const time = new Date(h.timestamp).toLocaleString();
        const badgeClass = isRain ? 'badge-rain' : 'badge-no-rain';

        return `
            <tr>
                <td>${time}</td>
                <td>${h.input.temperature}°C</td>
                <td>${h.input.humidity}%</td>
                <td>${h.input.wind_speed} km/h</td>
                <td>${h.input.pressure} hPa</td>
                <td><span class="badge ${badgeClass}">${h.prediction}</span></td>
                <td>${(h.confidence * 100).toFixed(1)}%</td>
            </tr>
        `;
    }).join('');
}


// ── Gradient helper ─────────────────────────────────────────
function createGradientBar(ctx, color1, color2) {
    const canvas = ctx.getContext ? ctx : ctx.canvas;
    const chartCtx = canvas.getContext('2d');
    const gradient = chartCtx.createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, color1);
    gradient.addColorStop(1, color2 + '66');
    return gradient;
}


// ── Fallback when API is unavailable ────────────────────────
function showFallbackData() {
    document.getElementById('totalRecords').textContent = '2,000';
    document.getElementById('rainDays').textContent = '~680';
    document.getElementById('noRainDays').textContent = '~1,320';
    document.getElementById('accuracy').textContent = '~92%';

    // Show message in chart areas
    document.querySelectorAll('.chart-wrapper').forEach(wrapper => {
        wrapper.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:center;height:300px;color:var(--text-muted);text-align:center;flex-direction:column;gap:12px;">
                <span style="font-size:2.5rem;">📡</span>
                <p>Start the Flask server to see live charts</p>
                <code style="font-size:0.8rem;color:var(--rain-color);background:rgba(56,189,248,0.1);padding:6px 14px;border-radius:6px;">
                    cd backend && python app.py
                </code>
            </div>
        `;
    });
}
