// Simulate an external request with real IP
import { createServer } from 'http';

const server = createServer((req, res) => {
  // Simulate a request coming from Google DNS (8.8.8.8)
  const testIP = '8.8.8.8';
  
  console.log(`\n=== Simulating external visit from ${testIP} ===\n`);
  
  // Forward the request to our tracking endpoint with proper headers
  const proxyReq = http.request({
    hostname: 'localhost',
    port: 4317,
    path: '/api/track',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': testIP
    }
  }, (proxyRes) => {
    let data = '';
    proxyRes.on('data', (chunk) => data += chunk);
    proxyRes.on('end', () => {
      console.log('Tracking response:', JSON.parse(data));
      
      // Now check what was saved
      http.get('http://localhost:4317/api/visitors', (res2) => {
        let data2 = '';
        res2.on('data', (chunk) => data2 += chunk);
        res2.on('end', () => {
          const visitors = JSON.parse(data2);
          const last = visitors[0];
          console.log('\nLast visitor saved:');
          console.log('  IP:', last.ip);
          console.log('  Latitude:', last.lat);
          console.log('  Longitude:', last.lon);
          res.end(JSON.stringify(last, null, 2));
        });
      });
    });
  });
  
  proxyReq.write(JSON.stringify({ photoToken: `external-test-${Date.now()}` }));
  proxyReq.end();
});

const http = require('http');
server.listen(3003, () => {
  console.log('Test server running on http://localhost:3003');
  console.log('This simulates an external visitor\n');
});