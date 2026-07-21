"use client";
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';

export default function AuthScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setErrorMsg(error.message);
    } else {
      setErrorMsg('สมัครสมาชิกสำเร็จ! กรุณาล็อกอิน (หรือเช็คอีเมลถ้าต้องยืนยัน)');
      if (data?.session) {
        onLogin(data.session);
      }
    }
    setLoading(false);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setErrorMsg('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    } else {
      onLogin(data.session);
    }
    setLoading(false);
  };

  return (
    <div className="w-full h-full flex items-center justify-center relative overflow-hidden bg-black font-[family-name:var(--font-main)]">
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1605806616949-1e87b487cb2a?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80')] bg-cover bg-center opacity-40 blur-sm"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
      
      <motion.div 
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="glass-panel p-8 w-full max-w-md z-10 border border-[var(--gold)]/30 shadow-[0_0_50px_rgba(244,208,63,0.15)] relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent opacity-50"></div>
        
        <h1 className="text-4xl font-extrabold text-center text-[var(--gold)] mb-2 drop-shadow-[0_0_15px_var(--gold-glow)]">Merchant RPG</h1>
        <p className="text-center text-gray-400 mb-8 font-light">เข้าสู่ระบบเพื่อเริ่มตำนานการค้าของคุณ</p>
        
        {errorMsg && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-500/10 border border-red-500 text-red-400 p-3 rounded mb-4 text-sm text-center">
            {errorMsg}
          </motion.div>
        )}

        <form className="flex flex-col gap-4">
          <div>
            <label className="block text-gray-300 text-sm font-bold mb-2">อีเมล (Email)</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              className="w-full bg-black/50 border border-white/20 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--gold)] transition-colors"
              placeholder="merchant@example.com"
              required
            />
          </div>
          <div>
            <label className="block text-gray-300 text-sm font-bold mb-2">รหัสผ่าน (Password)</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              className="w-full bg-black/50 border border-white/20 rounded-lg p-3 text-white focus:outline-none focus:border-[var(--gold)] transition-colors"
              placeholder="••••••••"
              required
            />
          </div>
          
          <div className="flex gap-4 mt-4">
            <button 
              onClick={handleLogin}
              disabled={loading}
              className="flex-1 bg-[var(--gold)] hover:bg-yellow-400 text-black font-bold py-3 px-4 rounded-lg shadow-[0_0_15px_var(--gold-glow)] transition-all disabled:opacity-50"
            >
              เข้าสู่ระบบ
            </button>
            <button 
              onClick={handleSignUp}
              disabled={loading}
              className="flex-1 bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black font-bold py-3 px-4 rounded-lg transition-all disabled:opacity-50"
            >
              สมัครสมาชิก
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
