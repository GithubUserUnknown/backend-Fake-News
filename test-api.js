// Simple API test script
const fetch = require('node-fetch');

async function testAPI() {
  console.log('🧪 Testing Backend API...\n');

  try {
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const healthResponse = await fetch('http://localhost:3001/health');
    const healthData = await healthResponse.json();
    console.log('✅ Health check:', healthData);

    // Test 2: Verify endpoint with sample text
    console.log('\n2. Testing verify endpoint...');
    const verifyResponse = await fetch('http://localhost:3001/api/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content: 'Breaking: Scientists discover new planet in our solar system',
        contentType: 'text'
      })
    });

    if (!verifyResponse.ok) {
      const errorData = await verifyResponse.json();
      console.log('❌ Verify endpoint error:', errorData);
      return;
    }

    const verifyData = await verifyResponse.json();
    console.log('✅ Verify endpoint response:');
    console.log('   Verdict:', verifyData.verdict);
    console.log('   Confidence:', verifyData.confidence + '%');
    console.log('   Cached:', verifyData.cached);
    console.log('   Explanation:', verifyData.explanation?.substring(0, 100) + '...');

    // Test 3: Cache stats
    console.log('\n3. Testing cache stats...');
    const cacheResponse = await fetch('http://localhost:3001/api/verify/cache-stats');
    const cacheData = await cacheResponse.json();
    console.log('✅ Cache stats:', cacheData);

    console.log('\n🎉 All tests passed! Backend is working correctly.');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n💡 Make sure the backend server is running:');
      console.log('   npm run dev');
    }
  }
}

// Run the test
testAPI();
