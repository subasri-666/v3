import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { BrandLogo } from '../components/BrandLogo';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devResetUrl, setDevResetUrl] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
      if (data.dev_reset_url) {
        setDevResetUrl(data.dev_reset_url);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-14">
      <div className="w-full max-w-md bg-white border border-[#E5E0D6] p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo size="md" />
          <h1 className="font-serif text-3xl text-[#111111] pt-2">Forgot Password</h1>
          <p className="text-xs text-[#6E6A63]">
            Enter your registered email to receive a password reset link.
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs px-4 py-2.5">
            {error}
          </div>
        )}
        {message && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-4 py-3 space-y-2">
            <p>{message}</p>
            {devResetUrl && (
              <p className="pt-1 border-t border-emerald-200">
                <strong>Dev Mode Link:</strong>{' '}
                <a href={devResetUrl} className="underline">
                  Reset Password Now
                </a>
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#D9D2C5] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#111111] text-white text-[11px] tracking-[0.22em] uppercase font-semibold hover:bg-[#C8A96A] transition-colors"
          >
            {submitting ? 'Sending…' : 'Request Reset Link'}
          </button>
        </form>

        <div className="text-center text-xs">
          <Link to="/login" className="text-[#6E6A63] hover:text-[#111111] underline underline-offset-4">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};
