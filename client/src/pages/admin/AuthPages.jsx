import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import Seo from '../../components/Seo';
import { Field, Logo, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

function Shell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <Seo title={title} noindex />
      <div className="relative hidden overflow-hidden bg-navy lg:block">
        <img src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=70" alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40" />
        <div className="absolute bottom-12 left-12 max-w-md text-white">
          <Logo light />
          <p className="mt-6 text-3xl font-extrabold">Manage every journey in one place.</p>
          <p className="mt-2 text-slate-300">Packages, destinations, enquiries, payments and website content.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className="input pr-11" value={value} onChange={onChange} autoComplete={autoComplete} required />
      <button type="button" className="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 place-items-center text-slate-400" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function AuthPages({ mode }) {
  const { admin, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState({ busy: false, error: '', info: '' });

  if (mode === 'login' && admin) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setState({ busy: true, error: '', info: '' });
    try {
      if (mode === 'login') {
        await login(email, password);
        navigate('/admin', { replace: true });
      } else if (mode === 'forgot') {
        const d = await api.post('/auth/forgot-password', { email });
        setState({ busy: false, error: '', info: d.message });
      } else {
        const d = await api.post('/auth/reset-password', { token: params.get('token'), password });
        setState({ busy: false, error: '', info: d.message });
        setTimeout(() => navigate('/admin/login'), 1500);
      }
    } catch (err) {
      setState({ busy: false, error: err.message, info: '' });
    }
  };

  const titles = {
    login: ['Admin login', 'Sign in to manage your website.'],
    forgot: ['Forgot password', 'We will email you a secure reset link.'],
    reset: ['Choose a new password', 'At least 8 characters with upper and lower case letters and a number.'],
  };

  return (
    <Shell title={titles[mode][0]} subtitle={titles[mode][1]}>
      <form onSubmit={submit} className="space-y-4">
        {mode !== 'reset' && (
          <Field label="Email">{(id) => (
            <div className="relative"><Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input id={id} type="email" className="input pl-10" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></div>
          )}</Field>
        )}
        {mode !== 'forgot' && (
          <Field label={mode === 'reset' ? 'New password' : 'Password'}>{(id) => <PasswordInput id={id} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'reset' ? 'new-password' : 'current-password'} />}</Field>
        )}
        {state.error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">{state.error}</p>}
        {state.info && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700" role="status">{state.info}</p>}
        <button type="submit" className="btn-dark w-full" disabled={state.busy}>
          {state.busy ? <Spinner /> : mode === 'login' ? <Lock className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
          {mode === 'login' ? 'Log in' : mode === 'forgot' ? 'Send reset link' : 'Update password'}
        </button>
        <div className="flex justify-between text-sm">
          {mode === 'login' ? <Link to="/admin/forgot-password" className="font-semibold text-sky-600">Forgot password?</Link> : <Link to="/admin/login" className="font-semibold text-sky-600">Back to login</Link>}
          <Link to="/" className="text-slate-500">Go to website</Link>
        </div>
      </form>
    </Shell>
  );
}
