import { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trash2, Edit } from 'lucide-react';

export default function Athletes() {
  const [athletes, setAthletes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAthlete, setEditingAthlete] = useState(null);
  const [formData, setFormData] = useState({ name: '', group: '' });

  useEffect(() => {
    fetchAthletes();
  }, []);

  const fetchAthletes = async () => {
    try {
      const response = await axios.get(`${API}/athletes`);
      setAthletes(response.data);
    } catch (error) {
      toast.error('Failed to fetch athletes');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAthlete) {
        await axios.put(`${API}/athletes/${editingAthlete.id}`, formData);
        toast.success('Athlete updated');
      } else {
        await axios.post(`${API}/athletes`, formData);
        toast.success('Athlete added');
      }
      setDialogOpen(false);
      setFormData({ name: '', group: '' });
      setEditingAthlete(null);
      fetchAthletes();
    } catch (error) {
      toast.error('Operation failed');
    }
  };

  const handleEdit = (athlete) => {
    setEditingAthlete(athlete);
    setFormData({ name: athlete.name, group: athlete.group || '' });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this athlete?')) return;
    try {
      await axios.delete(`${API}/athletes/${id}`);
      toast.success('Athlete deleted');
      fetchAthletes();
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
              Athletes
            </h1>
            <p className="text-sm text-slate-600 uppercase tracking-wide font-medium">
              Manage your team roster
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingAthlete(null);
                  setFormData({ name: '', group: '' });
                }}
                data-testid="add-athlete-button"
                className="h-12 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow"
              >
                <Plus size={20} className="mr-2" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-sm">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black uppercase">
                  {editingAthlete ? 'Edit Athlete' : 'Add Athlete'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600">Name</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    data-testid="athlete-name-input"
                    className="h-14 border-2 border-slate-200 rounded-sm mt-2"
                  />
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider font-bold text-slate-600">Group/Batch</Label>
                  <Input
                    value={formData.group}
                    onChange={(e) => setFormData({ ...formData, group: e.target.value })}
                    data-testid="athlete-group-input"
                    className="h-14 border-2 border-slate-200 rounded-sm mt-2"
                  />
                </div>
                <Button
                  type="submit"
                  data-testid="submit-athlete-button"
                  className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow"
                >
                  {editingAthlete ? 'Update' : 'Add'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="text-center text-slate-600 font-medium">Loading...</div>
        ) : athletes.length === 0 ? (
          <div className="text-center py-12" data-testid="no-athletes-message">
            <p className="text-slate-600 font-medium uppercase tracking-wide">No athletes yet. Add your first athlete.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {athletes.map((athlete) => (
              <div
                key={athlete.id}
                className="bg-white border border-slate-200 p-4 rounded-sm shadow-sm flex justify-between items-center card-hover"
                data-testid={`athlete-card-${athlete.id}`}
              >
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{athlete.name}</h3>
                  {athlete.group && (
                    <p className="text-sm text-slate-500 uppercase tracking-wide font-medium mt-1">
                      {athlete.group}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleEdit(athlete)}
                    variant="ghost"
                    size="sm"
                    data-testid={`edit-athlete-${athlete.id}`}
                    className="hover:bg-slate-100"
                  >
                    <Edit size={18} />
                  </Button>
                  <Button
                    onClick={() => handleDelete(athlete.id)}
                    variant="ghost"
                    size="sm"
                    data-testid={`delete-athlete-${athlete.id}`}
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