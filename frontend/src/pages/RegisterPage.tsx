import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      showToast('Welcome to V³! Your account is ready.');
      navigate('/account');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[78vh] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-white border border-[#E5E0D6] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo size="lg" />
          <h1 className="font-serif text-3xl text-[#111111] pt-2">Create Account</h1>
          <p className="text-xs text-[#6E6A63]">Join the V³ house for seamless shopping & previews.</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-2.5">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { key: 'full_name', label: 'Full Name', type: 'text' },
            { key: 'email', label: 'Email Address', type: 'email' },
            { key: 'phone', label: 'Phone Number', type: 'tel' },
            { key: 'password', label: 'Password (min 6 characters)', type: 'password' },
            { key: 'confirm_password', label: 'Confirm Password', type: 'password' },
          ].map(({ key, label, type }) => (
            <div key={key}>
              <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A63] mb-1.5">
                {label}
              </label>
              <input
                type={type}
                required
                minLength={type === 'password' ? 6 : undefined}
                value={(form as any)[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
              />
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors disabled:opacity-60"
          >
            {submitting ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>

        <div className="text-center text-xs text-[#6E6A63] pt-2 border-t border-[#E5E0D6]">
          Already registered?{' '}
          <Link to="/login" className="text-[#111111] font-semibold underline underline-offset-4">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};
