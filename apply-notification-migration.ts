/**
 * Script to apply the notification enhancements migration to Supabase
 * Run this script to set up the new notification triggers
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Missing Supabase credentials in .env file');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function applyMigration() {
    try {
        console.log('📦 Reading migration file...');

        const migrationPath = path.join(__dirname, 'supabase', 'migrations', '006_notification_enhancements.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

        console.log('🚀 Applying migration to Supabase...');
        console.log('⚠️  Note: This requires admin/service role permissions');
        console.log('');
        console.log('Please apply this migration manually using one of these methods:');
        console.log('');
        console.log('Method 1: Supabase Dashboard');
        console.log('  1. Go to https://supabase.com/dashboard');
        console.log('  2. Select your project');
        console.log('  3. Navigate to SQL Editor');
        console.log('  4. Click "New Query"');
        console.log('  5. Copy and paste the contents of:');
        console.log(`     ${migrationPath}`);
        console.log('  6. Click "Run"');
        console.log('');
        console.log('Method 2: Supabase CLI');
        console.log('  1. Install Supabase CLI: npm install -g supabase');
        console.log('  2. Link your project: supabase link');
        console.log('  3. Push migration: supabase db push');
        console.log('');
        console.log('📄 Migration file location:');
        console.log(`   ${migrationPath}`);

    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

applyMigration();
