import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, setAuthToken } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';

export default function Login({ setIsAuthenticated }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const response = await axios.post(`${API}${endpoint}`, { email, password });
      
      setAuthToken(response.data.token);
      setIsAuthenticated(true);
      toast.success(isLogin ? 'Logged in successfully' : 'Account created successfully');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white border-2 border-slate-900 p-8 rounded-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-black uppercase tracking-tight text-slate-900 mb-2">
              KPI Tracker
            </h1>
            <p className="text-sm text-slate-600 uppercase tracking-wide font-medium">
              Weekly data collection for coaches
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="email" className="text-xs uppercase tracking-wider font-bold text-slate-600">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="login-email-input"
                className="h-14 border-2 border-slate-200 focus:border-primary rounded-sm mt-2"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-xs uppercase tracking-wider font-bold text-slate-600">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                data-testid="login-password-input"
                className="h-14 border-2 border-slate-200 focus:border-primary rounded-sm mt-2"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              data-testid="login-submit-button"
              className="w-full h-12 bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-wider rounded-sm btn-shadow"
            >
              {loading ? 'Processing...' : isLogin ? 'Login' : 'Register'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              data-testid="toggle-auth-mode"
              className="text-sm text-slate-600 hover:text-slate-900 font-medium uppercase tracking-wide"
            >
              {isLogin ? 'Need an account? Register' : 'Have an account? Login'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}