import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ChevronRight,
  Upload,
  Download,
  LogOut,
  Bell,
  Palette,
  Shield,
  Mail,
  Pencil,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/lib/AuthProvider';
import { ImportTripsDialog } from '../components/ImportTripsDialog';

export function ProfilePage() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [showImport, setShowImport] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName = profile?.display_name || user?.user_metadata?.full_name || null;
  const email = user?.email ?? null;
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;
  const initial = (displayName || email || '?').charAt(0).toUpperCase();
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/', { replace: true });
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen">
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-border/50 safe-top"
      >
        <div className="max-w-2xl mx-auto px-6 py-5">
          <p className="text-[11px] font-bold tracking-[0.2em] uppercase">
            <span className="gradient-text">You</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight leading-tight">Profile & settings</h1>
        </div>
      </motion.header>

      <div className="max-w-2xl mx-auto px-6 py-6 space-y-6">
        {/* Profile header card */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br from-[#FFF3E0] via-[#FFF9F0] to-[#E8F4EC] ring-1 ring-[#F4A261]/25 sticker"
        >
          <div className="absolute -bottom-8 -right-4 text-[8rem] opacity-[0.08] select-none pointer-events-none">
            ⛺
          </div>
          <div className="relative flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName ?? ''}
                className="w-16 h-16 rounded-full shadow-sm object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center text-white shadow-sm font-bold text-2xl">
                {initial}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-extrabold truncate leading-tight">
                {displayName ?? 'Add your name'}
              </h2>
              {email && <p className="text-sm text-muted-foreground truncate">{email}</p>}
              {memberSince && (
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#D88138] mt-1.5">
                  Since {memberSince}
                </p>
              )}
            </div>
            <button
              type="button"
              disabled
              title="Profile editing is coming soon"
              className="shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-muted-foreground bg-white/70 ring-1 ring-border/60 opacity-60 cursor-not-allowed"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit
            </button>
          </div>
        </motion.section>

        {/* Travel tools */}
        <SectionCard title="Travel tools" delay={0.1}>
          <Row
            icon={<Upload className="w-4 h-4" />}
            label="Import trips"
            sublabel="From TripIt, Google Calendar, or Apple Calendar"
            onClick={() => setShowImport(true)}
          />
          <Row
            icon={<Download className="w-4 h-4" />}
            label="Export my data"
            sublabel="Coming soon"
            disabled
          />
        </SectionCard>

        {/* Preferences */}
        <SectionCard title="Preferences" delay={0.15}>
          <Row
            icon={<Bell className="w-4 h-4" />}
            label="Notifications"
            sublabel="Coming soon"
            disabled
          />
          <Row
            icon={<Palette className="w-4 h-4" />}
            label="Appearance"
            sublabel="Coming soon"
            disabled
          />
          <Row
            icon={<Shield className="w-4 h-4" />}
            label="Sharing & privacy"
            sublabel="Coming soon"
            disabled
          />
        </SectionCard>

        {/* About */}
        <SectionCard title="About" delay={0.2}>
          <Row
            icon={<Mail className="w-4 h-4" />}
            label="Send feedback"
            sublabel="hello@planitdamnit.app"
            onClick={() => {
              window.location.href =
                'mailto:hello@planitdamnit.app?subject=PlanItDamnIt%20feedback';
            }}
          />
          <Row
            icon={<Sparkles className="w-4 h-4" />}
            label="App version"
            sublabel={appVersion()}
          />
        </SectionCard>

        {/* Sign out */}
        <motion.button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          whileTap={{ scale: 0.98 }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl text-sm font-bold text-[#C43C1F] bg-white/80 ring-1 ring-[#D94F32]/30 hover:bg-[#D94F32]/10 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <LogOut className="w-4 h-4" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </motion.button>

        <p className="text-center text-[11px] text-muted-foreground/70 pt-2">
          Made for people who love the getting-there as much as the getting-there.
        </p>
      </div>

      <ImportTripsDialog open={showImport} onClose={() => setShowImport(false)} />
    </div>
  );
}

function SectionCard({
  title,
  children,
  delay = 0,
}: {
  title: string;
  children: ReactNode;
  delay?: number;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
    >
      <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-2 px-1">
        {title}
      </h3>
      <div className="rounded-2xl bg-white/80 ring-1 ring-border/50 overflow-hidden divide-y divide-border/40 shadow-sm">
        {children}
      </div>
    </motion.section>
  );
}

function Row({
  icon,
  label,
  sublabel,
  onClick,
  disabled,
}: {
  icon?: ReactNode;
  label: string;
  sublabel?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const interactive = !!onClick && !disabled;
  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors ${
        interactive ? 'hover:bg-muted/40 active:bg-muted/60' : 'cursor-default'
      } ${disabled ? 'opacity-60' : ''}`}
    >
      {icon && (
        <span className="shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-[#F4A261]/15 to-[#E76F51]/15 text-[#D88138] flex items-center justify-center">
          {icon}
        </span>
      )}
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold truncate">{label}</span>
        {sublabel && (
          <span className="block text-xs text-muted-foreground truncate mt-0.5">{sublabel}</span>
        )}
      </span>
      {interactive && <ChevronRight className="shrink-0 w-4 h-4 text-muted-foreground" />}
    </button>
  );
}

function appVersion(): string {
  const v = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env
    ?.VITE_APP_VERSION;
  if (typeof v === 'string' && v.length > 0) return v;
  return '0.1.0 · dev';
}
