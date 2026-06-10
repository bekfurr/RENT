import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { Send, User, MessageSquare, AlertCircle } from 'lucide-react';

export default function ChatInterface({ user, activeChatCarOwner }) {
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // The other profile
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const messagesEndRef = useRef(null);

  // 1. Initial trigger if redirected from a "Chat with Owner" button
  useEffect(() => {
    if (activeChatCarOwner) {
      // Check if this chat exists, or add it visually
      const startDirectChat = async () => {
        // Fetch or create profile info for the owner
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', activeChatCarOwner.owner_id)
          .single();
        
        if (profile) {
          setActiveChat(profile);
          fetchChats();
        }
      };
      startDirectChat();
    } else {
      fetchChats();
    }
  }, [activeChatCarOwner]);

  // 2. Fetch all unique chat participants
  const fetchChats = async () => {
    if (!user) return;
    setLoadingChats(true);
    try {
      // Fetch all messages involving user
      const { data: userMessages, error } = await supabase
        .from('messages')
        .select(`
          sender_id,
          receiver_id,
          content,
          created_at,
          sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url),
          receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url)
        `)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Group by the other participant to build chat list
      const contactsMap = {};
      
      userMessages.forEach(msg => {
        const isSender = msg.sender_id === user.id;
        const otherParticipant = isSender ? msg.receiver : msg.sender;
        
        if (otherParticipant && !contactsMap[otherParticipant.id]) {
          contactsMap[otherParticipant.id] = {
            profile: otherParticipant,
            lastMessage: msg.content,
            time: new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            rawTime: msg.created_at
          };
        }
      });

      const chatsList = Object.values(contactsMap).sort((a, b) => new Date(b.rawTime) - new Date(a.rawTime));
      setChats(chatsList);

      // If we don't have active chat, pick the first one
      if (chatsList.length > 0 && !activeChat && !activeChatCarOwner) {
        setActiveChat(chatsList[0].profile);
      }
    } catch (err) {
      console.error("Error fetching chats list:", err);
    } finally {
      setLoadingChats(false);
    }
  };

  // 3. Fetch messages for active chat
  const fetchMessages = async () => {
    if (!user || !activeChat) return;
    setLoadingMessages(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Fetch messages whenever activeChat changes
  useEffect(() => {
    if (activeChat) {
      fetchMessages();
    }
  }, [activeChat]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 4. Setup Supabase Real-Time Subscriptions for Messages
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('chat-messages-channel')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const newMsg = payload.new;
          // Check if message belongs to user's conversation list
          if (newMsg.sender_id === user.id || newMsg.receiver_id === user.id) {
            // Re-fetch chat summary list
            fetchChats();
            
            // If the message belongs to current active chat, append it
            if (activeChat && (newMsg.sender_id === activeChat.id || newMsg.receiver_id === activeChat.id)) {
              setMessages(prev => {
                // Ensure duplicate prevention
                if (prev.some(m => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, activeChat]);

  // 5. Send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const textToSend = newMessage.trim();
    setNewMessage('');

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert([
          {
            sender_id: user.id,
            receiver_id: activeChat.id,
            content: textToSend
          }
        ])
        .select()
        .single();

      if (error) throw error;
      
      // Manually append for fast feedback, RLS subscription will sync otherwise
      setMessages(prev => [...prev, data]);
      fetchChats();
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  return (
    <div className="glass-panel chat-container">
      
      {/* Sidebar: Chats list */}
      <div className="chat-sidebar">
        <div className="chat-search">
          <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MessageSquare size={18} style={{ color: 'var(--color-accent)' }} /> Chats
          </h3>
        </div>

        <div className="chat-list">
          {loadingChats && chats.length === 0 ? (
            <div className="empty-state shimmer" style={{ padding: '24px' }}>Yuklanmoqda...</div>
          ) : chats.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px', fontSize: '0.85rem' }}>
              <p>Muloqotlar yo'q. Avtomobil e'lonlaridagi 'Chat' tugmasi orqali suhbat boshlang.</p>
            </div>
          ) : (
            chats.map(item => (
              <div 
                key={item.profile.id}
                className={`chat-item ${activeChat?.id === item.profile.id ? 'active' : ''}`}
                onClick={() => setActiveChat(item.profile)}
              >
                <div className="avatar">
                  {item.profile.avatar_url ? (
                    <img src={item.profile.avatar_url} alt={item.profile.full_name} />
                  ) : (
                    <User size={18} />
                  )}
                </div>
                <div className="chat-item-info">
                  <div className="chat-item-name">
                    <h4>{item.profile.full_name}</h4>
                    <span>{item.time}</span>
                  </div>
                  <p className="chat-item-last">{item.lastMessage}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main chat window */}
      <div className="chat-main">
        {activeChat ? (
          <>
            {/* Header */}
            <div className="chat-header">
              <div className="avatar">
                {activeChat.avatar_url ? (
                  <img src={activeChat.avatar_url} alt={activeChat.full_name} />
                ) : (
                  <User size={18} />
                )}
              </div>
              <div>
                <h4 style={{ fontSize: '1rem' }}>{activeChat.full_name}</h4>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {activeChat.role === 'lister' ? 'E\'lon beruvchi / Rent egasi' : 'Ijaraga oluvchi'}
                </span>
              </div>
            </div>

            {/* Messages body */}
            <div className="chat-messages">
              {loadingMessages && messages.length === 0 ? (
                <div className="empty-state shimmer">Xabarlar yuklanmoqda...</div>
              ) : messages.length === 0 ? (
                <div className="empty-state" style={{ margin: 'auto' }}>
                  <p>Suhbatni boshlang. Salbiy bo'lmagan xushmuomala aloqa kafolatlanadi.</p>
                </div>
              ) : (
                messages.map(msg => {
                  const isOutgoing = msg.sender_id === user.id;
                  const timeString = new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div 
                      key={msg.id}
                      className={`message-bubble ${isOutgoing ? 'outgoing' : 'incoming'}`}
                    >
                      <p>{msg.content}</p>
                      <span className="message-time">{timeString}</span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input form */}
            <div className="chat-input-area">
              <form onSubmit={handleSendMessage} className="chat-input-form">
                <input
                  type="text"
                  className="input-glass"
                  placeholder="Xabarni yozing..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                />
                <button type="submit" className="btn-primary" style={{ padding: '12px' }}>
                  <Send size={18} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="empty-state" style={{ margin: 'auto' }}>
            <MessageSquare size={48} style={{ color: 'var(--text-muted)' }} />
            <p>Chap tarafdagi suhbatlardan birini tanlang yoki yangi chat boshlang.</p>
          </div>
        )}
      </div>

    </div>
  );
}
