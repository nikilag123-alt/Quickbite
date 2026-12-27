import { money } from './utils.js';

let toastTimer;

// Create an HTML element safely
function createElement(tag, className, text = '') {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    element.textContent = text;
    return element;
}

// Safely display image URLs
function setImage(img, url) {
    if (
        typeof url === 'string' &&
        /^https?:\/\//i.test(url)
    ) {
        img.src = url;
    } else {
        img.alt = 'Image unavailable';
    }
}

// Toast notification
export function showToast(message) {
    const toast = document.querySelector('#toast');

    if (!toast) return;

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Render menu
export function renderMenu(items, target) {
    if (!target) return;

    target.replaceChildren();

    if (!items.length) {
        target.appendChild(
            createElement(
                'p',
                'loading',
                'No bites found. Try another search.'
            )
        );
        return;
    }

    items.forEach(item => {
        const card = createElement('article', 'food-card');
        card.dataset.cardId = item.id;

        const link = createElement('a', 'food-card-link');
        link.href = `details.html?id=${encodeURIComponent(item.id)}`;
        link.setAttribute('aria-label', `View ${item.name} details`);

        const imageBox = createElement('div', 'food-image');

        const img = document.createElement('img');
        setImage(img, item.image_url);
        img.alt = item.name;
        img.loading = 'lazy';

        const tag = createElement(
            'span',
            'food-tag',
            item.is_available ? 'Available' : 'Unavailable'
        );

        imageBox.append(img, tag);

        const info = createElement('div', 'food-info');
        const meta = createElement('div', 'food-meta');

        meta.append(
            createElement('span', '', item.category || ''),
            createElement('span', '', '✦ QuickBite pick')
        );

        const name = createElement('h3', '', item.name);
        const description = createElement(
            'p',
            '',
            item.description || ''
        );

        const bottom = createElement('div', 'food-bottom');

        bottom.append(
            createElement('span', 'price', money(item.price)),
            createElement('span', 'details-hint', 'View details ↗')
        );

        info.append(meta, name, description, bottom);
        link.append(imageBox, info);

        const button = createElement(
            'button',
            'add-btn',
            item.tag || 'QuickBite pick'
        );

        button.dataset.action = 'add';
        button.dataset.id = item.id;
        button.disabled = !item.is_available;
        button.setAttribute('aria-label', `Add ${item.name} to bag`);

        card.append(link, button);
        target.appendChild(card);
    });
}

// Render cart
export function renderCart(cart, elements) {
    const { count, total, box } = elements;

    if (count) {
        count.textContent = cart.reduce(
            (sum, item) => sum + item.qty,
            0
        );
    }

    if (total) {
        total.textContent = money(
            cart.reduce(
                (sum, item) => sum + item.price * item.qty,
                0
            )
        );
    }

    if (!box) return;

    box.replaceChildren();

    if (!cart.length) {
        box.appendChild(
            createElement(
                'p',
                'empty-cart',
                'Your bag is taking a little nap. Add something tasty!'
            )
        );
        return;
    }

    cart.forEach(item => {
        const row = createElement('div', 'cart-row');
        const info = document.createElement('div');

        info.append(
            createElement('strong', '', item.name),
            createElement(
                'small',
                '',
                `${money(item.price)} × ${item.qty}`
            )
        );

        const button = createElement(
            'button',
            'remove-btn',
            'Remove'
        );

        button.dataset.action = 'remove';
        button.dataset.id = item.id;

        row.append(info, button);
        box.appendChild(row);
    });
}

// Render orders
// Render orders with printable receipts
export function renderOrders(orders, box) {
    if (!box) return;

    box.replaceChildren();

    if (!orders.length) {
        const empty = createElement('div', 'orders-empty');

        empty.append(
            createElement('span', 'empty-symbol', '✳'),
            createElement('h3', '', 'No orders just yet.'),
            createElement(
                'p',
                '',
                'Your next favourite meal is waiting to be picked.'
            )
        );

        const link = createElement('a', 'primary-btn', 'Explore the menu ↗');
        link.href = 'menu.html';

        empty.appendChild(link);
        box.appendChild(empty);
        return;
    }

    orders.forEach(order => {
        const card = createElement('article', 'order-card');
        const top = createElement('div', 'order-card-top');
        const orderInfo = document.createElement('div');

        orderInfo.append(
            createElement('span', 'order-number', `ORDER #${order.id}`),
            createElement('p', '', new Date(order.date).toLocaleString())
        );

        top.append(
            orderInfo,
            createElement('span', 'order-status', '✓ Placed')
        );

        const lines = createElement('div', 'order-lines');

        order.items.forEach(item => {
            const line = document.createElement('div');

            line.append(
                createElement('span', '', `${item.name} × ${item.qty}`),
                createElement('strong', '', money(item.price * item.qty))
            );

            lines.appendChild(line);
        });

        const totalBox = createElement('div', 'order-card-total');

        totalBox.append(
            createElement('span', '', 'Order total'),
            createElement('strong', '', money(order.total))
        );

        // Print receipt button
        const printButton = createElement(
            'button',
            'primary-btn',
            'Print Receipt ↗'
        );

        printButton.type = 'button';

        printButton.addEventListener('click', () => {
            const receiptWindow = window.open('', '_blank');

            if (!receiptWindow) {
                showToast('Please allow pop-ups to print your receipt.');
                return;
            }

            const escapeHTML = value =>
                String(value).replace(/[&<>"']/g, char => ({
                    '&': '&amp;',
                    '<': '&lt;',
                    '>': '&gt;',
                    '"': '&quot;',
                    "'": '&#39;'
                })[char]);

            const itemRows = order.items.map(item => `
                <tr>
                    <td>${escapeHTML(item.name)} × ${item.qty}</td>
                    <td>${money(item.price * item.qty)}</td>
                </tr>
            `).join('');

            receiptWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>QuickBite Receipt</title>
                    <style>
                        body {
                            font-family: Arial, sans-serif;
                            max-width: 600px;
                            margin: 40px auto;
                            padding: 25px;
                            color: #101b2b;
                        }

                        h1 {
                            text-align: center;
                            font-size: 32px;
                        }

                        .subtitle {
                            text-align: center;
                            color: #777;
                        }

                        hr {
                            border: 0;
                            border-top: 1px solid #ddd;
                            margin: 20px 0;
                        }

                        table {
                            width: 100%;
                            border-collapse: collapse;
                        }

                        td {
                            padding: 12px 5px;
                            border-bottom: 1px solid #eee;
                        }

                        td:last-child {
                            text-align: right;
                        }

                        .total {
                            text-align: right;
                            font-size: 22px;
                            font-weight: bold;
                        }

                        .footer {
                            text-align: center;
                            margin-top: 35px;
                            color: #777;
                        }

                        @media print {
                            button {
                                display: none;
                            }
                        }
                    </style>
                </head>
                <body>
                    <h1>QuickBite.</h1>
                    <p class="subtitle">Eat well. Feel good. Repeat.</p>

                    <hr>

                    <p><strong>Order ID:</strong> #${escapeHTML(order.id)}</p>
                    <p><strong>Date:</strong> ${escapeHTML(new Date(order.date).toLocaleString())}</p>
                    <p><strong>Status:</strong> Placed</p>

                    <hr>

                    <table>
                        ${itemRows}
                    </table>

                    <hr>

                    <p class="total">Total: ${money(order.total)}</p>

                    <div class="footer">
                        Thank you for choosing QuickBite!
                    </div>

                    <script>
                        window.onload = function() {
                            window.print();
                        };
                    <\/script>
                </body>
                </html>
            `);

            receiptWindow.document.close();
        });

        card.append(top, lines, totalBox, printButton);
        box.appendChild(card);
    });
}

// Render item details
export function renderDetails(item, box) {
    if (!box) return;

    box.replaceChildren();

    if (!item) {
        const notFound = createElement('div', 'not-found');

        const link = createElement(
            'a',
            'primary-btn',
            'Back to menu ↗'
        );

        link.href = 'menu.html';

        notFound.append(
            createElement('p', 'eyebrow', 'OOPS, WRONG TURN'),
            createElement('h1', '', 'Item not found.'),
            createElement(
                'p',
                '',
                'That bite is not on our menu. Explore the menu to find another favourite.'
            ),
            link
        );

        box.appendChild(notFound);
        return;
    }

    const imageBox = createElement('div', 'detail-image');
    const img = document.createElement('img');

    setImage(img, item.image_url);
    img.alt = item.name;

    imageBox.appendChild(img);

    const copy = createElement('div', 'detail-copy');

    copy.append(
        createElement(
            'p',
            'eyebrow',
            `${item.category || ''} · ${item.is_available ? 'Available' : 'Unavailable'}`
        ),
        createElement('h1', '', item.name),
        createElement('p', '', item.description || ''),
        createElement('strong', 'detail-price', money(item.price))
    );

    const button = createElement(
        'button',
        'primary-btn',
        item.is_available ? 'Add to your bag ↗' : 'Unavailable'
    );

    button.dataset.action = 'add';
    button.dataset.id = item.id;
    button.disabled = !item.is_available;

    copy.append(
        button,
        createElement(
            'p',
            'detail-note',
            'Fresh picks. Feel-good flavours. QuickBite style.'
        )
    );

    box.append(imageBox, copy);
}

// Modal functions
export function openModal(modal) {
    if (modal) {
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');

        modal.querySelector('[data-action="confirm-order"]')?.focus();
    }
}

export function closeModal(modal) {
    if (modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
    }
}