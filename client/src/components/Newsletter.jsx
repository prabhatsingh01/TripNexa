import { useState } from 'react';
import { Mail, Send } from 'lucide-react';
import { api } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { Spinner } from './ui';

export default function Newsletter() {
  const { settings } = useSettings();
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S{2,}$/.test(email)) return setState({ status: 'error', message: 'Please enter a valid email address.' });
    setState({ status: 'loading', message: '' });
    try {
      const d = await api.post('/newsletter', { email });
      setState({ status: 'success', message: d.message });
      setEmail('');
    } catch (err) {
      setState({ status: 'error', message: err.message });
    }
  };

  return (
    <section className="container-x py-16 sm:py-20" aria-labelledby="newsletter-title">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-navy via-navy-800 to-navy-700 px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-sky/20 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-accent/20 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-sky"><Mail className="h-6 w-6" /></span>
          <h2 id="newsletter-title" className="text-3xl font-extrabold text-white sm:text-4xl">{settings.home.newsletterTitle || 'Get travel deals in your inbox'}</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">{settings.home.newsletterSubtitle}</p>
          <form onSubmit={submit} className="mx-auto mt-8 flex max-w-lg flex-col gap-2 sm:flex-row" noValidate>
            <label htmlFor="newsletter-email" className="sr-only">Email address</label>
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="min-h-12 flex-1 rounded-full border border-white/15 bg-white/10 px-5 text-white placeholder:text-slate-400 focus:border-sky focus:outline-none"
            />
            <button type="submit" className="btn-primary min-h-12 px-6" disabled={state.status === 'loading'}>
              {state.status === 'loading' ? <Spinner /> : <Send className="h-4 w-4" />} Subscribe
            </button>
          </form>
          {state.message && (
            <p className={`mt-3 text-sm font-medium ${state.status === 'error' ? 'text-rose-300' : 'text-emerald-300'}`} role="status">{state.message}</p>
          )}
        </div>
      </div>
    </section>
  );
}
