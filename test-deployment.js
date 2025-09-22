#!/usr/bin/env node

/**
 * Test script for deployed Fake News Verifier Backend
 * Usage: node test-deployment.js <service-url>
 */

const fetch = require('node-fetch');

const SERVICE_URL = process.argv[2];

if (!SERVICE_URL) {
  console.error('Usage: node test-deployment.js <service-url>');
  console.error('Example: node test-deployment.js https://your-service-url.run.app');
  process.exit(1);
}

async function testEndpoint(url, method = 'GET', body = null) {
  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    console.log(`Testing ${method} ${url}...`);
    const response = await fetch(url, options);
    const data = await response.text();

    console.log(`Status: ${response.status} ${response.statusText}`);
    
    if (response.headers.get('content-type')?.includes('application/json')) {
      console.log('Response:', JSON.parse(data));
    } else {
      console.log('Response:', data);
    }
    
    console.log('---');
    return response.ok;
  } catch (error) {
    console.error(`Error testing ${url}:`, error.message);
    console.log('---');
    return false;
  }
}

async function runTests() {
  console.log('🧪 Testing Fake News Verifier Backend Deployment');
  console.log(`🌐 Service URL: ${SERVICE_URL}`);
  console.log('='.repeat(50));

  const tests = [
    {
      name: 'Health Check',
      test: () => testEndpoint(`${SERVICE_URL}/health`)
    },
    {
      name: 'Text Verification',
      test: () => testEndpoint(`${SERVICE_URL}/api/verify`, 'POST', {
        content: 'Breaking: Scientists discover new planet in our solar system',
        contentType: 'text'
      })
    },
    {
      name: 'Cache Stats (may fail in production)',
      test: () => testEndpoint(`${SERVICE_URL}/api/verify/cache-stats`)
    },
    {
      name: 'Invalid Request (should return 400)',
      test: () => testEndpoint(`${SERVICE_URL}/api/verify`, 'POST', {
        invalidField: 'test'
      })
    },
    {
      name: '404 Test',
      test: () => testEndpoint(`${SERVICE_URL}/nonexistent`)
    }
  ];

  let passed = 0;
  let total = tests.length;

  for (const { name, test } of tests) {
    console.log(`\n🔍 ${name}`);
    const success = await test();
    if (success) {
      console.log('✅ PASSED');
      passed++;
    } else {
      console.log('❌ FAILED');
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`📊 Test Results: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('🎉 All tests passed! Deployment is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the logs above for details.');
  }

  console.log('\n📝 Next Steps:');
  console.log('1. Update your browser extension to use this API URL');
  console.log('2. Test the extension with real content');
  console.log('3. Monitor the service logs for any issues');
  console.log(`4. View logs: gcloud logs tail --service=fake-news-verifier-backend`);
}

runTests().catch(console.error);
