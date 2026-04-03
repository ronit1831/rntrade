import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Users, Clock, MousePointerClick, Search, BarChart3 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AnalyticsData {
  topPages: Array<{ pagePath: string; count: number; lastVisit: string }>;
  topSearches: Array<{ searchQuery: string; count: number }>;
  topEvents: Array<{ eventName: string; count: number }>;
  pageTimeStats: Array<{ pagePath: string; averageTime: number; visits: number }>;
  dailyActiveUsers: number;
  timestamp: string;
}

// Helper to get analytics from Supabase
async function getSupabaseAnalytics(): Promise<AnalyticsData> {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    // Get page views
    const { data: pageviews } = await supabase
      .from('analytics_pageviews')
      .select('page_path, created_at')
      .order('created_at', { ascending: false });

    // Get events
    const { data: events } = await supabase
      .from('analytics_events')
      .select('event_name')
      .order('created_at', { ascending: false });

    // Get sessions for daily active users
    const { data: sessions } = await supabase
      .from('analytics_sessions')
      .select('user_id, started_at')
      .gte('started_at', today);

    // Process top pages
    const pageMap = new Map();
    pageviews?.forEach(pv => {
      const path = pv.page_path || '/';
      const existing = pageMap.get(path) || { count: 0, lastVisit: pv.created_at };
      pageMap.set(path, {
        count: existing.count + 1,
        lastVisit: pv.created_at > existing.lastVisit ? pv.created_at : existing.lastVisit
      });
    });
    const topPages = Array.from(pageMap.entries())
      .map(([path, data]: [string, any]) => ({
        pagePath: path,
        count: data.count,
        lastVisit: data.lastVisit
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Process top events
    const eventMap = new Map();
    events?.forEach(evt => {
      const name = evt.event_name || 'unknown';
      eventMap.set(name, (eventMap.get(name) || 0) + 1);
    });
    const topEvents = Array.from(eventMap.entries())
      .map(([name, count]) => ({ eventName: name, count: count as number }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Calculate daily active users
    const uniqueUsers = new Set(sessions?.map(s => s.user_id) || []);

    return {
      topPages,
      topSearches: [], // Can be populated if you have search tracking
      topEvents,
      pageTimeStats: [], // Can be calculated from pageview duration data
      dailyActiveUsers: uniqueUsers.size,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error fetching from Supabase:', error);
    throw error;
  }
}

export function Analytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const analyticsData = await getSupabaseAnalytics();
      setData(analyticsData);
    } catch (err) {
      console.error('Error loading analytics:', err);
      setError('Failed to load analytics. Make sure Supabase is configured correctly.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#FFC107] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-xl">Loading Analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl text-white mb-4">Analytics Not Available</h2>
          <p className="text-gray-400 mb-6">{error}</p>
          <p className="text-gray-500 text-sm mb-8">
            Make sure your .env.local file has correct VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values.
          </p>
          <button
            onClick={fetchAnalytics}
            className="px-6 py-3 bg-[#FFC107] text-[#0f0f0f] hover:bg-[#FFD54F] transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl sm:text-5xl text-white mb-2 flex items-center">
                <BarChart3 className="w-10 h-10 text-[#FFC107] mr-4" />
                Analytics Dashboard
              </h1>
              <p className="text-gray-400">
                Last updated: {data ? new Date(data.timestamp).toLocaleString() : 'N/A'}
              </p>
            </div>
            <button
              onClick={fetchAnalytics}
              className="px-6 py-3 bg-[#FFC107] text-[#0f0f0f] hover:bg-[#FFD54F] transition-colors"
            >
              Refresh
            </button>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Daily Active Users</p>
                <p className="text-4xl text-white font-bold">{data?.dailyActiveUsers || 0}</p>
              </div>
              <Users className="w-12 h-12 text-[#FFC107]" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Total Page Views</p>
                <p className="text-4xl text-white font-bold">
                  {data?.topPages.reduce((sum, page) => sum + page.count, 0) || 0}
                </p>
              </div>
              <TrendingUp className="w-12 h-12 text-[#FFC107]" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm mb-1">Total Events</p>
                <p className="text-4xl text-white font-bold">
                  {data?.topEvents.reduce((sum, event) => sum + event.count, 0) || 0}
                </p>
              </div>
              <MousePointerClick className="w-12 h-12 text-[#FFC107]" />
            </div>
          </motion.div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Top Pages */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <h2 className="text-2xl text-white mb-6 flex items-center">
              <TrendingUp className="w-6 h-6 text-[#FFC107] mr-2" />
              Top Pages
            </h2>
            <div className="space-y-4">
              {data?.topPages.length ? (
                data.topPages.map((page, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-white/10">
                    <div className="flex-1">
                      <p className="text-white">{page.pagePath || 'Unknown'}</p>
                      <p className="text-gray-400 text-sm">
                        Last visit: {new Date(page.lastVisit).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-[#FFC107] font-bold text-xl">{page.count}</div>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center py-8">No page view data yet</p>
              )}
            </div>
          </motion.div>

          {/* Average Time on Pages */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <h2 className="text-2xl text-white mb-6 flex items-center">
              <Clock className="w-6 h-6 text-[#FFC107] mr-2" />
              Average Time on Page
            </h2>
            <div className="space-y-4">
              {data?.pageTimeStats.length ? (
                data.pageTimeStats.map((page, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-white/10">
                    <div className="flex-1">
                      <p className="text-white">{page.pagePath || 'Unknown'}</p>
                      <p className="text-gray-400 text-sm">{page.visits} visits</p>
                    </div>
                    <div className="text-[#FFC107] font-bold">{formatTime(page.averageTime)}</div>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center py-8">No time data yet</p>
              )}
            </div>
          </motion.div>

          {/* Top Events */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <h2 className="text-2xl text-white mb-6 flex items-center">
              <MousePointerClick className="w-6 h-6 text-[#FFC107] mr-2" />
              Top User Actions
            </h2>
            <div className="space-y-4">
              {data?.topEvents.length ? (
                data.topEvents.map((event, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-white/10">
                    <p className="text-white flex-1">{event.eventName}</p>
                    <div className="text-[#FFC107] font-bold text-xl">{event.count}</div>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center py-8">No event data yet</p>
              )}
            </div>
          </motion.div>

          {/* Top Searches */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="bg-white/5 border border-[#FFC107]/20 p-6"
          >
            <h2 className="text-2xl text-white mb-6 flex items-center">
              <Search className="w-6 h-6 text-[#FFC107] mr-2" />
              Top Search Terms
            </h2>
            <div className="space-y-4">
              {data?.topSearches.length ? (
                data.topSearches.map((search, index) => (
                  <div key={index} className="flex items-center justify-between py-3 border-b border-white/10">
                    <p className="text-white flex-1">{search.searchQuery}</p>
                    <div className="text-[#FFC107] font-bold text-xl">{search.count}</div>
                  </div>
                ))
              ) : (
                <p className="text-gray-400 text-center py-8">No search data yet</p>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}