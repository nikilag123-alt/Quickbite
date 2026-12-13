async function loadMenu() {
    try {
        const res = await fetch("./menu.json");

        const menu = await res.json();

        const menuContainer = document.getElementById("menu");

        menuContainer.innerHTML = menu.map(item => `
            <div class="food-card">
                <h3>${item.name}</h3>
                <p>Category: ${item.category}</p>
                <p>Price: ₹${item.price}</p>
                <p>${item.available ? "Available" : "Unavailable"}</p>
            </div>
        `).join("");

    } catch (error) {
        console.error("Error loading menu:", error);
    }
}

loadMenu();