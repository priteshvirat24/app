import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, Edit } from 'lucide-react';

export default function KPIs() {
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState(null);
  const [formData, setFormData] = useState({ name: '', unit: '', frequency: 'weekly' });

  useEffect(() => {
    fetchKpis();
  }, []);

  const fetchKpis = async () => {
    try {
      const response = await axios.get(`${API}/kpis`);
      setKpis(response.data);
    } catch (error) {
      toast.error('Failed to fetch KPIs');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingKpi) {
        await axios.put(`${API}/kpis/${editingKpi.id}`, formData);
        toast.success('KPI updated');
      } else {
        await axios.post(`${API}/kpis`, formData);
        toast.success('KPI added');
      }
      setDialogOpen(false);
      setFormData({ name: '', unit: '', frequency: 'weekly' });
      setEditingKpi(null);
      fetchKpis();
    } catch (error) {
      toast.error('Operation failed');
    }
  };

  const handleEdit = (kpi) => {
    setEditingKpi(kpi);
    setFormData({ name: kpi.name, unit: kpi.unit, frequency: kpi.frequency });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this KPI?')) return;
    try {
      await axios.delete(`${API}/kpis/${id}`);
      toast.success('KPI deleted');
      fetchKpis();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-8">
      <div className="px-4 md:px-8 max-w-7xl mx-auto py-8">
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-slate-900 mb-2">
              KPIs
            </h1>
            <p className="text-sm text-slate-600 uppercase tracking-wide font-medium">
              Define metrics to track
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingKpi(null);
                  setFormData({ name: '', unit: '', frequency: 'weekly' });
                }}
                data-testid="add-kpi-button"
                className="h-12 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow"
              >
                <Plus size={20} className="mr-2" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-sm">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase">
                  {editingKpi ? 'Edit KPI' : 'Add KPI'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600">KPI Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="e.g., Sprint Speed"
                    data-testid="kpi-name-input"
                    className="h-14 border-2 border-slate-200 rounded-sm mt-2"
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600">Unit</Label>
                  <Input
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    required
                    placeholder="e.g., seconds, kg, cm"
                    data-testid="kpi-unit-input"
                    className="h-14 border-2 border-slate-200 rounded-sm mt-2"
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="submit-kpi-button"
                  className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow"
                >
                  {editingKpi ? 'Update' : 'Add'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center text-slate-600 font-medium">Loading...</div>
        ) : kpis.length === 0 ? (
          <div className="text-center py-12" data-testid="no-kpis-message">
            <p className="text-slate-600 font-medium uppercase tracking-wide">No KPIs yet. Add your first KPI.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.id}
                className="bg-white border border-slate-200 p-4 rounded-sm shadow-sm flex justify-between items-center card-hover"
                data-testid={`kpi-card-${kpi.id}`}
              >
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{kpi.name}</h3>
                  <p className="text-sm text-slate-500 uppercase tracking-wide font-medium mt-1">
                    Unit: {kpi.unit}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleEdit(kpi)}
                    variant="ghost"
                    size="sm"
                    data-testid={`edit-kpi-${kpi.id}`}
                    className="hover:bg-slate-100"
                  >
                    <Edit size={18} />
                  </Button>
                  <Button
                    onClick={() => handleDelete(kpi.id)}
                    variant="ghost"
                    size="sm"
                    data-testid={`delete-kpi-${kpi.id}`}
                    className="hover:bg-red-50 text-red-600"
                  >
                    <Trash2 size={18} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}