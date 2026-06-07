import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Zap, Mail, Lock, GraduationCap, Building2, ArrowRight, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string()
    .min(8,  'Password must be at least 8 characters')
    .max(64, 'Password must be at most 64 characters'),
  role: z.enum(['student', 'company'], { required_error: 'Please select a role' }),
});

export default function Register() {
  const [serverError, setServerError]   = useState('');
  const [pendingMessage, setPendingMessage] = useState('');
  const { login } = useAuth();
  const navigate  = useNavigate();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } =
    useForm({ resolver: zodResolver(schema), defaultValues: { role: 'student' } });

  const selectedRole = watch('role');

  const onSubmit = async (data) => {
    setServerError('');
    try {
      const res = await api.post('/auth/register', data);
      if (data.role === 'company') {
        setPendingMessage(res.data.message || 'Awaiting admin approval.');
      } else {
        login(res.data.token, res.data.user);
        navigate('/student/dashboard');
      }
    } catch (err) {
      setServerError(err.response?.data?.error || 'Registration failed. Please try again.');
    }
  };

  /* ── Pending screen ── */
  if (pendingMessage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4">
        <div className="card-accent max-w-sm w-full text-center p-8 animate-scale-in">
          <div className="w-12 h-12 rounded-full bg-warning-bg border border-warning-border/40
                          flex items-center justify-center mx-auto mb-4">
            <Clock className="w-6 h-6 text-warning-text" />
          </div>
          <h2 className="text-xl font-bold text-text-primary mb-2">Registration Submitted</h2>
          <p className="text-sm text-text-secondary mb-6">{pendingMessage}</p>
          <Link to="/login" className="btn btn-secondary w-full">Back to Sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-surface">
      {/* ── Left panel ── */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12
                      bg-surface-1 border-r border-surface-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-indigo-600 flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-bold text-text-primary">
            SkillForge<span className="text-indigo-400">AI</span>
          </span>
        </div>

        <div>
          <h1 className="text-4xl font-bold text-text-primary leading-tight mb-4">
            Your skills.<br />
            <span className="text-gradient">Now verifiable.</span>
          </h1>
          <p className="text-text-secondary text-lg leading-relaxed">
            Join as a student to earn verified skill credentials, or as a company
            to find talent that can actually perform.
          </p>

          <div className="mt-10 space-y-3">
            {[
              { icon: GraduationCap, title: 'Students', desc: 'Complete real tasks, earn skill passports, prove your abilities.' },
              { icon: Building2,     title: 'Companies', desc: 'Post business challenges, find verified talent through real work.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3 bg-surface-2 rounded-lg p-4 border border-surface-3">
                <Icon className="w-5 h-5 text-indigo-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-text-primary">{title}</p>
                  <p className="text-xs text-text-secondary mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-text-muted">© 2025 SkillForge AI</p>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm animate-scale-in">

          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-md bg-indigo-600 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="font-bold text-text-primary">
              SkillForge<span className="text-indigo-400">AI</span>
            </span>
          </div>

          <h2 className="text-2xl font-bold text-text-primary mb-1">Create your account</h2>
          <p className="text-sm text-text-secondary mb-7">Get started for free</p>

          {serverError && (
            <div className="alert-error mb-5 animate-fade-in">
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {/* Role selector */}
            <div>
              <p className="input-label">I am a...</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'student', label: 'Student',  Icon: GraduationCap },
                  { value: 'company', label: 'Company',  Icon: Building2     },
                ].map(({ value, label, Icon }) => (
                  <label
                    key={value}
                    className={`relative flex flex-col items-center gap-2 p-4 rounded-md border-2
                                cursor-pointer transition-all duration-150
                                ${selectedRole === value
                                  ? 'border-indigo-500 bg-indigo-500/10'
                                  : 'border-surface-3 bg-surface-2 hover:border-[#484f58]'
                                }`}
                  >
                    <input type="radio" value={value} className="sr-only" {...register('role')} />
                    <Icon className={`w-5 h-5 ${selectedRole === value ? 'text-indigo-400' : 'text-text-muted'}`} />
                    <span className={`text-sm font-medium ${selectedRole === value ? 'text-indigo-400' : 'text-text-secondary'}`}>
                      {label}
                    </span>
                  </label>
                ))}
              </div>
              {errors.role && <p className="input-error">{errors.role.message}</p>}
            </div>

            <div>
              <label className="input-label" htmlFor="reg-email">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  className="input-field pl-9"
                  placeholder="you@example.com"
                  {...register('email')}
                  aria-invalid={!!errors.email}
                />
              </div>
              {errors.email && <p className="input-error">{errors.email.message}</p>}
            </div>

            <div>
              <label className="input-label" htmlFor="reg-password">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  className="input-field pl-9"
                  placeholder="8–64 characters"
                  {...register('password')}
                  aria-invalid={!!errors.password}
                />
              </div>
              {errors.password && <p className="input-error">{errors.password.message}</p>}
            </div>

            {selectedRole === 'company' && (
              <div className="alert-warning animate-fade-in">
                <Clock className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>Company accounts require admin approval before accessing the platform.</span>
              </div>
            )}

            <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full mt-1">
              {isSubmitting
                ? <LoadingSpinner size="sm" />
                : <><span>Create account</span><ArrowRight className="w-4 h-4" /></>
              }
            </button>
          </form>

          <p className="text-center text-sm text-text-secondary mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
