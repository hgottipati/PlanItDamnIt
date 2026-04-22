import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, Mountain, Compass, Mail, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/lib/AuthProvider';
import { useNavigate } from 'react-router-dom';

type Mode = 'signin' | 'signup';

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    setInfo('');
    setConfirm('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    if (mode === 'signup') {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);

    if (mode === 'signin') {
      const err = await signIn(email, password);
      setLoading(false);
      if (err) setError(err);
      else navigate('/', { replace: true });
      return;
    }

    const result = await signUp(email, password);
    setLoading(false);
    if (result.error !== null) {
      setError(result.error);
      return;
    }
    if (result.needsEmailConfirmation) {
      setInfo(`We sent a confirmation link to ${email}. Click it to activate your account, then come back and sign in.`);
      setMode('signin');
      setPassword('');
      setConfirm('');
    } else {
      navigate('/', { replace: true });
    }
  }

  const isSignup = mode === 'signup';

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-10">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12, delay: 0.2 }}
            className="text-7xl mb-6"
          >
            🌲
          </motion.div>
          <h1 className="text-4xl font-bold tracking-tight mb-3">PlanItDamnIt</h1>
          <p className="text-muted-foreground text-lg">Your adventures, organized.</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-white rounded-3xl p-8 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
        >
          {/* Segmented sign-in / sign-up toggle */}
          <div className="relative grid grid-cols-2 bg-muted/60 rounded-2xl p-1 mb-7">
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              className="absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-xl bg-white shadow-sm"
              style={{ left: isSignup ? 'calc(50% + 0.125rem)' : '0.25rem' }}
            />
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className={`relative z-10 py-2 rounded-xl text-sm font-semibold transition-colors ${
                !isSignup ? 'text-foreground' : 'text-muted-foreground'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`relative z-10 py-2 rounded-xl text-sm font-semibold transition-colors ${
                isSignup ? 'text-foreground' : 'text-muted-foreground'
              }`}
            >
              Sign Up
            </button>
          </div>

          {!isSignup && (
            <div className="space-y-3 mb-8">
              {[
                { icon: MapPin, text: 'Plan trips with detailed itineraries' },
                { icon: Mountain, text: 'Track tasks and stay organized' },
                { icon: Compass, text: 'Access from any device, anywhere' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center flex-shrink-0">
                    <item.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm text-foreground">{item.text}</span>
                </motion.div>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  autoFocus
                  autoComplete="email"
                  inputMode="email"
                  enterKeyHint={isSignup ? 'next' : 'go'}
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSignup ? 'At least 6 characters' : 'Your password'}
                  required
                  minLength={isSignup ? 6 : undefined}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  enterKeyHint={isSignup ? 'next' : 'go'}
                  className="w-full pl-11 pr-12 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <AnimatePresence initial={false}>
              {isSignup && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <label className="block text-sm font-medium mb-2">Confirm password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Repeat your password"
                      required={isSignup}
                      minLength={6}
                      autoComplete="new-password"
                      enterKeyHint="go"
                      className="w-full pl-11 pr-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-xl"
              >
                {error}
              </motion.p>
            )}

            {info && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-start gap-2 text-sm text-[#2F8F6E] bg-[#E9F6F0] px-4 py-3 rounded-xl"
              >
                <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{info}</span>
              </motion.div>
            )}

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading
                ? isSignup
                  ? 'Creating account...'
                  : 'Signing in...'
                : isSignup
                  ? 'Create account'
                  : 'Sign In'}
            </motion.button>

            <p className="text-center text-sm text-muted-foreground pt-1">
              {isSignup ? (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-primary font-semibold hover:underline"
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="text-primary font-semibold hover:underline"
                  >
                    Create an account
                  </button>
                </>
              )}
            </p>
          </form>
        </motion.div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Your data is stored securely and only visible to you.
        </p>
      </motion.div>
    </div>
  );
}
