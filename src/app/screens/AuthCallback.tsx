import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';

export function AuthCallback() {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          console.error('Auth callback error:', error);
          setErrorMessage(error.message);
          return;
        }
      }

      navigate('/', { replace: true });
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
      <div className="text-center">
        <div className="text-5xl mb-4">🌲</div>
        {errorMessage ? (
          <div className="space-y-3">
            <p className="text-red-600 font-medium">Sign in failed</p>
            <p className="text-sm text-muted-foreground max-w-md">{errorMessage}</p>
            <button
              onClick={() => navigate('/login', { replace: true })}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <p className="text-muted-foreground">Signing you in...</p>
        )}
      </div>
    </div>
  );
}
