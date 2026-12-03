const API_BASE_URL = (process.env.API_URL || 'http://localhost:8000/api').replace(/\/+$/, '');

async function testConnection() {
  for (const endpoint of ['health', 'courses']) {
    const response = await fetch(`${API_BASE_URL}/${endpoint}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw new Error(`${endpoint}: HTTP ${response.status}`);
    }
    await response.json();
    console.log(`${endpoint}: OK`);
  }
}

testConnection().catch((error) => {
  console.error(`Laravel API check failed: ${error.message}`);
  console.error('Start the management system with npm run dev.');
  process.exitCode = 1;
});
