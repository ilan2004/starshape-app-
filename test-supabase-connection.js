/**
 * Test Supabase Connection
 * Run this script to verify your Supabase credentials are working
 * 
 * Usage: node test-supabase-connection.js
 */

require('dotenv').config();

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

console.log('=== Supabase Connection Test ===\n');

// Check environment variables
console.log('1. Checking environment variables...');
if (!SUPABASE_URL) {
  console.error('❌ EXPO_PUBLIC_SUPABASE_URL is not set in .env file');
  process.exit(1);
}
if (!SUPABASE_ANON_KEY) {
  console.error('❌ EXPO_PUBLIC_SUPABASE_ANON_KEY is not set in .env file');
  process.exit(1);
}

console.log('✅ Environment variables found');
console.log(`   URL: ${SUPABASE_URL}`);
console.log(`   Key: ${SUPABASE_ANON_KEY.substring(0, 20)}...`);
console.log();

// Test REST API endpoint
console.log('2. Testing REST API connection...');
fetch(`${SUPABASE_URL}/rest/v1/`, {
  headers: {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
  },
})
  .then(response => {
    console.log(`   Status: ${response.status} ${response.statusText}`);
    if (response.ok) {
      console.log('✅ REST API is reachable');
    } else {
      console.error('❌ REST API returned error status');
    }
    return response.text();
  })
  .then(text => {
    console.log(`   Response: ${text.substring(0, 100)}...`);
    console.log();
    
    // Test auth endpoint
    console.log('3. Testing Auth API connection...');
    return fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
      },
    });
  })
  .then(response => {
    console.log(`   Status: ${response.status} ${response.statusText}`);
    if (response.ok) {
      console.log('✅ Auth API is reachable');
    } else {
      console.error('❌ Auth API returned error status');
    }
    return response.text();
  })
  .then(text => {
    console.log(`   Response: ${text.substring(0, 100)}...`);
    console.log();
    
    // Test users table access
    console.log('4. Testing database access (users table)...');
    return fetch(`${SUPABASE_URL}/rest/v1/users?select=count`, {
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
    });
  })
  .then(response => {
    console.log(`   Status: ${response.status} ${response.statusText}`);
    if (response.ok) {
      console.log('✅ Database is accessible');
    } else if (response.status === 404) {
      console.error('❌ Users table not found - run migrations first');
    } else {
      console.error('❌ Database access failed');
    }
    return response.text();
  })
  .then(text => {
    console.log(`   Response: ${text.substring(0, 100)}...`);
    console.log();
    console.log('=== Test Complete ===');
  })
  .catch(error => {
    console.error('\n❌ Connection test failed:');
    console.error(error.message);
    console.error('\nPossible issues:');
    console.error('- Check your internet connection');
    console.error('- Verify SUPABASE_URL is correct');
    console.error('- Verify SUPABASE_ANON_KEY is correct');
    console.error('- Check if Supabase is down: https://status.supabase.com');
    process.exit(1);
  });
