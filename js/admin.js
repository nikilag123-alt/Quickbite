import { supabase } from './supabaseClient.js';

const $ = selector => document.querySelector(selector);

let items = [];
let currentPage = 1;
const pageSize = 5;

const form = $('#itemForm');
const table = $('#adminItems');
const message = $('#adminMessage');

function showMessage(text, error = false) {
    message.textContent = text;
    message.style.color = error ? 'red' : 'green';
}

// Check admin permission
async function checkAdmin() {
    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        location.href = 'login.html';
        return false;
    }

    if (data.user.app_metadata?.role !== 'admin') {
        document.body.innerHTML = `
            <h1>Access Denied</h1>
            <p>Admin permission is required.</p>
            <a href="index.html">Return Home</a>
        `;
        return false;
    }

    return true;
}

// Load menu items
async function loadItems() {
    const { data, error } = await supabase
        .from('items')
        .select('*')
        .order('id', { ascending: true });

    if (error) {
        showMessage(error.message, true);
        return;
    }

    items = data || [];
    renderItems();
}

// Display menu items
function renderItems() {
    const search = $('#adminSearch').value.toLowerCase();

    const filtered = items.filter(item =>
        `${item.name} ${item.category}`
            .toLowerCase()
            .includes(search)
    );

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);

    table.replaceChildren();

    if (!pageItems.length) {
        const row = document.createElement('tr');
        const cell = document.createElement('td');

        cell.colSpan = 6;
        cell.textContent = 'No menu items found.';
        row.appendChild(cell);
        table.appendChild(row);
    }

    pageItems.forEach(item => {
        const row = document.createElement('tr');

        const values = [
            item.id,
            item.name,
            item.category,
            `₹${item.price}`,
            item.is_deleted ? 'Deleted' :
                item.is_available ? 'Available' : 'Unavailable'
        ];

        values.forEach(value => {
            const cell = document.createElement('td');
            cell.textContent = value ?? '';
            row.appendChild(cell);
        });

        const actions = document.createElement('td');
        actions.className = 'admin-actions';

        if (!item.is_deleted) {
            const edit = document.createElement('button');
            edit.textContent = 'Edit';
            edit.addEventListener('click', () => editItem(item));

            const remove = document.createElement('button');
            remove.textContent = 'Delete';
            remove.addEventListener('click', () => deleteItem(item.id));

            actions.append(edit, remove);
        }

        row.appendChild(actions);
        table.appendChild(row);
    });

    $('#pageInfo').textContent = `Page ${currentPage} of ${totalPages}`;
    $('#previousPage').disabled = currentPage === 1;
    $('#nextPage').disabled = currentPage === totalPages;
}

// Save item
form.addEventListener('submit', async event => {
    event.preventDefault();

    const id = $('#itemId').value;

    const item = {
        name: $('#itemName').value.trim(),
        category: $('#itemCategory').value.trim(),
        price: Number($('#itemPrice').value),
        description: $('#itemDescription').value.trim(),
        image_url: $('#itemImage').value.trim(),
        is_available: $('#itemAvailable').checked
    };

    if (!Number.isFinite(item.price) || item.price <= 0) {
        showMessage('Enter a valid price.', true);
        return;
    }

    const button = $('#saveButton');
    button.disabled = true;

    try {
        const result = id
            ? await supabase.from('items').update(item).eq('id', id)
            : await supabase.from('items').insert(item);

        if (result.error) throw result.error;

        showMessage(id ? 'Item updated!' : 'Item added!');

        resetForm();
        await loadItems();

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
});

// Edit item
function editItem(item) {
    $('#itemId').value = item.id;
    $('#itemName').value = item.name;
    $('#itemCategory').value = item.category;
    $('#itemPrice').value = item.price;
    $('#itemDescription').value = item.description || '';
    $('#itemImage').value = item.image_url || '';
    $('#itemAvailable').checked = item.is_available;

    $('#formTitle').textContent = 'Edit Menu Item';
    $('#saveButton').textContent = 'Update Item';

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Soft delete
async function deleteItem(id) {
    if (!confirm('Hide this item from the customer menu?')) return;

    const { error } = await supabase
        .from('items')
        .update({ is_deleted: true })
        .eq('id', id);

    if (error) {
        showMessage(error.message, true);
        return;
    }

    showMessage('Item hidden successfully.');
    await loadItems();
}

// Reset form
function resetForm() {
    form.reset();
    $('#itemId').value = '';
    $('#formTitle').textContent = 'Add Menu Item';
    $('#saveButton').textContent = 'Save Item';
}

// Pagination
$('#previousPage').addEventListener('click', () => {
    if (currentPage > 1) {
        currentPage--;
        renderItems();
    }
});

$('#nextPage').addEventListener('click', () => {
    currentPage++;
    renderItems();
});

$('#adminSearch').addEventListener('input', () => {
    currentPage = 1;
    renderItems();
});

$('#cancelEdit').addEventListener('click', resetForm);

// CSV export
$('#exportCSV').addEventListener('click', () => {
    const headers = ['ID', 'Name', 'Category', 'Price', 'Available', 'Deleted'];

    const rows = items.map(item => [
        item.id,
        item.name,
        item.category,
        item.price,
        item.is_available,
        item.is_deleted
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(value =>
            `"${String(value ?? '').replace(/"/g, '""')}"`
        ).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'quickbite-menu.csv';
    link.click();

    URL.revokeObjectURL(url);
});

// Start dashboard
if (await checkAdmin()) {
    $('#cancelEdit').click();
    await loadItems();
}