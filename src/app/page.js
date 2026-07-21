"use client";
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import AuthScreen from '@/components/AuthScreen';
import GameScreen from '@/components/GameScreen';

export default function Home() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  if (loading) {
    return (
      <div className="w-full h-screen bg-black flex items-center justify-center text-[var(--gold)] font-bold text-2xl animate-pulse font-[family-name:var(--font-main)]">
        Loading...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen onLogin={setSession} />;
  }

  return <GameScreen session={session} onLogout={handleLogout} />;
}
