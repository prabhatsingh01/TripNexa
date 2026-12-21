import { useState } from 'react';

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
export const isPhone = (v) => /^\+?[0-9\s-]{7,18}$/.test(String(v || '').trim()) && String(v).replace(/\D/g, '').length >= 10;

/**
 * Tiny form state helper with client-side validation.
 * `validate(values)` returns an object of field -> message. Server errors can be merged with setErrors.
 */
export function useForm(initial, validate) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [message, setMessage] = useState('');

  const set = (name) => (e) => {
    const v = e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e;
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const bind = (name) => ({
    name,
    value: values[name] ?? '',
    onChange: set(name),
    'aria-invalid': errors[name] ? true : undefined,
    className: `input ${errors[name] ? 'input-error' : ''}`,
  });

  const run = async (fn) => {
    const errs = validate ? validate(values) : {};
    const clean = Object.fromEntries(Object.entries(errs).filter(([, v]) => v));
    setErrors(clean);
    if (Object.keys(clean).length) {
      setStatus('error');
      setMessage('Please fix the highlighted fields.');
      const scope = document.querySelector('[role="dialog"]') || document;
      const first = scope.querySelector(`[name="${Object.keys(clean)[0]}"]`);
      first?.focus();
      return;
    }
    setStatus('submitting');
    setMessage('');
    try {
      const res = await fn(values);
      setStatus('success');
      return res;
    } catch (err) {
      setErrors(err.errors || {});
      setStatus('error');
      setMessage(err.message);
    }
  };

  return { values, setValues, errors, setErrors, status, setStatus, message, setMessage, set, bind, run };
}
