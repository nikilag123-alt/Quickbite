import { getMenu } from './api.js';
import { requireAuth } from './auth.js';
import {
    CART_KEY,
    ORDERS_KEY,
    THEME_KEY,
    readStore,
    writeStore
} from './utils.js';

import {
    showToast,
    renderMenu,
    renderCart,
    renderOrders,
    renderDetails
} from './ui.js';

// Application state
let menu = [];
let cart = readStore(CART_KEY);
let category = 'All';
let searchTimer;

// DOM selector
const $ = (selector) => document.querySelector(selector);

// HTML elements
const grid = $('#menuGrid');
const featuredGrid = $('#featuredGrid');
const searchInput = $('#searchInput');
const sortSelect = $('#sortSelect');
const filters = $('#filters');
const overlay = $('#cartOverlay');

// Theme setup
function setupTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY) || 'light';

    document.documentElement.dataset.theme = savedTheme;

    $('#themeToggle')?.addEventListener('click', () => {
        const currentTheme = document.documentElement.dataset.theme;
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.dataset.theme = newTheme;
        writeStore(THEME_KEY, newTheme);
    });
}

// Update cart
function updateCart() {
    writeStore(CART_KEY, cart);

    renderCart(cart, {
        count: $('#cartCount'),
        total: $('#cartTotal'),
        box: $('#cartItems')
    });
}

// Add items to cart
function addToCart(id) {
    const item = menu.find((food) => food.id === Number(id));

    if (!item) {
        showToast('Item not found!');
        return;
    }

    if (!item.is_available) {
        showToast('Sorry, this item is unavailable!');
        return;
    }

    const existing = cart.find((food) => food.id === item.id);

    if (existing) {
        existing.qty++;
    } else {
        cart.push({ ...item, qty: 1 });
    }

    updateCart();
    showToast('Added to your bag!');
}

// Refresh menu
function refreshMenu() {
    if (!grid) return;

    const term = (searchInput?.value || '').trim().toLowerCase();

    let filteredItems = menu.filter((item) => {
        const matchesCategory =
            category === 'All' || item.category === category;

        const matchesSearch =
            `${item.name} ${item.category} ${item.description}`
                .toLowerCase()
                .includes(term);

        return matchesCategory && matchesSearch;
    });

    if (sortSelect?.value === 'low') {
        filteredItems.sort((a, b) => a.price - b.price);
    }

    if (sortSelect?.value === 'high') {
        filteredItems.sort((a, b) => b.price - a.price);
    }

    renderMenu(filteredItems, grid);
}

// Debounced search
searchInput?.addEventListener('input', () => {
    clearTimeout(searchTimer);

    searchTimer = setTimeout(() => {
        refreshMenu();
    }, 300);
});

// Sorting
sortSelect?.addEventListener('change', refreshMenu);

// Category filters
filters?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');

    if (!button) return;

    category = button.dataset.category;

    filters.querySelectorAll('.filter').forEach((filter) => {
        filter.classList.toggle('active', filter === button);
    });

    refreshMenu();
});

// Event delegation
document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');

    if (!button) return;

    const id = Number(button.dataset.id);

    if (button.dataset.action === 'add') {
        event.preventDefault();
        addToCart(id);
    }

    if (button.dataset.action === 'remove') {
        cart = cart.filter((item) => item.id !== id);
        updateCart();
    }
});

// Load order history
function loadOrders() {
    renderOrders(readStore(ORDERS_KEY), $('#ordersList'));
}

// Place order
async function placeOrder() {
    const authenticated = await requireAuth();

    if (!authenticated) {
        return;
    }

    if (!cart.length) {
        showToast('Your bag is empty!');
        return;
    }

    const orders = readStore(ORDERS_KEY);

    const order = {
        id: Date.now().toString().slice(-7),
        date: new Date().toISOString(),
        items: cart.map((item) => ({ ...item })),
        total: cart.reduce(
            (sum, item) => sum + item.price * item.qty,
            0
        )
    };

    orders.unshift(order);
    writeStore(ORDERS_KEY, orders);

    cart = [];
    updateCart();
    loadOrders();

    overlay?.classList.remove('open');

    showToast('Order placed successfully!');
}
// Cart panel
$('#cartButton')?.addEventListener('click', () => {
    overlay?.classList.add('open');
});

$('#closeCart')?.addEventListener('click', () => {
    overlay?.classList.remove('open');
});

overlay?.addEventListener('click', (event) => {
    if (event.target === overlay) {
        overlay.classList.remove('open');
    }
});

$('#checkoutButton')?.addEventListener('click', placeOrder);

// Initialize application
async function init() {
        // Protect the Orders page
    if (location.pathname.endsWith('orders.html')) {
        const authenticated = await requireAuth();

        if (!authenticated) return;
    }
    setupTheme();
    updateCart();
    loadOrders();

    // Active navigation
    document.querySelectorAll('.navbar nav a').forEach((link) => {
        const currentPage =
            location.pathname.split('/').pop() || 'index.html';

        link.classList.toggle(
            'active',
            link.getAttribute('href') === currentPage
        );
    });

    try {
        menu = await getMenu();

        refreshMenu();

        if (featuredGrid) {
            renderMenu(menu.slice(0, 3), featuredGrid);
        }

        const popularGrid = $('#popularGrid');

        if (popularGrid) {
            const popularItems = [...menu]
                .sort((a, b) => b.price - a.price)
                .slice(0, 3);

            renderMenu(popularItems, popularGrid);
        }

        // Product details page
        const detailBox = $('#detailContent');

        if (detailBox) {
            const params = new URLSearchParams(location.search);
            const id = Number(params.get('id'));

            const selectedItem = menu.find((item) => item.id === id);

            renderDetails(selectedItem, detailBox);
        }

    } catch (error) {
        console.error('QuickBite loading error:', error);

        if (grid) {
    const message = document.createElement('p');

    message.className = 'loading';
    message.textContent = 'Unable to load menu. Please use Live Server.';

    grid.replaceChildren(message);
}

        if ($('#detailContent')) {
            renderDetails(null, $('#detailContent'));
        }
    }
}

// Start application
init();