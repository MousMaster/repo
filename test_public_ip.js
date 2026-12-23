// Test using your public IP to get real geolocation
const fetch = (...args) => globalThis.fetch(...args);

async function testPublicIP() {
  console.log('Testing with public IP...\n');
  
  // First, get your public IP
  const publicIPRes = await fetch('https://api.ipify.org?format=json');
  const { ip: publicIP } = await publicIPRes.json();
  console.log('Your public IP:', publicIP);
  
  // Get geolocation for that IP
  const geoRes = await fetch(`http://ip-api.com/json/${publicIP}`);
  const geoData = await geoRes.json();
  
  console.log('\nGeolocation data:');
  console.log('Status:', geoData.status);
  console.log('Country:', geoData.country || 'Unknown');
  console.log('City:', geoData.city || 'Unknown');
  console.log('Latitude:', geoData.lat || 0);
  console.log('Longitude:', geoData.lon || 0);
  
  // Now test the tracking endpoint
  const trackRes = await fetch('http://localhost:4317/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photoToken: 'public-ip-test' })
  });
  
  console.log('\nTracking response:', await trackRes.json());
}

testPublicIP().catch(console.error);