export const DEMO_STORAGE_KEY = 'alqasim-demo-v1';
export const DEMO_CREDENTIALS = { username: 'demo', password: 'demo123' };

export function resetDemo() {
  localStorage.removeItem(DEMO_STORAGE_KEY);
  window.location.reload();
}
