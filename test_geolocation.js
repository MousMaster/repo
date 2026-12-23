// Test script to simulate external visitor with real geolocation
import fetch from 'node-fetch';

async function testTracking() {
  console.log('Testing geolocation tracking...\n');
  
  // Simulate a request that would come from an external IP
  const response = await fetch('http://localhost:4317/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ photoToken: 'test-external-visit' })
  });
  
  const result = await response.json();
  console.log('Tracking response:', result);
  
  // Now check the saved data
  const visitorsResponse = await fetch('http://localhost:4317/api/visitors');
  const visitorsData = await visitorsResponse.json();
  
  console.log('\nLast visitor data:');
  if (Array.isArray(visitorsData) && visitorsData.length > 0) {
    const lastVisitor = visitorsData[0];
    console.log(`IP: ${lastVisitor.ip}`);
    console.log(`City: ${lastVisitor.city}`);
    console.log(`Region: ${lastVisitor.region}`);
    console.log(`Country: ${lastVisitor.country}`);
    console.log(`Timestamp: ${new Date(lastVisitor.timestamp).toLocaleString()}`);
  }
}

testTracking().catch(console.error);