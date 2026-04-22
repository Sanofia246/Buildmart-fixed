import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Building2, Eye, EyeOff, Loader2, Mail, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login }        = useAuth();
  const navigate         = useNavigate();
  const [form, setForm]  = useState({ email: '', password: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name?.split(' ')[0]}!`);
      // Role-based redirect — critical for admin to land on /admin
      if (user.role === 'admin')              navigate('/admin',  { replace: true });
      else if (user.role === 'supplier')      navigate('/vendor', { replace: true });
      else                                    navigate('/',       { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Check credentials.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12 bg-gray-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="bg-brand-600 rounded-lg p-1.5">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-2xl font-extrabold tracking-wide">
              BUILD<span className="text-brand-600">MART</span>
            </span>
          </Link>
          <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-wide">Welcome Back</h1>
          <p className="text-gray-500 mt-1 text-sm">Sign in to your BuildMart account</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type="email" value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  required autoFocus className="input-field pl-10" placeholder="you@example.com" />
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-1.5 block">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input type={showPwd ? 'text' : 'password'} value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  required className="input-field pl-10 pr-10" placeholder="Enter your password" />
                <button type="button" onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</> : 'Sign In'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-gray-100 space-y-2 text-center text-sm text-gray-500">
            <p>No account? <Link to="/register" className="text-brand-600 font-semibold hover:underline">Create one free</Link></p>
            <p>Are you a supplier? <Link to="/vendor-signup" className="text-brand-600 font-semibold hover:underline">Register here</Link></p>
          </div>

          {/* Demo credentials */}
          <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-100 text-xs text-amber-700 space-y-0.5">
            <p className="font-semibold">Demo Admin Login:</p>
            <p>📧 admin@buildmart.in &nbsp;&nbsp; 🔑 Admin@123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
