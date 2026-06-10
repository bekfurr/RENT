import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, MessageSquare, X, Send, Cpu, Bot, ChevronRight } from 'lucide-react';
import { getCarRecommendations } from '../geminiClient';
import { supabase } from '../supabaseClient';

export default function AiAssistant({ onOpenSettings, onSelectCar, onAddToCart }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: "Salom! Men sizning aqlli AI yordamchingizman. Sizga qanday avtomobil qiziq? Masalan, 'Menga kunlik narxi $100 gacha bo'lgan benzinli elektromobil yoki tejamkor avtomat moshina topib ber' deb yozishingiz mumkin. Men mavjud e'lonlar orasidan saralab beraman!"
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputValue.trim() || loading) return;

    const userPrompt = inputValue.trim();
    setInputValue('');
    
    // Append user message
    setMessages(prev => [...prev, { id: Date.now().toString(), sender: 'user', text: userPrompt }]);
    setLoading(true);

    try {
      // 1. Fetch available cars in DB
      const { data: cars, error } = await supabase
        .from('cars')
        .select('*, profiles(full_name)')
        .eq('status', 'available');

      if (error) throw error;

      // Clean car data to keep token count low and remove base64 bulk if present
      const cleanedCars = (cars || []).map(c => ({
        id: c.id,
        make: c.make,
        model: c.model,
        year: c.year,
        price_per_day: c.price_per_day,
        transmission: c.transmission,
        fuel_type: c.fuel_type,
        seats: c.seats,
        specs: c.specs
      }));

      // 2. Call Gemini
      const result = await getCarRecommendations(cleanedCars, userPrompt);
      
      // 3. Fetch full car details for recommended IDs
      let recommendedCars = [];
      if (result.recommendedIds && result.recommendedIds.length > 0) {
        recommendedCars = cars.filter(c => result.recommendedIds.includes(c.id));
      }

      setMessages(prev => [
        ...prev, 
        { 
          id: (Date.now() + 1).toString(), 
          sender: 'bot', 
          text: result.explanation,
          recommendations: recommendedCars
        }
      ]);
    } catch (err) {
      console.error("AI recommendation error:", err);
      let errorText = "Uzr, tavsiyalar olishda muammo yuz berdi.";
      if (err.message && err.message.includes("API kaliti sozlanmagan")) {
        errorText = "Tizimda Gemini API kaliti sozlanmagan. Iltimos, yuqoridagi Sozlamalar (tishli g'ildirak) bo'limiga kirib API kalitni kiriting.";
      } else {
        errorText += " Tafsilotlar: " + err.message;
      }
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), sender: 'bot', text: errorText, isError: true }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <button 
        className="ai-assistant-trigger pulse-glow"
        onClick={() => setIsOpen(!isOpen)}
        title="AI yordamchi"
      >
        {isOpen ? <X size={24} style={{ color: '#fff' }} /> : <Sparkles size={24} style={{ color: '#fff' }} />}
      </button>

      {/* Assistant Chat Panel */}
      {isOpen && (
        <div className="ai-assistant-chat glass-panel pulse-glow">
          
          {/* Header */}
          <div className="ai-assistant-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bot size={20} style={{ color: 'var(--color-accent)' }} />
              <div>
                <h4 style={{ fontSize: '0.95rem' }}>AI Ijara Ko'makchisi</h4>
                <span style={{ fontSize: '0.7rem', color: 'var(--color-accent)', fontWeight: '600' }}>Powered by Gemini</span>
              </div>
            </div>
            <button className="settings-btn" onClick={() => setIsOpen(false)}>
              <X size={16} />
            </button>
          </div>

          {/* Messages list */}
          <div className="ai-assistant-messages">
            {messages.map(msg => (
              <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
                <div className={`ai-bubble ${msg.sender === 'bot' ? 'bot' : 'user'}`} style={msg.isError ? { borderColor: 'var(--color-error)', background: 'rgba(244,63,94,0.05)' } : {}}>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                </div>

                {/* If bot has recommendations, show cards */}
                {msg.sender === 'bot' && msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="ai-recs">
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', paddingLeft: '4px' }}>Mos keladigan avtomobillar:</p>
                    {msg.recommendations.map(car => (
                      <div key={car.id} className="ai-rec-card" onClick={() => { onSelectCar(car); setIsOpen(false); }}>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <div style={{ width: '40px', height: '30px', borderRadius: '4px', overflow: 'hidden' }}>
                            <img src={car.image_url} alt={car.model} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800'; }} />
                          </div>
                          <div>
                            <span style={{ fontWeight: '600', textTransform: 'capitalize', color: 'var(--text-primary)' }}>{car.make} {car.model}</span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>${car.price_per_day}/kun</span>
                          </div>
                        </div>
                        <ChevronRight size={14} style={{ color: 'var(--color-accent)' }} />
                      </div>
                    ))}
                  </div>
                )}

                {msg.isError && (
                  <button 
                    className="btn-secondary"
                    onClick={() => { onOpenSettings(); setIsOpen(false); }}
                    style={{ fontSize: '0.75rem', padding: '6px 12px', width: 'fit-content', marginTop: '6px', alignSelf: 'flex-start' }}
                  >
                    Sozlamalarga o'tish
                  </button>
                )}
              </div>
            ))}

            {loading && (
              <div className="ai-bubble bot shimmer" style={{ alignSelf: 'flex-start', width: '80%', padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Cpu className="shimmer" size={14} style={{ animation: 'spin 2s linear infinite', color: 'var(--color-accent)' }} />
                  <span>Avtomobillar saralanmoqda va Gemini AI tahlil qilmoqda...</span>
                </div>
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Form */}
          <div className="ai-input-area">
            <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                className="input-glass"
                placeholder="Avtomobil talablarini yozing..."
                style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={loading}
              />
              <button type="submit" className="btn-primary" style={{ padding: '8px 12px' }} disabled={loading}>
                <Send size={14} />
              </button>
            </form>
          </div>

        </div>
      )}
      
      {/* Dynamic spinning styles for icon loading state */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
