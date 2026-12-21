import { useState } from 'react';
import { KeyRound, LogOut, Save } from 'lucide-react';
import { PageHeader, Panel } from '../../components/admin/AdminUI';
import { Field, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { request, tokenStore } from '../../services/api';

export default function AccountAdmin() {
  const { admin, setAdmin, logout } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ name: admin.name, email: admin.email });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState('');
  const [errors, setErrors] = useState({});

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy('profile');
    try {
      const d = await request('/auth/profile', { method: 'PUT', body: profile, auth: true });
      setAdmin(d.admin);
      toast('Profile updated');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    setErrors({});
    if (pw.newPassword !== pw.confirm) return setErrors({ confirm: 'Passwords do not match' });
    setBusy('pw');
    try {
      const d = await request('/auth/password', { method: 'PUT', body: { currentPassword: pw.currentPassword, newPassword: pw.newPassword }, auth: true });
      tokenStore.set(d.token);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setErrors(err.errors || {});
      toast(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <PageHeader title="My account" actions={<button type="button" className="btn-outline" onClick={logout}><LogOut className="h-4 w-4" /> Log out</button>} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Profile">
          <form onSubmit={saveProfile} className="space-y-4">
            <Field label="Name">{(id) => <input id={id} className="input" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />}</Field>
            <Field label="Login email">{(id) => <input id={id} type="email" className="input" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} />}</Field>
            <button className="btn-dark" disabled={busy === 'profile'}>{busy === 'profile' ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save profile</button>
          </form>
        </Panel>
        <Panel title="Change password">
          <form onSubmit={changePw} className="space-y-4">
            <Field label="Current password" error={errors.currentPassword}>{(id) => <input id={id} type="password" autoComplete="current-password" className="input" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} />}</Field>
            <Field label="New password" error={errors.newPassword} hint="8+ characters with upper and lower case letters and a number.">{(id) => <input id={id} type="password" autoComplete="new-password" className="input" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} />}</Field>
            <Field label="Confirm new password" error={errors.confirm}>{(id) => <input id={id} type="password" autoComplete="new-password" className="input" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} />}</Field>
            <button className="btn-dark" disabled={busy === 'pw'}>{busy === 'pw' ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />} Change password</button>
          </form>
        </Panel>
      </div>
    </>
  );
}
