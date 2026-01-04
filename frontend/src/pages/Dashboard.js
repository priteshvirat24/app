import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { BarChart3, Users, Target, TrendingUp, AlertTriangle } from 'lucide-react';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Athletes', value: stats?.total_athletes || 0, icon: Users, color: 'bg-blue-50 text-blue-600' },
    { label: 'KPIs', value: stats?.total_kpis || 0, icon: Target, color: 'bg-green-50 text-green-600' },
    { label: 'Total Entries', value: stats?.total_entries || 0, icon: BarChart3, color: 'bg-purple-50 text-purple-600' },
    { label: 'This Week', value: stats?.entries_this_week || 0, icon: TrendingUp, color: 'bg-orange-50 text-orange-600' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600 font-medium">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      <div className="px-4 md:px-8 max-w-7xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-slate-900 mb-2">
            Dashboard
          </h1>
          <p className="text-sm text-slate-600 uppercase tracking-wide font-medium">
            Weekly KPI Overview
          </p>
        </div>

        {stats?.missing_data_count > 0 && (
          <div className="mb-6 bg-yellow-50 border-2 border-yellow-400 p-4 rounded-sm flex items-start gap-3" data-testid="missing-data-alert">
            <AlertTriangle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-bold text-yellow-900 text-sm uppercase tracking-wide">Missing Data</p>
              <p className="text-yellow-800 text-sm mt-1">
                {stats.missing_data_count} entries missing this week. Complete data collection for accurate insights.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {statCards.map((stat, index) => (
            <div
              key={index}
              className="bg-white border border-slate-200 p-4 rounded-sm shadow-sm"
              data-testid={`stat-card-${stat.label.toLowerCase().replace(' ', '-')}`}
            >
              <div className={`w-10 h-10 rounded-sm ${stat.color} flex items-center justify-center mb-3`}>
                <stat.icon size={20} />
              </div>
              <div className="text-3xl font-black font-mono text-slate-900">{stat.value}</div>
              <div className="text-xs text-slate-500 uppercase tracking-wider font-medium mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Button
            onClick={() => navigate('/entry')}
            data-testid="quick-entry-button"
            className="h-16 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow text-lg"
          >
            Quick Entry
          </Button>
          <Button
            onClick={() => navigate('/summary')}
            data-testid="view-summary-button"
            className="h-16 bg-white text-slate-900 border-2 border-slate-200 hover:border-slate-900 font-bold uppercase tracking-wider rounded-sm"
          >
            View Summary
          </Button>
        </div>
      </div>
    </div>
  );
}