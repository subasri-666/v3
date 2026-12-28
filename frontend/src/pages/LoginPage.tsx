import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}`);
      if (user.role === 'admin' && from === '/account') {
        navigate('/admin');
      } else {
        navigate(from);
      }
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-white border border-[#E5E0D6] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo size="lg" />
          <h1 className="font-serif text-3xl text-[#111111] pt-2">Sign In</h1>
          <p className="text-xs text-[#6E6A63]">Access your orders, wishlist, and private concierge.</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-2.5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] tracking-[0.2em] uppercase text-[#6E6A63]">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-[11px] text-[#A68646] hover:text-[#111111]"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Signing In…' : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-xs text-[#6E6A63] pt-2 border-t border-[#E5E0D6]">
          New to V³?{' '}
          <Link to="/register" className="text-[#111111] font-semibold underline underline-offset-4">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
};
