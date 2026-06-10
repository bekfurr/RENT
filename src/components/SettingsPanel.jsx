import React, { useState } from 'react';
import { X, Shield, Eye, EyeOff, Check, AlertCircle } from 'lucide-react';
import { getSupabaseCredentials, updateSupabaseCredentials } from '../supabaseClient';
import { getGeminiApiKey, updateGeminiApiKey } from '../geminiClient';

export default function SettingsPanel({ isOpen, onClose, onSave }) {
  const currentSupabase = getSupabaseCredentials();
  const currentGemini = getGeminiApiKey();

  const [supabaseUrl, setSupabaseUrl] = useState(currentSupabase.url);
  const [supabaseKey, setSupabaseKey] = useState(currentSupabase.key);
  const [geminiKey, setGeminiKey] = useState(currentGemini);

  const [showSupaKey, setShowSupaKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);

    if (!supabaseUrl || !supabaseKey) {
      setError("Supabase URL va Anon Key talab qilinadi!");
      return;
    }

    // Update keys
    const supaSuccess = updateSupabaseCredentials(supabaseUrl, supabaseKey);
    updateGeminiApiKey(geminiKey);

    if (supaSuccess) {
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onSave(); // Notify parent component
        onClose();
        // Force refresh to reload the supabase instance and fetch data
        window.location.reload();
      }, 1000);
    } else {
      setError("Supabase mijozini sozlashda xatolik yuz berdi. Iltimos, ma'lumotlarni tekshiring.");
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel">
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield style={{ color: 'var(--color-accent)' }} /> 
            API & Database Sozlamalari
          </h2>
          <button className="settings-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: 'var(--color-accent)' }}>Supabase Sozlamalari</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Supabase URL</label>
                <input
                  type="url"
                  className="input-glass"
                  placeholder="https://your-project-id.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Supabase Anon Key</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showSupaKey ? "text" : "password"}
                    className="input-glass"
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    required
                    style={{ paddingRight: '48px' }}
                  />
                  <button
                    type="button"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer'
                    }}
                    onClick={() => setShowSupaKey(!showSupaKey)}
                  >
                    {showSupaKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: 'var(--color-accent)' }}>Gemini AI Sozlamalari</h3>
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Gemini API Key</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showGeminiKey ? "text" : "password"}
                  className="input-glass"
                  placeholder="AIzaSy..."
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  style={{ paddingRight: '48px' }}
                />
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer'
                  }}
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                >
                  {showGeminiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                Gemini API kaliti avtomobil suratlarini avtomatik tahlil qilish (autofill) va AI ijara yordamchisi (AI recommendation) uchun kerak. Kalitni <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--color-accent)', textDecoration: 'underline' }}>Google AI Studio</a>'dan bepul olishingiz mumkin.
              </p>
            </div>
          </div>

          {error && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--color-error)',
              background: 'rgba(244, 63, 94, 0.1)',
              padding: '12px',
              borderRadius: '8px',
              fontSize: '0.9rem'
            }}>
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          {saved && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--color-success)',
              background: 'rgba(16, 185, 129, 0.1)',
              padding: '12px',
              borderRadius: '8px',
              fontSize: '0.9rem'
            }}>
              <Check size={16} />
              Sozlamalar saqlandi! Sahifa yangilanmoqda...
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '8px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Bekor qilish
            </button>
            <button type="submit" className="btn-primary">
              Saqlash
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
