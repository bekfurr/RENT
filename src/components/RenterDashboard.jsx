import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Calendar, CreditCard, Trash2, ShoppingBag, MessageSquare, Clock } from 'lucide-react';

export default function RenterDashboard({ 
  user, 
  profile, 
  cart, 
  setCart, 
  onRemoveFromCart, 
  onChatWithOwner,
  viewMode // 'cart' or 'bookings'
}) {
  const [myBookings, setMyBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  
  // Date states for cart items
  const [dates, setDates] = useState({}); // { [carId]: { startDate, endDate } }
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user && viewMode === 'bookings') {
      fetchMyBookings();
    }
  }, [user, viewMode]);

  // Set default dates for cart items
  useEffect(() => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 3);

    const defaultStartDate = today.toISOString().split('T')[0];
    const defaultEndDate = tomorrow.toISOString().split('T')[0];

    const initialDates = {};
    cart.forEach(car => {
      if (!dates[car.id]) {
        initialDates[car.id] = {
          startDate: defaultStartDate,
          endDate: defaultEndDate
        };
      }
    });

    if (Object.keys(initialDates).length > 0) {
      setDates(prev => ({ ...prev, ...initialDates }));
    }
  }, [cart]);

  const fetchMyBookings = async () => {
    setLoadingBookings(true);
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          car:cars(*, profiles:profiles(full_name))
        `)
        .eq('renter_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMyBookings(data || []);
    } catch (err) {
      console.error("Error fetching my bookings:", err);
    } finally {
      setLoadingBookings(false);
    }
  };

  const handleDateChange = (carId, field, value) => {
    setDates(prev => ({
      ...prev,
      [carId]: {
        ...prev[carId],
        [field]: value
      }
    }));
  };

  const calculateDays = (start, end) => {
    if (!start || !end) return 0;
    const diffTime = Math.abs(new Date(end) - new Date(start));
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays || 1; // Minimum 1 day
  };

  const handleCheckout = async (car) => {
    setSubmitting(true);
    const carDates = dates[car.id];
    
    if (!carDates || !carDates.startDate || !carDates.endDate) {
      alert("Iltimos, ijara muddatlarini belgilang!");
      setSubmitting(false);
      return;
    }

    if (new Date(carDates.startDate) > new Date(carDates.endDate)) {
      alert("Qaytarish sanasi boshlanish sanasidan oldin bo'lishi mumkin emas!");
      setSubmitting(false);
      return;
    }

    const days = calculateDays(carDates.startDate, carDates.endDate);
    const totalPrice = days * car.price_per_day;

    try {
      const { error } = await supabase
        .from('bookings')
        .insert([
          {
            car_id: car.id,
            renter_id: user.id,
            start_date: carDates.startDate,
            end_date: carDates.endDate,
            total_price: totalPrice,
            status: 'pending'
          }
        ]);

      if (error) throw error;

      alert(`${car.make} ${car.model} uchun ijara buyurtmasi yuborildi! E'lon beruvchi tasdiqlashini kuting.`);
      
      // Remove this car from the cart
      onRemoveFromCart(car.id);
    } catch (err) {
      console.error("Checkout failed:", err);
      alert("Rezervatsiyada xatolik yuz berdi: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (viewMode === 'cart') {
    return (
      <div>
        <h2 style={{ marginBottom: '24px' }}>Ijara Savatchasi</h2>
        
        {cart.length === 0 ? (
          <div className="empty-state glass-panel">
            <ShoppingBag size={48} style={{ color: 'var(--text-muted)' }} />
            <p>Savatchangiz bo'sh. Asosiy sahifadan avtomobillarni tanlang.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {cart.map(car => {
              const carDates = dates[car.id] || { startDate: '', endDate: '' };
              const days = calculateDays(carDates.startDate, carDates.endDate);
              const total = days * car.price_per_day;

              return (
                <div key={car.id} className="glass-panel" style={{ padding: '24px', display: 'grid', gridTemplateColumns: '120px 1.5fr 1.5fr 1fr', gap: '24px', alignItems: 'center' }}>
                  
                  {/* Thumbnail */}
                  <div style={{ width: '120px', height: '80px', overflow: 'hidden', borderRadius: '8px' }}>
                    <img 
                      src={car.image_url} 
                      alt={car.make} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                      onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800'; }}
                    />
                  </div>

                  {/* Title & Info */}
                  <div>
                    <h3 style={{ textTransform: 'capitalize', fontSize: '1.1rem' }}>{car.make} {car.model}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Kunlik: ${car.price_per_day}</p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>E'lon egasi: {car.profiles?.full_name}</p>
                  </div>

                  {/* Dates Selection */}
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Olish sanasi</label>
                      <input 
                        type="date" 
                        className="input-glass"
                        style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                        value={carDates.startDate}
                        onChange={(e) => handleDateChange(car.id, 'startDate', e.target.value)}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Qaytarish sanasi</label>
                      <input 
                        type="date" 
                        className="input-glass"
                        style={{ padding: '8px 12px', fontSize: '0.85rem' }}
                        value={carDates.endDate}
                        onChange={(e) => handleDateChange(car.id, 'endDate', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Total & Checkout */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '12px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Muddati: {days} kun</span>
                      <h4 style={{ fontSize: '1.25rem', color: 'var(--color-success)', marginTop: '2px' }}>${total}</h4>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        className="btn-secondary" 
                        onClick={() => onRemoveFromCart(car.id)}
                        style={{ padding: '10px', color: 'var(--color-error)', borderColor: 'rgba(244, 63, 94, 0.2)' }}
                        title="O'chirish"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button 
                        className="btn-primary" 
                        onClick={() => handleCheckout(car)}
                        disabled={submitting}
                        style={{ padding: '10px 16px', fontSize: '0.9rem' }}
                      >
                        <CreditCard size={16} /> Band qilish
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // viewMode === 'bookings'
  return (
    <div>
      <h2 style={{ marginBottom: '24px' }}>Ijara Shartnomalarim va Safarlarim</h2>
      
      {loadingBookings ? (
        <div className="empty-state shimmer" style={{ height: '200px' }}>Yuklanmoqda...</div>
      ) : myBookings.length === 0 ? (
        <div className="empty-state glass-panel">
          <Clock size={48} style={{ color: 'var(--text-muted)' }} />
          <p>Sizda hali hech qanday ijara shartnomalari mavjud emas.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {myBookings.map(booking => (
            <div key={booking.id} className="glass-panel" style={{ padding: '20px', display: 'grid', gridTemplateColumns: '120px 1.5fr 1fr 1fr', gap: '24px', alignItems: 'center' }}>
              
              {/* Car Image */}
              <div style={{ width: '120px', height: '80px', overflow: 'hidden', borderRadius: '8px' }}>
                <img 
                  src={booking.car?.image_url} 
                  alt={booking.car?.model} 
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800'; }}
                />
              </div>

              {/* Specs */}
              <div>
                <h3 style={{ textTransform: 'capitalize', fontSize: '1.1rem' }}>{booking.car?.make} {booking.car?.model}</h3>
                <span style={{ 
                  fontSize: '0.75rem', 
                  color: 
                    booking.status === 'confirmed' ? 'var(--color-success)' : 
                    booking.status === 'cancelled' ? 'var(--color-error)' : 'var(--color-warning)',
                  background: 
                    booking.status === 'confirmed' ? 'rgba(16, 185, 129, 0.1)' : 
                    booking.status === 'cancelled' ? 'rgba(244, 63, 94, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontWeight: '600',
                  textTransform: 'uppercase',
                  display: 'inline-block',
                  marginTop: '4px'
                }}>
                  {booking.status === 'confirmed' ? 'Tasdiqlangan' : 
                   booking.status === 'cancelled' ? 'Bekor qilingan' : 'Kutilmoqda'}
                </span>
              </div>

              {/* Trip Dates */}
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                  <Calendar size={14} style={{ color: 'var(--color-accent)' }} />
                  <span>{booking.start_date} dan</span>
                </div>
                <div>{booking.end_date} gacha</div>
              </div>

              {/* Total earnings / Cost & Chat */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                <span style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--color-accent)' }}>${booking.total_price}</span>
                <button 
                  className="btn-secondary" 
                  onClick={() => onChatWithOwner(booking.car)}
                  style={{ padding: '8px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <MessageSquare size={14} /> E'lon egasi bilan chat
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
