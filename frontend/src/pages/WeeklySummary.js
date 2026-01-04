import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { Download, ChevronLeft, ChevronRight } from 'lucide-react';

export default function WeeklySummary() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(null);

  useEffect(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    setWeekStart(start.toISOString().split('T')[0]);
  }, []);

  useEffect(() => {
    if (weekStart) {
      fetchSummary();
    }
  }, [weekStart]);

  const fetchSummary = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/entries/weekly-summary?week_start=${weekStart}`);
      setSummary(response.data);
    } catch (error) {
      toast.error('Failed to load summary');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await axios.get(`${API}/entries/export?week_start=${weekStart}`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `kpi_data_${weekStart}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Data exported');
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const changeWeek = (days) => {
    const current = new Date(weekStart);
    current.setDate(current.getDate() + days);
    setWeekStart(current.toISOString().split('T')[0]);
  };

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
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-slate-900 mb-2">
              Weekly Summary
            </h1>
            <p className="text-sm text-slate-600 uppercase tracking-wide font-medium">
              {summary?.week_start} to {summary?.week_end}
            </p>
          </div>
          <Button
            onClick={handleExport}
            data-testid="export-button"
            className="h-12 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow"
          >
            <Download size={20} className="mr-2" />
            Export
          </Button>
        </div>

        <div className="flex justify-center gap-4 mb-6">
          <Button
            onClick={() => changeWeek(-7)}
            variant="outline"
            data-testid="previous-week-button"
            className="h-12 border-2 border-slate-200 hover:border-slate-900 rounded-sm"
          >
            <ChevronLeft size={20} />
          </Button>
          <Button
            onClick={() => changeWeek(7)}
            variant="outline"
            data-testid="next-week-button"
            className="h-12 border-2 border-slate-200 hover:border-slate-900 rounded-sm"
          >
            <ChevronRight size={20} />
          </Button>
        </div>

        {!summary || summary.summary.length === 0 ? (
          <div className="text-center py-12" data-testid="no-data-message">
            <p className="text-slate-600 font-medium uppercase tracking-wide">No data for this week</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border border-slate-200 rounded-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                      Athlete
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                      Group
                    </th>
                    {summary.kpis.map((kpi) => (
                      <th
                        key={kpi.id}
                        className="text-left px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200"
                      >
                        {kpi.name}<br/>
                        <span className="text-slate-400 font-normal">({kpi.unit})</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {summary.summary.map((row) => (
                    <tr key={row.athlete_id} className="border-b border-slate-100 hover:bg-slate-50/50">
                      <td className="px-4 py-3 text-sm font-medium text-slate-900">{row.athlete_name}</td>
                      <td className="px-4 py-3 text-sm text-slate-600">{row.athlete_group || '-'}</td>
                      {summary.kpis.map((kpi) => {
                        const kpiData = row.kpis[kpi.id];
                        const hasValue = kpiData?.value;
                        return (
                          <td
                            key={kpi.id}
                            className={`px-4 py-3 text-sm font-mono ${
                              hasValue ? 'text-slate-900 font-medium' : 'text-slate-300'
                            }`}
                          >
                            {hasValue ? kpiData.value : '-'}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-4">
              {summary.summary.map((row) => (
                <div
                  key={row.athlete_id}
                  className="bg-white border border-slate-200 p-4 rounded-sm shadow-sm"
                  data-testid={`athlete-summary-${row.athlete_id}`}
                >
                  <h3 className="font-bold text-lg text-slate-900 mb-1">{row.athlete_name}</h3>
                  {row.athlete_group && (
                    <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-3">
                      {row.athlete_group}
                    </p>
                  )}
                  <div className="space-y-2">
                    {summary.kpis.map((kpi) => {
                      const kpiData = row.kpis[kpi.id];
                      const hasValue = kpiData?.value;
                      return (
                        <div key={kpi.id} className="flex justify-between items-center py-2 border-b border-slate-100 last:border-0">
                          <span className="text-sm text-slate-600">{kpi.name}</span>
                          <span className={`text-sm font-mono ${
                            hasValue ? 'text-slate-900 font-medium' : 'text-slate-300'
                          }`}>
                            {hasValue ? `${kpiData.value} ${kpi.unit}` : '-'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}