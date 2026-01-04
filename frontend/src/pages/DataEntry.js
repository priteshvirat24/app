import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { Save } from 'lucide-react';

export default function DataEntry() {
  const [athletes, setAthletes] = useState([]);
  const [kpis, setKpis] = useState([]);
  const [formData, setFormData] = useState({
    athlete_id: '',
    kpi_id: '',
    value: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [athletesRes, kpisRes] = await Promise.all([
        axios.get(`${API}/athletes`),
        axios.get(`${API}/kpis`)
      ]);
      setAthletes(athletesRes.data);
      setKpis(kpisRes.data);
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${API}/entries`, formData);
      toast.success('Data saved');
      setFormData({
        athlete_id: formData.athlete_id,
        kpi_id: '',
        value: '',
        date: formData.date
      });
    } catch (error) {
      toast.error('Failed to save');
    } finally {
      setLoading(false);
    }
  };

  const selectedAthlete = athletes.find(a => a.id === formData.athlete_id);
  const selectedKpi = kpis.find(k => k.id === formData.kpi_id);

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      <div className="px-4 md:px-8 max-w-2xl mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-slate-900 mb-2">
            Data Entry
          </h1>
          <p className="text-sm text-slate-600 uppercase tracking-wide font-medium">
            Quick KPI logging
          </p>
        </div>

        {athletes.length === 0 || kpis.length === 0 ? (
          <div className="bg-yellow-50 border-2 border-yellow-400 p-6 rounded-sm" data-testid="setup-required-message">
            <p className="font-bold text-yellow-900 uppercase tracking-wide">
              Setup Required
            </p>
            <p className="text-yellow-800 mt-2">
              Please add at least one athlete and one KPI before entering data.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white border border-slate-200 p-6 rounded-sm shadow-sm">
              <div className="space-y-6">
                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600 mb-3 block">
                    Athlete
                  </Label>
                  <Select
                    value={formData.athlete_id}
                    onValueChange={(value) => setFormData({ ...formData, athlete_id: value })}
                    required
                  >
                    <SelectTrigger className="h-14 border-2 border-slate-200 rounded-sm" data-testid="athlete-select">
                      <SelectValue placeholder="Select athlete" />
                    </SelectTrigger>
                    <SelectContent>
                      {athletes.map((athlete) => (
                        <SelectItem key={athlete.id} value={athlete.id}>
                          {athlete.name} {athlete.group && `(${athlete.group})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600 mb-3 block">
                    KPI
                  </Label>
                  <Select
                    value={formData.kpi_id}
                    onValueChange={(value) => setFormData({ ...formData, kpi_id: value })}
                    required
                  >
                    <SelectTrigger className="h-14 border-2 border-slate-200 rounded-sm" data-testid="kpi-select">
                      <SelectValue placeholder="Select KPI" />
                    </SelectTrigger>
                    <SelectContent>
                      {kpis.map((kpi) => (
                        <SelectItem key={kpi.id} value={kpi.id}>
                          {kpi.name} ({kpi.unit})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedKpi && (
                  <div>
                    <Label className="text-xs uppercase tracking-wider font-bold text-slate-600 mb-3 block">
                      Value ({selectedKpi.unit})
                    </Label>
                    <input
                      type="text"
                      value={formData.value}
                      onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                      required
                      data-testid="value-input"
                      className="data-entry-input w-full focus:border-primary"
                      placeholder="Enter value"
                      autoFocus
                    />
                  </div>
                )}

                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600 mb-3 block">
                    Date
                  </Label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    data-testid="date-input"
                    className="h-14 w-full border-2 border-slate-200 focus:border-primary rounded-sm px-4 font-medium"
                  />
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || !formData.athlete_id || !formData.kpi_id || !formData.value}
              data-testid="save-entry-button"
              className="w-full h-16 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow text-xl"
            >
              <Save size={24} className="mr-3" />
              {loading ? 'Saving...' : 'Save Entry'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}