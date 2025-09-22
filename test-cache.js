// Test caching functionality
const fetch = require('node-fetch');

async function testCaching() {
  console.log('🧪 Testing Cache Functionality...\n');

  const testContent = 'The Earth is flat and vaccines cause autism';
  const requestBody = {
    content: testContent,
    contentType: 'text'
  };

  try {
    // First request - should be cache miss
    console.log('1. First request (should be cache miss)...');
    const start1 = Date.now();
    const response1 = await fetch('http://localhost:3001/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });
    const data1 = await response1.json();
    const time1 = Date.now() - start1;
    
    console.log('   Cached:', data1.cached);
    console.log('   Verdict:', data1.verdict);
    console.log('   Time:', time1 + 'ms');

    // Second request - should be cache hit
    console.log('\n2. Second request (should be cache hit)...');
    const start2 = Date.now();
    const response2 = await fetch('http://localhost:3001/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });
    const data2 = await response2.json();
    const time2 = Date.now() - start2;
    
    console.log('   Cached:', data2.cached);
    console.log('   Verdict:', data2.verdict);
    console.log('   Time:', time2 + 'ms');

    // Performance comparison
    console.log('\n📊 Performance Comparison:');
    console.log('   First request (API call):', time1 + 'ms');
    console.log('   Second request (cached):', time2 + 'ms');
    console.log('   Speed improvement:', Math.round((time1 / time2) * 100) / 100 + 'x faster');

    if (data2.cached) {
      console.log('\n✅ Caching is working correctly!');
    } else {
      console.log('\n⚠️ Caching might not be working as expected');
    }

  } catch (error) {
    console.error('❌ Cache test failed:', error.message);
  }
}

testCaching();
