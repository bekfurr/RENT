import React from 'react';
import { Settings, LogOut, MessageSquare, ShoppingCart, Car, User, List } from 'lucide-react';

export default function Navbar({ 
  user, 
  profile, 
  activeTab, 
  setActiveTab, 
  cartCount, 
  onLogout, 
  onOpenSettings 
}) {
  return (
    <nav className="navbar">
      <div className="logo" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('home')}>
        <Car size={32} style={{ color: 'var(--color-accent)' }} />
        <span>RENT CAR</span>
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {/* Navigation Tabs */}
        <button 
          className={`btn-secondary ${activeTab === 'home' ? 'pulse-glow' : ''}`}
          style={{ 
            padding: '8px 16px', 
            fontSize: '0.9rem',
            borderColor: activeTab === 'home' ? 'var(--color-accent)' : 'transparent',
            background: activeTab === 'home' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
          }}
          onClick={() => setActiveTab('home')}
        >
          Asosiy
        </button>

        {user && profile && (
          <>
            {profile.role === 'renter' ? (
              <>
                <button 
                  className="btn-secondary"
                  style={{ 
                    padding: '8px 16px', 
                    fontSize: '0.9rem',
                    borderColor: activeTab === 'renter-bookings' ? 'var(--color-accent)' : 'transparent',
                    background: activeTab === 'renter-bookings' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
                  }}
                  onClick={() => setActiveTab('renter-bookings')}
                >
                  Ijaralarim
                </button>
                <button 
                  className="btn-secondary"
                  style={{ 
                    padding: '8px 16px', 
                    fontSize: '0.9rem',
                    position: 'relative',
                    borderColor: activeTab === 'cart' ? 'var(--color-accent)' : 'transparent',
                    background: activeTab === 'cart' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
                  }}
                  onClick={() => setActiveTab('cart')}
                >
                  <ShoppingCart size={16} style={{ marginRight: '4px' }} />
                  Savatcha
                  {cartCount > 0 && (
                    <span style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      background: 'var(--color-error)',
                      color: '#fff',
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifycontent: 'center',
                      lineHeight: '1',
                      padding: '2px',
                      justifyContent: 'center'
                    }}>
                      {cartCount}
                    </span>
                  )}
                </button>
              </>
            ) : (
              <>
                <button 
                  className="btn-secondary"
                  style={{ 
                    padding: '8px 16px', 
                    fontSize: '0.9rem',
                    borderColor: activeTab === 'lister-cars' ? 'var(--color-accent)' : 'transparent',
                    background: activeTab === 'lister-cars' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
                  }}
                  onClick={() => setActiveTab('lister-cars')}
                >
                  E'lonlarim
                </button>
                <button 
                  className="btn-secondary"
                  style={{ 
                    padding: '8px 16px', 
                    fontSize: '0.9rem',
                    borderColor: activeTab === 'lister-bookings' ? 'var(--color-accent)' : 'transparent',
                    background: activeTab === 'lister-bookings' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
                  }}
                  onClick={() => setActiveTab('lister-bookings')}
                >
                  Ijara so'rovlari
                </button>
              </>
            )}

            <button 
              className="btn-secondary"
              style={{ 
                padding: '8px 16px', 
                fontSize: '0.9rem',
                borderColor: activeTab === 'chat' ? 'var(--color-accent)' : 'transparent',
                background: activeTab === 'chat' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
              }}
              onClick={() => setActiveTab('chat')}
            >
              <MessageSquare size={16} style={{ marginRight: '4px' }} />
              Xabarlar
            </button>
          </>
        )}
      </div>

      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <button className="settings-btn" onClick={onOpenSettings} title="Sozlamalar">
          <Settings size={20} />
        </button>

        {user && profile ? (
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>{profile.full_name}</span>
              <span style={{ 
                fontSize: '0.7rem', 
                color: profile.role === 'lister' ? 'var(--color-accent)' : 'var(--color-success)',
                background: profile.role === 'lister' ? 'rgba(6, 182, 212, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                padding: '1px 6px',
                borderRadius: '4px',
                marginTop: '2px',
                textTransform: 'uppercase',
                fontWeight: '600'
              }}>
                {profile.role === 'lister' ? 'E\'lon Beruvchi' : 'Ijarachi'}
              </span>
            </div>
            
            <div className="avatar">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} />
              ) : (
                <User size={20} />
              )}
            </div>

            <button 
              className="settings-btn" 
              onClick={onLogout} 
              title="Chiqish"
              style={{ color: 'var(--color-error)' }}
            >
              <LogOut size={20} />
            </button>
          </div>
        ) : (
          <button 
            className="btn-primary" 
            style={{ padding: '8px 20px', fontSize: '0.9rem' }}
            onClick={() => setActiveTab('auth')}
          >
            Kirish
          </button>
        )}
      </div>
    </nav>
  );
}
