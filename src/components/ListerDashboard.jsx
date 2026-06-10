import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { analyzeCarImage } from '../geminiClient';
import { Sparkles, Plus, Image as ImageIcon, Calendar, Check, X, AlertTriangle, RefreshCw } from 'lucide-react';
import CarCard from './CarCard';

export default function ListerDashboard({ user, profile, onChatWithOwner }) {
  const [myCars, setMyCars] = useState([]);
  const [incomingBookings, setIncomingBookings] = useState([]);
  const [loadingCars, setLoadingCars] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);
  
  // Form States
  const [showAddForm, setShowAddForm] = useState(false);
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [price, setPrice] = useState('');
  const [transmission, setTransmission] = useState('Automatic');
  const [fuelType, setFuelType] = useState('Petrol');
  const [seats, setSeats] = useState(5);
  const [specs, setSpecs] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState(null);
  
  // AI State
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [aiSuccess, setAiSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      fetchMyCars();
      fetchIncomingBookings();
    }
  }, [user]);

  const fetchMyCars = async () => {
    setLoadingCars(true);
    try {
      const { data, error } = await supabase
        .from('cars')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMyCars(data || []);
    } catch (err) {
      console.error("Error fetching listed cars:", err);
    } finally {
      setLoadingCars(false);
    }
  };

  const fetchIncomingBookings = async () => {
    setLoadingBookings(true);
    try {
      // Get bookings for cars owned by this lister
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          renter:profiles(full_name, avatar_url),
          car:cars(*)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Filter in JS since table relation filtering is simpler this way for client-side
      const ownerBookings = data.filter(b => b.car?.owner_id === user.id);
      setIncomingBookings(ownerBookings);
    } catch (err) {
      console.error("Error fetching incoming bookings:", err);
    } finally {
      setLoadingBookings(false);
    }
  };

  // Image change handler for AI Analysis
  const handleImageFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setSubmitError('');

    // Previews local image
    const reader = new FileReader();
    reader.onloadend = () => {
      setImageUrl(reader.result);
    };
    reader.readAsDataURL(file);

    // Call Gemini AI auto fill
    setAnalyzingImage(true);
    setAiSuccess(false);
    try {
      const detectedDetails = await analyzeCarImage(file);
      
      if (detectedDetails) {
        setMake(detectedDetails.make || '');
        setModel(detectedDetails.model || '');
        setYear(detectedDetails.year || new Date().getFullYear());
        setPrice(detectedDetails.price_per_day || '');
        setTransmission(detectedDetails.transmission === 'Manual' ? 'Manual' : 'Automatic');
        setFuelType(detectedDetails.fuel_type || 'Petrol');
        setSeats(detectedDetails.seats || 5);
        setSpecs(detectedDetails.specs || '');
        setAiSuccess(true);
      }
    } catch (err) {
      console.error("AI Analysis failed:", err);
      setSubmitError("AI suratni tahlil qila olmadi. Iltimos, ma'lumotlarni o'zingiz to'ldiring: " + (err.message || ''));
    } finally {
      setAnalyzingImage(false);
    }
  };

  const handleAddCarSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);

    if (!make || !model || !price || !imageUrl) {
      setSubmitError("Barcha zaruriy maydonlarni to'ldiring, jumladan avtomobil rasmini yuklang.");
      setSubmitting(false);
      return;
    }

    try {
      const { error } = await supabase
        .from('cars')
        .insert([
          {
            owner_id: user.id,
            make: make.trim(),
            model: model.trim(),
            year: parseInt(year),
            price_per_day: parseFloat(price),
            transmission,
            fuel_type: fuelType,
            seats: parseInt(seats),
            image_url: imageUrl,
            specs: specs.trim(),
            status: 'available'
          }
        ]);

      if (error) throw error;

      // Reset Form
      setMake('');
      setModel('');
      setYear(new Date().getFullYear());
      setPrice('');
      setTransmission('Automatic');
      setFuelType('Petrol');
      setSeats(5);
      setSpecs('');
      setImageUrl('');
      setImageFile(null);
      setAiSuccess(false);
      setShowAddForm(false);
      
      // Refresh cars
      fetchMyCars();
    } catch (err) {
      console.error("Failed to add car:", err);
      setSubmitError("E'lon qo'shishda xatolik yuz berdi: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCar = async (carId) => {
    if (!window.confirm("Haqiqatan ham ushbu e'lonni o'chirmoqchisiz?")) return;
    try {
      const { error } = await supabase
        .from('cars')
        .delete()
        .eq('id', carId);

      if (error) throw error;
      fetchMyCars();
    } catch (err) {
      console.error("Delete car failed:", err);
      alert("Xatolik yuz berdi: " + err.message);
    }
  };

  const handleBookingAction = async (bookingId, carId, action) => {
    try {
      const status = action === 'approve' ? 'confirmed' : 'cancelled';
      const carStatus = action === 'approve' ? 'rented' : 'available';

      // 1. Update booking status
      const { error: bookingError } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', bookingId);

      if (bookingError) throw bookingError;

      // 2. If approved, update car status to rented
      if (action === 'approve') {
        const { error: carError } = await supabase
          .from('cars')
          .update({ status: carStatus })
          .eq('id', carId);
        if (carError) throw carError;
      }

      fetchIncomingBookings();
      fetchMyCars();
    } catch (err) {
      console.error("Booking action error:", err);
      alert("Xatolik yuz berdi: " + err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      
      {/* Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2>Mening E'lonlarim Dashboardi</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Avtomobillarni ijaraga berish va buyurtmalarni boshqarish</p>
        </div>
        
        <button className="btn-primary" onClick={() => setShowAddForm(true)}>
          <Plus size={18} /> Yangi e'lon qo'shish
        </button>
      </div>

      {/* Add Car Modal Form */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ maxWidth: '700px' }}>
            <div className="modal-header">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Plus style={{ color: 'var(--color-accent)' }} /> 
                Avtomobil Qo'shish
              </h2>
              <button className="settings-btn" onClick={() => setShowAddForm(false)}>
                <X size={20} />
              </button>
            </div>

            {/* AI Image Upload Zone */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.9rem', marginBottom: '8px', fontWeight: '600' }}>
                Qadam 1: Avtomobil rasmini tanlang (AI bilan avtomatik to'ldirish yoki qo'lda)
              </label>
              
              <div 
                className="upload-zone" 
                onClick={() => document.getElementById('ai-image-uploader').click()}
                style={{
                  borderColor: analyzingImage ? 'var(--color-accent)' : aiSuccess ? 'var(--color-success)' : 'rgba(255,255,255,0.1)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {imageUrl ? (
                  <div style={{ width: '100%', height: '140px', overflow: 'hidden', borderRadius: '8px' }}>
                    <img src={imageUrl} alt="Car preview" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <ImageIcon size={32} style={{ color: 'var(--text-muted)' }} />
                    <p style={{ fontSize: '0.9rem' }}>Rasm yuklash yoki bu yerga bosing</p>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Sparkles size={12} /> Gemini AI rasmni tahlil qilib maydonlarni to'ldiradi
                    </span>
                  </div>
                )}

                {analyzingImage && (
                  <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px'
                  }}>
                    <RefreshCw size={24} className="shimmer" style={{ animation: 'spin 2s linear infinite', color: 'var(--color-accent)' }} />
                    <span style={{ color: '#fff', fontSize: '0.85rem' }}>Gemini AI rasmni tahlil qilmoqda...</span>
                  </div>
                )}
                
                {aiSuccess && !analyzingImage && (
                  <div style={{
                    position: 'absolute',
                    top: '8px',
                    left: '8px',
                    background: 'rgba(16, 185, 129, 0.9)',
                    color: '#fff',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <Sparkles size={12} /> AI muvaffaqiyatli to'ldirdi!
                  </div>
                )}
              </div>
              <input
                id="ai-image-uploader"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleImageFileChange}
              />
            </div>

            {/* Main Form Fields */}
            <form onSubmit={handleAddCarSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Brend (Make)</label>
                  <input
                    type="text"
                    className="input-glass"
                    placeholder="E.g. Tesla, Chevrolet, Kia"
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    required
                  />
                </div>
                
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Model</label>
                  <input
                    type="text"
                    className="input-glass"
                    placeholder="E.g. Model Y, Malibu, K5"
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Yili</label>
                  <input
                    type="number"
                    className="input-glass"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    required
                  />
                </div>
                
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Kunlik narx ($)</label>
                  <input
                    type="number"
                    className="input-glass"
                    placeholder="E.g. 70"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>O'rindiqlar soni</label>
                  <input
                    type="number"
                    className="input-glass"
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Uzatmalar qutisi</label>
                  <select 
                    className="input-glass" 
                    value={transmission}
                    onChange={(e) => setTransmission(e.target.value)}
                    style={{ background: 'var(--bg-primary)' }}
                  >
                    <option value="Automatic">Avtomat (Automatic)</option>
                    <option value="Manual">Mexanik (Manual)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Yoqilg'i turi</label>
                  <select 
                    className="input-glass" 
                    value={fuelType}
                    onChange={(e) => setFuelType(e.target.value)}
                    style={{ background: 'var(--bg-primary)' }}
                  >
                    <option value="Petrol">Benzin (Petrol)</option>
                    <option value="Diesel">Dizel (Diesel)</option>
                    <option value="Electric">Elektromobil (Electric)</option>
                    <option value="Hybrid">Gibrid (Hybrid)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Tavsif / Texnik xususiyatlari</label>
                <textarea
                  className="input-glass"
                  placeholder="Dvigatel hajmi, ot kuchi, qulayliklari, holati..."
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  rows={3}
                  style={{ resize: 'none' }}
                />
              </div>

              {/* URL fallback if they don't upload file */}
              {!imageFile && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>Yoki rasm URL manzilini yozing</label>
                  <input
                    type="url"
                    className="input-glass"
                    placeholder="https://example.com/car.jpg"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                </div>
              )}

              {submitError && (
                <div style={{
                  color: 'var(--color-error)',
                  background: 'rgba(244, 63, 94, 0.1)',
                  padding: '12px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <AlertTriangle size={16} />
                  {submitError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddForm(false)}>
                  Bekor qilish
                </button>
                <button type="submit" className="btn-primary" disabled={submitting || analyzingImage}>
                  {submitting ? 'E\'lon qilinmoqda...' : 'E\'lon joylash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grid: 2 columns. Left (Cars list), Right (Requests) */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '32px' }}>
        
        {/* Left Column: My Cars */}
        <div>
          <h3 style={{ marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
            Faol Avtomobillarim ({myCars.length})
          </h3>
          
          {loadingCars ? (
            <div className="empty-state shimmer" style={{ height: '200px' }}>Yuklanmoqda...</div>
          ) : myCars.length === 0 ? (
            <div className="empty-state glass-panel">
              <p>Hozircha hech qanday avtomobil qo'shmagansiz.</p>
              <button className="btn-primary" onClick={() => setShowAddForm(true)}>
                Birinchi e'lonni yaratish
              </button>
            </div>
          ) : (
            <div className="cars-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', marginTop: 0 }}>
              {myCars.map(car => (
                <CarCard 
                  key={car.id} 
                  car={car} 
                  currentUser={user} 
                  userProfile={profile} 
                  onDeleteCar={handleDeleteCar} 
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Incoming Bookings */}
        <div>
          <h3 style={{ marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '8px' }}>
            Ijara So'rovlari ({incomingBookings.filter(b => b.status === 'pending').length} yangi)
          </h3>

          {loadingBookings ? (
            <div className="empty-state shimmer" style={{ height: '200px' }}>Yuklanmoqda...</div>
          ) : incomingBookings.length === 0 ? (
            <div className="empty-state glass-panel" style={{ padding: '24px' }}>
              <p style={{ fontSize: '0.9rem' }}>Ijara so'rovlari mavjud emas.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {incomingBookings.map(booking => {
                const isPending = booking.status === 'pending';
                return (
                  <div key={booking.id} className="glass-panel" style={{ padding: '16px', borderLeft: `4px solid ${
                    booking.status === 'confirmed' ? 'var(--color-success)' : 
                    booking.status === 'cancelled' ? 'var(--color-error)' : 'var(--color-warning)'
                  }` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <div>
                        <h4 style={{ fontSize: '0.95rem' }}>{booking.car?.make} {booking.car?.model}</h4>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Mijoz: {booking.renter?.full_name}</span>
                      </div>
                      <span style={{ 
                        fontSize: '0.8rem', 
                        fontWeight: '700',
                        color: 
                          booking.status === 'confirmed' ? 'var(--color-success)' : 
                          booking.status === 'cancelled' ? 'var(--color-error)' : 'var(--color-warning)'
                      }}>
                        {booking.status === 'confirmed' ? 'Tasdiqlangan' : 
                         booking.status === 'cancelled' ? 'Rad etilgan' : 'Kutilmoqda'}
                      </span>
                    </div>

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} style={{ color: 'var(--color-accent)' }} />
                        <span>Muddati: {booking.start_date} dan {booking.end_date} gacha</span>
                      </div>
                      <div style={{ fontWeight: '600' }}>
                        Jami daromad: <span style={{ color: 'var(--color-success)' }}>${booking.total_price}</span>
                      </div>
                    </div>

                    {isPending && (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          className="btn-primary" 
                          onClick={() => handleBookingAction(booking.id, booking.car_id, 'approve')}
                          style={{ flex: 1, padding: '8px 12px', fontSize: '0.8rem' }}
                        >
                          <Check size={14} /> Tasdiqlash
                        </button>
                        <button 
                          className="btn-secondary" 
                          onClick={() => handleBookingAction(booking.id, booking.car_id, 'reject')}
                          style={{ flex: 1, padding: '8px 12px', fontSize: '0.8rem', color: 'var(--color-error)', borderColor: 'rgba(244, 63, 94, 0.2)' }}
                        >
                          <X size={14} /> Rad etish
                        </button>
                      </div>
                    )}
                    
                    {!isPending && (
                      <button 
                        className="btn-secondary"
                        onClick={() => onChatWithOwner(booking.car)} // Redirects to Chat with Renter
                        style={{ width: '100%', padding: '8px', fontSize: '0.8rem', display: 'flex', gap: '6px' }}
                      >
                        Mijoz bilan chat
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
      
      {/* CSS Spin Keyframes (local fallback) */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

    </div>
  );
}
