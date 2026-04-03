import { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export function SupabaseTest() {
  const [testResults, setTestResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runTests = async () => {
    setLoading(true);
    const results: any = {
      configured: false,
      connection: false,
      tables: {},
      errors: []
    };

    try {
      // Test 1: Check if configured
      results.configured = isSupabaseConfigured();
      results.supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'NOT SET';
      results.hasAnonKey = !!import.meta.env.VITE_SUPABASE_ANON_KEY;

      if (!results.configured) {
        results.errors.push('Supabase not configured - check .env.local file');
        setTestResults(results);
        setLoading(false);
        return;
      }

      // Test 2: Test connection
      try {
        const { data, error } = await supabase.from('contact_submissions').select('count');
        if (!error) {
          results.connection = true;
          results.tables.contact_submissions = 'OK';
        } else {
          results.errors.push(`contact_submissions: ${error.message}`);
        }
      } catch (err: any) {
        results.errors.push(`Connection error: ${err.message}`);
      }

      // Test 3: Test analytics tables
      const analyticsTableTests = [
        'analytics_sessions',
        'analytics_pageviews',
        'analytics_events',
        'analytics_user_journeys',
        'analytics_daily_summary'
      ];

      for (const table of analyticsTableTests) {
        try {
          const { error } = await supabase.from(table).select('count').limit(1);
          if (!error) {
            results.tables[table] = 'OK';
          } else {
            results.tables[table] = `Error: ${error.message}`;
            results.errors.push(`${table}: ${error.message}`);
          }
        } catch (err: any) {
          results.tables[table] = `Error: ${err.message}`;
          results.errors.push(`${table}: ${err.message}`);
        }
      }

      // Test 4: Try to insert a test contact
      try {
        const { error } = await supabase
          .from('contact_submissions')
          .insert([{
            name: 'Test User',
            email: 'test@example.com',
            phone: '1234567890',
            message: 'This is a test submission',
            status: 'unread'
          }])
          .select();

        if (!error) {
          results.insertTest = 'OK - Test contact created successfully';
        } else {
          results.insertTest = `Failed: ${error.message}`;
          results.errors.push(`Insert test: ${error.message}`);
        }
      } catch (err: any) {
        results.insertTest = `Failed: ${err.message}`;
        results.errors.push(`Insert test: ${err.message}`);
      }

    } catch (err: any) {
      results.errors.push(`General error: ${err.message}`);
    }

    setTestResults(results);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] py-20">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white/5 border border-[#FFC107]/20 p-8">
          <h1 className="text-4xl text-white mb-4">🔧 Supabase Connection Test</h1>
          <p className="text-gray-400 mb-8">
            Use this page to verify your Supabase connection and diagnose issues.
          </p>

          <button
            onClick={runTests}
            disabled={loading}
            className="px-8 py-4 bg-[#FFC107] text-[#0f0f0f] hover:bg-[#FFD54F] transition-colors disabled:opacity-50 mb-8"
          >
            {loading ? 'Running Tests...' : 'Run Connection Tests'}
          </button>

          {testResults && (
            <div className="space-y-6">
              {/* Configuration */}
              <div className="bg-white/10 p-6 rounded">
                <h2 className="text-2xl text-white mb-4">
                  {testResults.configured ? '✅' : '❌'} Configuration
                </h2>
                <div className="space-y-2 text-gray-300">
                  <p>Supabase URL: <code className="bg-black/50 px-2 py-1 text-[#FFC107]">{testResults.supabaseUrl}</code></p>
                  <p>Anon Key: {testResults.hasAnonKey ? '✅ Set' : '❌ Missing'}</p>
                </div>
              </div>

              {/* Connection */}
              <div className="bg-white/10 p-6 rounded">
                <h2 className="text-2xl text-white mb-4">
                  {testResults.connection ? '✅' : '❌'} Connection Test
                </h2>
                <p className="text-gray-300">
                  {testResults.connection 
                    ? 'Successfully connected to Supabase!' 
                    : 'Failed to connect to Supabase'}
                </p>
              </div>

              {/* Tables */}
              <div className="bg-white/10 p-6 rounded">
                <h2 className="text-2xl text-white mb-4">📊 Database Tables</h2>
                <div className="space-y-2">
                  {Object.entries(testResults.tables).map(([table, status]) => (
                    <div key={table} className="flex justify-between items-center border-b border-white/10 py-2">
                      <span className="text-gray-300">{table}</span>
                      <span className={status === 'OK' ? 'text-green-400' : 'text-red-400'}>
                        {status as string}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Insert Test */}
              {testResults.insertTest && (
                <div className="bg-white/10 p-6 rounded">
                  <h2 className="text-2xl text-white mb-4">
                    {testResults.insertTest.startsWith('OK') ? '✅' : '❌'} Write Test
                  </h2>
                  <p className="text-gray-300">{testResults.insertTest}</p>
                </div>
              )}

              {/* Errors */}
              {testResults.errors.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/50 p-6 rounded">
                  <h2 className="text-2xl text-red-400 mb-4">❌ Errors Found</h2>
                  <ul className="space-y-2">
                    {testResults.errors.map((error: string, index: number) => (
                      <li key={index} className="text-red-300">• {error}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Instructions */}
              <div className="bg-blue-500/10 border border-blue-500/50 p-6 rounded">
                <h2 className="text-2xl text-blue-400 mb-4">📝 Troubleshooting</h2>
                <div className="text-gray-300 space-y-2">
                  <p><strong>If you see errors:</strong></p>
                  <ol className="list-decimal list-inside space-y-1 ml-4">
                    <li>Make sure .env.local exists in project root</li>
                    <li>Verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are correct</li>
                    <li>Check you ran the COMPLETE_SETUP.sql file in Supabase</li>
                    <li>Restart dev server: Stop (Ctrl+C) then run <code className="bg-black/50 px-2 py-1">npm run dev</code></li>
                    <li>Hard refresh browser: Ctrl+Shift+R (Windows) / Cmd+Shift+R (Mac)</li>
                  </ol>
                </div>
              </div>

              {/* Success */}
              {testResults.configured && testResults.connection && testResults.errors.length === 0 && (
                <div className="bg-green-500/10 border border-green-500/50 p-6 rounded text-center">
                  <div className="text-6xl mb-4">🎉</div>
                  <h2 className="text-3xl text-green-400 mb-2">All Tests Passed!</h2>
                  <p className="text-gray-300">Your Supabase backend is fully operational!</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
