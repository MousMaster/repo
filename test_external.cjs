// Simulate an external request with real IP
const http = require('http');

async function testExternal() {
  console.log('=== Testing External Request ===\n');
  
  // Test the geolocation API directly using fetch
  const geoRes = await fetch(`http://ip-api.com/json/8.8.8.8`);
  const geoData = await geoRes.json();
  
  console.log('Geolocation for 8.8.8.8:');
  console.log('  Status:', geoData.status);
  console.log('  Country:', geoData.country);
  console.log('  City:', geoData.city);
  console.log('  Latitude:', geoData.lat);
  console.log('  Longitude:', geoData.lon);
  
  // Now test our tracking endpoint
  const trackRes = await fetch('http://localhost:4317/api/track', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': '8.8.8.8'
    },
    body: JSON.stringify({ photoToken: 'external-test' })
  });
  
  console.log('\nTracking response:', await trackRes.json());
  
  // Check saved data
  const visitorsRes = await fetch('http://localhost:4317/api/visitors');
  const visitors = await visitorsRes.json();
  const last = visitors[0];
  
  console.log('\nLast visitor in database:');
  console.log('  IP:', last.ip);
  console.log('  Latitude:', last.lat);
  console.log('  Longitude:', last.lon);
}

testExternal().catch(console.error);