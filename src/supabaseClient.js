import { createClient } from '@supabase/supabase-js';

let supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || localStorage.getItem('rent_car_supabase_url') || '';
let supabaseKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || localStorage.getItem('rent_car_supabase_key') || '';

export let supabase = null;

if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
  } catch (e) {
    console.error("Failed to initialize Supabase client:", e);
  }
}

export const updateSupabaseCredentials = (url, key) => {
  localStorage.setItem('rent_car_supabase_url', url);
  localStorage.setItem('rent_car_supabase_key', key);
  supabaseUrl = url;
  supabaseKey = key;
  if (url && key) {
    try {
      supabase = createClient(url, key);
      return true;
    } catch (e) {
      console.error("Failed to re-initialize Supabase client:", e);
      return false;
    }
  } else {
    supabase = null;
    return false;
  }
};

export const getSupabaseCredentials = () => {
  return {
    url: supabaseUrl,
    key: supabaseKey
  };
};
