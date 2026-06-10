import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Navbar from './components/Navbar';
import Auth from './components/Auth';
import CarCard from './components/CarCard';
import ListerDashboard from './components/ListerDashboard';
import RenterDashboard from './components/RenterDashboard';
import ChatInterface from './components/ChatInterface';
import AiAssistant from './components/AiAssistant';
import SettingsPanel from './components/SettingsPanel';
import { Sparkles, SlidersHorizontal, Search, Settings, ShieldAlert, Cpu } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [activeTab, setActiveTab] = useState('home'); // home, auth, renter-bookings, cart, lister-cars, lister-bookings, chat
  
  // Database states
  const [cars, setCars] = useState([]);
  const [loadingCars, setLoadingCars] = useState(true);
  const [cart, setCart] = useState([]);
  const [activeChatCarOwner, setActiveChatCarOwner] = useState(null);

  // Settings Modal State
  const [showSettings, setShowSettings] = useState(false);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [transmissionFilter, setTransmissionFilter] = useState('');
  const [fuelTypeFilter, setFuelTypeFilter] = useState('');

  // 1. Check current auth status and load profile
  useEffect(() => {
    if (!supabase) return;

    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        await fetchProfile(session.user.id);
      }
    };
    
    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          await fetchProfile(session.user.id);
        } else {
          setUser(null);
          setProfile(null);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // 2. Load cars from Supabase
  useEffect(() => {
    fetchCars();
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) throw error;
      setProfile(data);
    } catch (err) {
      console.error("Error loading profile:", err);
    }
  };

  const fetchCars = async () => {
    if (!supabase) {
      setLoadingCars(false);
      return;
    }
    setLoadingCars(true);
    try {
      const { data, error } = await supabase
        .from('cars')
        .select('*, profiles:profiles(full_name)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCars(data || []);
    } catch (err) {
      console.error("Error loading cars:", err);
    } finally {
      setLoadingCars(false);
    }
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
      setCart([]);
      setActiveTab('home');
    }
  };

  // Cart actions
  const handleAddToCart = (car) => {
    if (!user) {
      setActiveTab('auth');
      return;
    }
    
    if (profile?.role !== 'renter') {
      alert("Faqat ijarachi akkauntlari avtomobil buyurtma qila oladi!");
      return;
    }

    if (cart.some(item => item.id === car.id)) return;
    setCart(prev => [...prev, car]);
    setActiveTab('cart');
  };

  const handleRemoveFromCart = (carId) => {
    setCart(prev => prev.filter(car => car.id !== carId));
  };

  const handleChatWithOwner = (car) => {
    if (!user) {
      setActiveTab('auth');
      return;
    }
    setActiveChatCarOwner({
      owner_id: car.owner_id,
      car_id: car.id
    });
    setActiveTab('chat');
  };

  // When AI Assistant selects a car (e.g. from recommendation links)
  const handleSelectCar = (car) => {
    setSearchQuery(`${car.make} ${car.model}`);
    setActiveTab('home');
    setTimeout(() => {
      const element = document.getElementById(`car-${car.id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('pulse-glow');
        setTimeout(() => element.classList.remove('pulse-glow'), 3000);
      }
    }, 500);
  };

  // Filtered cars list
  const filteredCars = cars.filter(car => {
    const query = searchQuery.toLowerCase();
    const matchesQuery = car.make.toLowerCase().includes(query) || car.model.toLowerCase().includes(query);
    const matchesTransmission = transmissionFilter ? car.transmission === transmissionFilter : true;
    const matchesFuel = fuelTypeFilter ? car.fuel_type === fuelTypeFilter : true;
    return matchesQuery && matchesTransmission && matchesFuel;
  });

  return (
    <div className="app-container">
      <Navbar 
        user={user} 
        profile={profile} 
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        cartCount={cart.length}
        onLogout={handleLogout}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="main-content">
        
        {/* Supabase Connection Warning banner */}
        {!supabase && (
          <div className="glass-panel" style={{
            background: 'rgba(244, 63, 94, 0.08)',
            borderColor: 'rgba(244, 63, 94, 0.2)',
            padding: '24px',
            borderRadius: '16px',
            textAlign: 'center',
            marginBottom: '40px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px'
          }}>
            <ShieldAlert size={48} style={{ color: 'var(--color-error)' }} />
            <div>
              <h2 style={{ marginBottom: '6px' }}>Supabase Sozlanmagan</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '600px' }}>
                Saytdan to'liq foydalanish va ma'lumotlar bazasini ulatish uchun o'zingizning Supabase va Gemini API kalitlaringizni kiriting.
              </p>
            </div>
            <button className="btn-primary" onClick={() => setShowSettings(true)}>
              <Settings size={16} /> Ulanish Sozlamalari
            </button>
          </div>
        )}

        {/* Tab content rendering */}
        {activeTab === 'home' && (
          <>
            <section className="hero">
              <h1>Kashf qiling, Band qiling, Safarga chiqing</h1>
              <p>Maksimal tejamkorlik va qulaylikka ega eng so'nggi avtomobillar ijarasi. AI yordamida tezkor tanlov.</p>
            </section>

            {/* Filter Panel */}
            <div className="glass-panel" style={{ padding: '20px', marginBottom: '32px', display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
              <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  className="input-glass" 
                  placeholder="Brend yoki modelni qidiring..."
                  style={{ paddingLeft: '48px' }}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <select 
                  className="input-glass"
                  value={transmissionFilter}
                  onChange={(e) => setTransmissionFilter(e.target.value)}
                  style={{ width: '160px', background: 'var(--bg-primary)' }}
                >
                  <option value="">Uzatmalar qutisi</option>
                  <option value="Automatic">Avtomat</option>
                  <option value="Manual">Mexanik</option>
                </select>

                <select 
                  className="input-glass"
                  value={fuelTypeFilter}
                  onChange={(e) => setFuelTypeFilter(e.target.value)}
                  style={{ width: '160px', background: 'var(--bg-primary)' }}
                >
                  <option value="">Yoqilg'i turi</option>
                  <option value="Petrol">Benzin</option>
                  <option value="Diesel">Dizel</option>
                  <option value="Electric">Elektr</option>
                  <option value="Hybrid">Gibrid</option>
                </select>

                {(searchQuery || transmissionFilter || fuelTypeFilter) && (
                  <button 
                    className="btn-secondary"
                    onClick={() => { setSearchQuery(''); setTransmissionFilter(''); setFuelTypeFilter(''); }}
                    style={{ padding: '12px' }}
                  >
                    Tozalash
                  </button>
                )}
              </div>
            </div>

            {/* Main Listings Title */}
            <h2 style={{ fontSize: '1.75rem', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Sparkles size={22} style={{ color: 'var(--color-accent)' }} /> 
              Foydalanuvchilar e'lonlari
            </h2>

            {loadingCars ? (
              <div className="cars-grid">
                {[1, 2, 3].map(n => (
                  <div key={n} className="glass-panel shimmer" style={{ height: '380px' }}></div>
                ))}
              </div>
            ) : filteredCars.length === 0 ? (
              <div className="empty-state glass-panel">
                <p>Hech qanday avtomobil topilmadi.</p>
              </div>
            ) : (
              <div className="cars-grid">
                {filteredCars.map(car => (
                  <div id={`car-${car.id}`} key={car.id}>
                    <CarCard 
                      car={car} 
                      currentUser={user} 
                      userProfile={profile}
                      onAddToCart={handleAddToCart}
                      onChatWithOwner={handleChatWithOwner}
                      isInCart={cart.some(item => item.id === car.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'auth' && (
          <Auth 
            onAuthSuccess={(u, p) => {
              setUser(u);
              setProfile(p);
              setActiveTab('home');
            }}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {(activeTab === 'cart' || activeTab === 'renter-bookings') && (
          <RenterDashboard 
            user={user} 
            profile={profile} 
            cart={cart}
            setCart={setCart}
            onRemoveFromCart={handleRemoveFromCart}
            onChatWithOwner={handleChatWithOwner}
            viewMode={activeTab === 'cart' ? 'cart' : 'bookings'}
          />
        )}

        {(activeTab === 'lister-cars' || activeTab === 'lister-bookings') && (
          <ListerDashboard 
            user={user} 
            profile={profile}
            onChatWithOwner={(car) => {
              setActiveChatCarOwner({
                owner_id: car.owner_id,
                car_id: car.id
              });
              setActiveTab('chat');
            }}
          />
        )}

        {activeTab === 'chat' && (
          <ChatInterface 
            user={user} 
            activeChatCarOwner={activeChatCarOwner} 
          />
        )}

      </main>

      {/* Floating AI Assistant Panel */}
      {supabase && (
        <AiAssistant 
          onOpenSettings={() => setShowSettings(true)} 
          onSelectCar={handleSelectCar}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Settings Modal Overlay */}
      <SettingsPanel 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        onSave={() => fetchCars()}
      />
    </div>
  );
}
