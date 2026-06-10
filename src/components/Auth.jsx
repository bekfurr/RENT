import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import { LogIn, UserPlus, ShieldAlert, KeyRound } from 'lucide-react';

export default function Auth({ onAuthSuccess, onOpenSettings }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('renter'); // renter or lister
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleAuth = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!supabase) {
      setErrorMsg("Iltimos, avval tizimni ishlatish uchun Supabase sozlamalarini o'rnating!");
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // Sign Up Flow
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (data?.user) {
          // Add details to profiles table
          const { error: profileError } = await supabase
            .from('profiles')
            .insert([
              {
                id: data.user.id,
                full_name: fullName,
                role: role,
                avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`
              }
            ]);

          if (profileError) {
            console.error("Profile insertion failed:", profileError);
            setErrorMsg("Profil yaratishda xatolik: " + profileError.message);
            setLoading(false);
            return;
          }

          setInfoMsg("Muvaffaqiyatli ro'yxatdan o'tdingiz! Iltimos, elektron pochtangizni tasdiqlang yoki to'g'ridan-to'g'ri tizimga kiring.");
          setIsSignUp(false);
        }
      } else {
        // Login Flow
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        if (data?.user) {
          // Fetch profile to verify
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();

          if (profileError) {
            // Fallback: If auth exists but profile does not, let's create a default renter profile
            const fallbackName = email.split('@')[0];
            const { data: newProfile, error: insError } = await supabase
              .from('profiles')
              .insert([{ id: data.user.id, full_name: fallbackName, role: 'renter' }])
              .select()
              .single();
            
            if (insError) {
              throw new Error("Profil ma'lumoti topilmadi va yaratib bo'lmadi.");
            }
            onAuthSuccess(data.user, newProfile);
          } else {
            onAuthSuccess(data.user, profile);
          }
        }
      }
    } catch (err) {
      console.error("Auth error:", err);
      setErrorMsg(err.message || "Xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass-panel pulse-glow">
        <div className="auth-tabs">
          <button
            className={`auth-tab ${!isSignUp ? 'active' : ''}`}
            onClick={() => { setIsSignUp(false); setErrorMsg(''); setInfoMsg(''); }}
          >
            Kirish
          </button>
          <button
            className={`auth-tab ${isSignUp ? 'active' : ''}`}
            onClick={() => { setIsSignUp(true); setErrorMsg(''); setInfoMsg(''); }}
          >
            Ro'yxatdan o'tish
          </button>
        </div>

        {!supabase && (
          <div style={{
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            <ShieldAlert size={32} style={{ color: 'var(--color-warning)', marginBottom: '8px' }} />
            <h4 style={{ color: '#fff', marginBottom: '4px' }}>Supabase ulanmagan</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
              Ilovani ishlatishdan oldin Supabase ulanish ma'lumotlarini kiritishingiz kerak.
            </p>
            <button type="button" className="btn-primary" onClick={onOpenSettings} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              <KeyRound size={16} /> Sozlamalarni ochish
            </button>
          </div>
        )}

        <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {isSignUp && (
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                F.I.SH (To'liq ismingiz)
              </label>
              <input
                type="text"
                className="input-glass"
                placeholder="E.g. Ali Valiyev"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required={isSignUp}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Elektron pochta (Email)
            </label>
            <input
              type="email"
              className="input-glass"
              placeholder="E.g. user@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Parol
            </label>
            <input
              type="password"
              className="input-glass"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {isSignUp && (
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Akkaunt turi
              </label>
              <div className="role-selector">
                <div
                  className={`role-option ${role === 'renter' ? 'active' : ''}`}
                  onClick={() => setRole('renter')}
                >
                  <h4>Ijarachi</h4>
                  <p>Moshina ijaraga olaman</p>
                </div>
                <div
                  className={`role-option ${role === 'lister' ? 'active' : ''}`}
                  onClick={() => setRole('lister')}
                >
                  <h4>E'lon beruvchi</h4>
                  <p>Moshina ijaraga beraman</p>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div style={{ color: 'var(--color-error)', fontSize: '0.85rem', padding: '10px', background: 'rgba(244, 63, 94, 0.1)', borderRadius: '8px' }}>
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div style={{ color: 'var(--color-success)', fontSize: '0.85rem', padding: '10px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '8px' }}>
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading || !supabase}
            style={{ width: '100%', marginTop: '8px' }}
          >
            {loading ? (
              <span className="shimmer" style={{ width: '100%', display: 'inline-block' }}>Kutilmoqda...</span>
            ) : isSignUp ? (
              <>
                <UserPlus size={18} /> Ro'yxatdan o'tish
              </>
            ) : (
              <>
                <LogIn size={18} /> Tizimga kirish
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
