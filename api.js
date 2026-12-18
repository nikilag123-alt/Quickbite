export async function getMenu() {
  const response = await fetch(new URL('./menu.json', import.meta.url));
  if (!response.ok) throw new Error('Menu could not be loaded.');
  return response.json();
}
