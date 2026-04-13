const markets = [
  { label: 'S&P 500', value: '4,572.45', change: 0.92 },
  { label: 'Dow Jones', value: '35,264.13', change: -0.21 },
  { label: 'NASDAQ', value: '14,762.33', change: 1.57 },
  { label: 'Russell 2000', value: '1,958.57', change: 0.45 },
];

const API_BASE = 'http://localhost:5000/api';

const fetchStocks = async () => {
  try {
    const res = await fetch(`${API_BASE}/stocks`);
    if (!res.ok) throw new Error('Failed to fetch stocks');
    const data = await res.json();
    return data; // assume array of {symbol, name, price, change, changePct, ...}
  } catch (error) {
    console.warn('Fetch stocks failed', error);
    return [];
  }
};

const fetchStockDetails = async (symbol) => {
  try {
    const res = await fetch(`${API_BASE}/stocks/${symbol}`);
    if (!res.ok) throw new Error('Failed to fetch stock details');
    const data = await res.json();
    return data; // assume {symbol, name, price, change, changePct, open, high, low, volume, history: [...]}
  } catch (error) {
    console.warn('Fetch stock details failed', error);
    return null;
  }
};

const fetchWatchlist = async () => {
  try {
    const res = await fetch(`${API_BASE}/watchlist`);
    if (!res.ok) throw new Error('Failed to fetch watchlist');
    const data = await res.json();
    return data; // assume array of symbols or stock objects
  } catch (error) {
    console.warn('Fetch watchlist failed', error);
    return [];
  }
};

const addToWatchlistAPI = async (symbol) => {
  try {
    const res = await fetch(`${API_BASE}/watchlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol })
    });
    if (!res.ok) throw new Error('Failed to add to watchlist');
    return true;
  } catch (error) {
    console.warn('Add to watchlist failed', error);
    return false;
  }
};

const removeFromWatchlistAPI = async (symbol) => {
  try {
    const res = await fetch(`${API_BASE}/watchlist/${symbol}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Failed to remove from watchlist');
    return true;
  } catch (error) {
    console.warn('Remove from watchlist failed', error);
    return false;
  }
};

const setActiveNav = () => {
  const page = window.location.pathname.split('/').pop();
  document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('href') === page) {
      link.classList.add('text-primary', 'font-semibold');
    }
  });
};

const inViewReveal = () => {
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!revealEls.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('opacity-100', 'translate-y-0');
        entry.target.classList.remove('opacity-0', 'translate-y-8');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealEls.forEach(el => {
    el.classList.add('opacity-0', 'translate-y-8', 'transition-all', 'duration-700', 'ease-out');
    observer.observe(el);
  });
};

let stocksData = [];

const refreshMarketData = async () => {
  const refreshBtn = document.getElementById('refresh-data');
  const errorPanel = document.getElementById('dashboard-error');
  if (refreshBtn) refreshBtn.disabled = true;
  if (errorPanel) {
    errorPanel.classList.add('hidden');
  }

  let hasError = false;
  stocksData = await fetchStocks();
  if (stocksData.length === 0) hasError = true;

  renderHomeMarket();
  renderDashboardOverview();
  renderStockCards();
  await renderWatchlist();
  renderWatchlistSummary();

  if (hasError && errorPanel) {
    errorPanel.classList.remove('hidden');
    showToast('Some data fetches failed; showing cached data');
  } else {
    showToast('Market data refreshed');
  }
  if (refreshBtn) refreshBtn.disabled = false;
};

/* Navbar and mobile menu */
const hamburger = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');
const mobileMenuClose = document.getElementById('mobile-menu-close');
const mobileOverlay = document.getElementById('mobile-menu-overlay');

const openMobileMenu = () => {
  if (mobileMenu) mobileMenu.classList.remove('-translate-x-full');
  if (mobileMenu) mobileMenu.classList.add('translate-x-0');
  if (mobileOverlay) mobileOverlay.classList.remove('hidden');
};

const closeMobileMenu = () => {
  if (mobileMenu) mobileMenu.classList.add('-translate-x-full');
  if (mobileMenu) mobileMenu.classList.remove('translate-x-0');
  if (mobileOverlay) mobileOverlay.classList.add('hidden');
};

if (hamburger) hamburger.addEventListener('click', openMobileMenu);
if (mobileMenuClose) mobileMenuClose.addEventListener('click', closeMobileMenu);
if (mobileOverlay) mobileOverlay.addEventListener('click', closeMobileMenu);

/* Smooth scrolling for anchor links */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = this.getAttribute('href');
    if (target === '#') return;
    if (!target.startsWith('#')) return;
    e.preventDefault();
    const el = document.querySelector(target);
    if (el) {
      const offset = 80;
      window.scrollTo({ top: el.offsetTop - offset, behavior: 'smooth' });
      mobileMenu?.classList.add('hidden');
    }
  });
});

/* Parallax effect on home */
const parallax = document.getElementById('parallax-bg');
if (parallax) {
  window.addEventListener('scroll', () => {
    const offset = window.pageYOffset;
    parallax.style.transform = `translateY(${offset * 0.3}px)`;
  });
}

/* Render market cards on home */const animateCounter = (elementId, target) => {
  const el = document.getElementById(elementId);
  if (!el) return;
  let current = 0;
  const duration = 1200;
  const stepTime = Math.max(20, duration / target);
  const timer = setInterval(() => {
    current += 1;
    el.innerText = current.toLocaleString();
    if (current >= target) {
      clearInterval(timer);
      el.innerText = target.toLocaleString();
    }
  }, stepTime);
};

const updateCounters = () => {
  animateCounter('counter-users', 12500);
  animateCounter('counter-volume', 860000000);
  animateCounter('counter-watchlist', getWatchlist().length || 15);
};
const renderHomeMarket = () => {
  const container = document.getElementById('home-market-cards');
  if (!container) return;
  container.innerHTML = markets.map(m => {
    const sign = m.change >= 0 ? '+' : '';
    const color = m.change >= 0 ? 'text-emerald-500' : 'text-rose-500';
    return `<div class="rounded-2xl bg-white shadow-md p-5 border border-slate-200">
      <h3 class="text-sm font-semibold text-slate-500">${m.label}</h3>
      <p class="text-3xl font-bold mt-2">${m.value}</p>
      <small class="${color}">${sign}${m.change}%</small>
    </div>`;
  }).join('');
};

/* Watchlist utilities */
let watchlistCache = []; // cache for watchlist

const getWatchlist = async () => {
  if (watchlistCache.length === 0) {
    watchlistCache = await fetchWatchlist();
  }
  return watchlistCache;
};

const addToWatchlist = async (symbol) => {
  const success = await addToWatchlistAPI(symbol);
  if (success) {
    watchlistCache.push(symbol);
    renderWatchlist();
    showToast(`${symbol} added to watchlist`);
  } else {
    showToast('Failed to add to watchlist');
  }
};

const removeFromWatchlist = async (symbol) => {
  const success = await removeFromWatchlistAPI(symbol);
  if (success) {
    watchlistCache = watchlistCache.filter(s => s !== symbol);
    renderWatchlist();
    showToast(`${symbol} removed from watchlist`);
  } else {
    showToast('Failed to remove from watchlist');
  }
};

const renderWatchlist = async () => {
  const panel = document.getElementById('watchlist-panel');
  if (!panel) return;
  const watchlist = await getWatchlist();
  panel.innerHTML = watchlist.length === 0 ? '<p class="text-slate-500">Your watchlist is empty.</p>' : '';
  watchlist.forEach(sym => {
    const stock = stocksData.find(s => s.symbol === sym);
    if (!stock) return;
    const isPositive = stock.change >= 0;
    panel.innerHTML += `<div class="bg-slate-50 rounded-xl border p-4 shadow-sm">
      <div class="flex justify-between items-center">
        <div>
          <p class="font-semibold">${stock.symbol}</p>
          <p class="text-sm text-slate-500">${stock.name}</p>
        </div>
        <button class="text-rose-500" data-action="remove" data-symbol="${stock.symbol}">Remove</button>
      </div>
      <div class="mt-3">
        <p class="font-bold">$${stock.price.toFixed(2)} <span class="${isPositive ? 'text-emerald-500' : 'text-rose-500'}">${isPositive ? '+' : ''}${stock.change.toFixed(2)} (${isPositive ? '+' : ''}${stock.changePct.toFixed(2)}%)</span></p>
      </div>
    </div>`;
  });
  panel.querySelectorAll('[data-action="remove"]').forEach(btn => {
    btn.addEventListener('click', () => removeFromWatchlist(btn.getAttribute('data-symbol')));
  });
  renderWatchlistSummary();
};

const renderWatchlistSummary = () => {
  const summaryEl = document.getElementById('watchlist-summary');
  const items = getWatchlist();
  if (!summaryEl) return;
  summaryEl.innerText = `${items.length} assets tracked`;
};

/* Render dashboard stock cards */
const renderStockCards = (filter = '') => {
  const container = document.getElementById('stock-card-grid');
  if (!container) return;
  const query = filter.toLowerCase();
  const items = stocksData.filter(stock => stock.symbol.toLowerCase().includes(query) || stock.name.toLowerCase().includes(query));
  container.innerHTML = items.length === 0 ? '<p class="text-slate-500">No stocks found.</p>' : '';
  items.forEach(stock => {
    const positive = stock.change >= 0;
    container.innerHTML += `<div class="bg-white p-5 rounded-2xl shadow hover:shadow-lg transition relative border ${positive ? 'border-emerald-100' : 'border-rose-100'}">
      <div class="flex justify-between items-start">
        <div>
          <h3 class="text-xl font-bold">${stock.symbol}</h3>
          <p class="text-sm text-slate-500">${stock.name}</p>
        </div>
        <span class="text-xs px-2 py-1 rounded-full ${positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}">${positive ? 'UP' : 'DOWN'}</span>
      </div>
      <div class="mt-4">
        <p class="text-3xl font-bold">$${stock.price.toFixed(2)}</p>
        <p class="text-sm ${positive ? 'text-emerald-500' : 'text-rose-500'}">${positive ? '+' : ''}${stock.change.toFixed(2)} (${positive ? '+' : ''}${stock.changePct.toFixed(2)}%)</p>
      </div>
      <div class="mt-4 flex gap-2">
        <button data-symbol="${stock.symbol}" class="add-watchlist-btn flex-1 bg-primary text-white rounded-lg px-3 py-2 hover:bg-indigo-500 transition">Watch</button>
        <a href="stock.html?symbol=${stock.symbol}" class="flex-1 text-center border border-slate-300 rounded-lg px-3 py-2 hover:bg-slate-100 transition">Details</a>
      </div>
    </div>`;
  });
  document.querySelectorAll('.add-watchlist-btn').forEach(btn => {
    btn.addEventListener('click', () => addToWatchlist(btn.dataset.symbol));
  });
};

/* Render dashboard overview cards */
const renderDashboardOverview = () => {
  const container = document.getElementById('market-overview-cards');
  if (!container) return;
  container.innerHTML = markets.map(m => {
    const sign = m.change >= 0 ? '+' : '';
    const cls = m.change >= 0 ? 'text-emerald-500' : 'text-rose-500';
    return `<div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-md">
      <p class="text-slate-500 uppercase tracking-wide text-xs">${m.label}</p>
      <p class="text-3xl font-bold mt-2">${m.value}</p>
      <p class="${cls} mt-1">${sign}${m.change}%</p>
    </div>`;
  }).join('');
};

/* Stock details page render based on query parameter */
const getUrlParam = key => new URLSearchParams(window.location.search).get(key);

const renderStockDetails = async () => {
  const symbol = getUrlParam('symbol') || 'AAPL';
  const stock = await fetchStockDetails(symbol);
  if (!stock) {
    document.getElementById('stock-title').innerText = 'Stock not found';
    return;
  }
  document.getElementById('stock-title').innerText = `${stock.name} (${stock.symbol})`;
  document.getElementById('stock-subtitle').innerText = `Live status: $${stock.price.toFixed(2)} | Change ${stock.change >= 0 ? '+' : ''}${stock.change.toFixed(2)} (${stock.changePct.toFixed(2)}%)`;
  document.getElementById('detail-symbol').innerText = stock.symbol;
  document.getElementById('detail-price').innerText = `$${stock.price.toFixed(2)}`;
  document.getElementById('detail-change').innerText = `${stock.change >= 0 ? '+' : ''}${stock.change.toFixed(2)} (${stock.changePct.toFixed(2)}%)`;
  document.getElementById('detail-open').innerText = `$${stock.open.toFixed(2)}`;
  document.getElementById('detail-high').innerText = `$${stock.high.toFixed(2)}`;
  document.getElementById('detail-low').innerText = `$${stock.low.toFixed(2)}`;
  document.getElementById('detail-volume').innerText = stock.volume;

  document.getElementById('add-watchlist-detail').addEventListener('click', () => addToWatchlist(stock.symbol));

  const statsGrid = document.getElementById('stats-grid');
  if (statsGrid) {
    statsGrid.innerHTML = `
      <div class="p-3 bg-slate-50 rounded-lg"><p class="text-slate-500">52W High</p><p class="font-semibold">$${(stock.high + 20).toFixed(2)}</p></div>
      <div class="p-3 bg-slate-50 rounded-lg"><p class="text-slate-500">52W Low</p><p class="font-semibold">$${(stock.low - 20).toFixed(2)}</p></div>
      <div class="p-3 bg-slate-50 rounded-lg"><p class="text-slate-500">Mkt Cap</p><p class="font-semibold">$1.2T</p></div>
      <div class="p-3 bg-slate-50 rounded-lg"><p class="text-slate-500">P/E Ratio</p><p class="font-semibold">23.5</p></div>
    `;
  }

  // Line chart
  const ctx = document.getElementById('stock-chart').getContext('2d');
  const history = stock.history || [];
  const labels = history.map(h => h.date);
  const lineValues = history.map(h => h.price);
  if (window.stockChart) window.stockChart.destroy();
  window.stockChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: `${stock.symbol} Trend`,
        data: lineValues,
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.25)',
        fill: true,
        pointRadius: 0,
        tension: 0.3,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: false, ticks: { callback: v => `$${v}` } } }
    }
  });

  // OHLC candlestick chart
  const ohlcCtx = document.getElementById('stock-ohlc-chart').getContext('2d');
  const candleData = history.map(h => ({
    x: h.date,
    o: h.o,
    h: h.h,
    l: h.l,
    c: h.c
  }));

  if (window.ohlcChart) window.ohlcChart.destroy();
  window.ohlcChart = new Chart(ohlcCtx, {
    type: 'candlestick',
    data: {
      datasets: [{
        label: `${stock.symbol} OHLC`,
        data: candleData,
        borderColor: '#2563eb',
        borderWidth: 1,
        color: {
          up: '#22c55e',
          down: '#ef4444',
          unchanged: '#6b7280'
        }
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { type: 'time', time: { parser: 'HH:mm', unit: 'hour', round: 'hour', tooltipFormat: 'HH:mm' }, adapters: { date: { locale: 'en' } } },
        y: { beginAtZero: false }
      }
    }
  });
};

/* Load prefs on settings page */
const manageSettings = () => {
  const currency = document.getElementById('pref-currency');
  const notifications = document.getElementById('pref-notifications');
  const saveBtn = document.getElementById('save-preferences');
  if (!currency || !notifications || !saveBtn) return;

  const saved = JSON.parse(localStorage.getItem('stock-settings') || '{}');
  currency.value = saved.currency || 'USD';
  notifications.value = saved.notifications || 'enabled';

  saveBtn.addEventListener('click', () => {
    localStorage.setItem('stock-settings', JSON.stringify({ currency: currency.value, notifications: notifications.value }));
    showToast('Preferences saved');
  });
};

/* Toast */
const showToast = (message) => {
  let toast = document.getElementById('toast-message');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast-message';
    toast.className = 'fixed bottom-5 right-5 bg-slate-900 text-white px-4 py-2 rounded-lg shadow-lg opacity-0 transition-opacity duration-300';
    document.body.appendChild(toast);
  }
  toast.innerText = message;
  toast.classList.add('opacity-100');
  setTimeout(() => toast.classList.remove('opacity-100'), 1800);
};

/* Page initialization */
const boot = async () => {
  setActiveNav();
  inViewReveal();

  renderHomeMarket();
  updateCounters();
  await renderWatchlist();

  try {
    await refreshMarketData();
  } catch (e) {
    console.warn('Refresh marketdata failed', e);
  }

  if (document.getElementById('market-overview-cards')) {
    renderDashboardOverview();
    renderStockCards();
    const searchInput = document.getElementById('search-stock');
    const clearBtn = document.getElementById('clear-filters');
    const refreshBtn = document.getElementById('refresh-data');

    if (searchInput) {
      searchInput.addEventListener('input', e => renderStockCards(e.target.value));
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        renderStockCards();
      });
    }
    if (refreshBtn) {
      refreshBtn.addEventListener('click', refreshMarketData);
    }
  }

  if (document.getElementById('stock-chart')) {
    await renderStockDetails();
  }

  manageSettings();
};

document.addEventListener('DOMContentLoaded', boot);
