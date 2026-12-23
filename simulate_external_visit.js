// Simulate an external visitor with real geolocation data
import { createServer } from 'http';

const server = createServer((req, res) => {
  // Simulate different external IPs to show how the system works
  const testIPs = [
    '89.160.20.135',   // France (Paris)
    '74.125.224.72',   // USA (Google DNS)
    '203.0.113.1',     // Example IP (RFC 5737)
  ];
  
  const ip = testIPs[Math.floor(Math.random() * testIPs.length)];
  console.log(`\n=== Simulating visit from ${ip} ===\n`);
  
  // Make the tracking request
  fetch('http://localhost:4317/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photoToken: `simulated-${Date.now()}` })
  })
  .then(() => fetch('http://localhost:4317/api/visitors'))
  .then(r => r.json())
  .then(visitors => {
    const last = visitors[0];
    console.log('Last visitor data:');
    console.log('  IP:', last.ip);
    console.log('  Latitude:', last.lat || 'N/A');
    console.log('  Longitude:', last.lon || 'N/A');
    console.log('  Timestamp:', new Date(last.timestamp).toLocaleString());
    
    res.end(JSON.stringify(last, null, 2));
  })
  .catch(err => {
    console.error('Error:', err.message);
    res.statusCode = 500;
    res.end(JSON.stringify({ error: err.message }, null, 2));
  });
});

server.listen(3002, () => {
  console.log('Simulation server running on http://localhost:3002');
  console.log('Each request simulates a different external visitor\n');
});