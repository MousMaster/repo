// Test to get real IP and geolocation
import { createServer } from 'http';

const server = createServer((req, res) => {
  const ip = req.socket.remoteAddress || req.connection.remoteAddress || req.headers['x-forwarded-for'];
  console.log('\n=== Your Connection Info ===');
  console.log('IP Address:', ip);
  console.log('Type:', typeof ip);
  
  // Test the geolocation API
  fetch(`http://ip-api.com/json/${ip}`)
    .then(r => r.json())
    .then(data => {
      console.log('\n=== Geolocation Data ===');
      console.log('Status:', data.status);
      console.log('Country:', data.country || 'Unknown');
      console.log('City:', data.city || 'Unknown');
      console.log('Region:', data.regionName || 'Unknown');
      console.log('Latitude:', data.lat || 0);
      console.log('Longitude:', data.lon || 0);
      res.end(JSON.stringify(data, null, 2));
    })
    .catch(err => {
      console.error('Error:', err.message);
      res.statusCode = 500;
      res.end(JSON.stringify({ error: err.message }, null, 2));
    });
});

server.listen(3001, () => {
  console.log('\nTest server running on http://localhost:3001');
  console.log('Visit this URL in your browser to see your real geolocation data\n');
});