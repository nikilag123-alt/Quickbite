import { SUPABASE_URL, SUPABASE_KEY } from './supabase-config.js';

export async function getMenu() {
    try {
        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/items?select=*&is_deleted=eq.false&order=id.asc`,
            {
                method: 'GET',
                headers: {
                    'apikey': SUPABASE_KEY
                }
            }
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to fetch menu');
        }

        const items = await response.json();

        return items.map(item => ({
            ...item,
            image_url: item.image_url || item.image,
            is_available: item.is_available ?? item.available
        }));

    } catch (error) {
        console.error('Supabase error:', error);
        throw error;
    }
}