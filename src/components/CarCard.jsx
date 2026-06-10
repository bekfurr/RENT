import React from 'react';
import { Fuel, ShieldCheck, User2, MessageSquare, Trash2, CalendarRange, Plus } from 'lucide-react';

export default function CarCard({ 
  car, 
  currentUser, 
  userProfile, 
  onAddToCart, 
  onChatWithOwner, 
  onDeleteCar,
  isInCart 
}) {
  const isOwner = currentUser && car.owner_id === currentUser.id;
  const isRenter = userProfile && userProfile.role === 'renter';

  // Fallback image url if broken or empty
  const imageUrl = car.image_url || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800';

  return (
    <div className="glass-panel glass-panel-hover car-card">
      <div className="car-image-container">
        <img src={imageUrl} alt={`${car.make} ${car.model}`} onError={(e) => {
          e.target.src = 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=80&w=800';
        }} />
        <span className={`car-badge ${car.status}`}>
          {car.status === 'available' ? 'Bo\'sh' : 'Ijarada'}
        </span>
      </div>

      <div className="car-details">
        <div className="car-title-row">
          <div>
            <h3 style={{ textTransform: 'capitalize' }}>{car.make} {car.model}</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{car.year}-yil</span>
          </div>
          <div className="car-price">
            ${car.price_per_day} <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>/kun</span>
          </div>
        </div>

        <div className="car-specs-grid">
          <div className="spec-item">
            <User2 size={15} />
            <span>{car.seats} o'rindiq</span>
          </div>
          <div className="spec-item">
            <Fuel size={15} />
            <span>{car.fuel_type}</span>
          </div>
          <div className="spec-item">
            <CalendarRange size={15} />
            <span>{car.transmission}</span>
          </div>
          <div className="spec-item">
            <ShieldCheck size={15} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {isOwner ? 'Sizniki' : car.profiles?.full_name || 'E\'lon beruvchi'}
            </span>
          </div>
        </div>

        {car.specs && (
          <p style={{
            fontSize: '0.8rem',
            color: 'var(--text-secondary)',
            marginBottom: '16px',
            lineHeight: '1.4',
            height: '40px',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical'
          }}>
            {car.specs}
          </p>
        )}

        <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          {isOwner && onDeleteCar && (
            <button 
              className="btn-secondary" 
              onClick={() => onDeleteCar(car.id)}
              style={{ flex: 1, borderColor: 'var(--color-error)', color: 'var(--color-error)' }}
              title="E'lonni o'chirish"
            >
              <Trash2 size={16} /> O'chirish
            </button>
          )}

          {!isOwner && isRenter && (
            <>
              <button 
                className={isInCart ? "btn-secondary" : "btn-primary"} 
                onClick={() => onAddToCart(car)}
                disabled={car.status === 'rented' || isInCart}
                style={{ flex: 2 }}
              >
                {isInCart ? 'Savatchada' : car.status === 'rented' ? 'Ijarada' : (
                  <>
                    <Plus size={16} /> Ijara qilish
                  </>
                )}
              </button>
              
              <button 
                className="btn-secondary" 
                onClick={() => onChatWithOwner(car)}
                title="E'lon beruvchi bilan bog'lanish"
                style={{ padding: '12px' }}
              >
                <MessageSquare size={18} />
              </button>
            </>
          )}

          {!currentUser && (
            <button 
              className="btn-primary" 
              onClick={() => onAddToCart(car)}
              style={{ flex: 1 }}
            >
              Ijara qilish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
