import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// ตรวจสอบสถานะการกำหนดค่า (เช็คค่าว่างและ placeholder)
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey && !supabaseUrl.includes('placeholder'));

// ตรวจสอบเฉพาะเมื่อรันในฝั่ง Browser เพื่อป้องกัน build error บน Vercel
if (typeof window !== 'undefined' && (!supabaseUrl || !supabaseKey)) {
  console.error('Supabase URL and/or Key are missing. Please set them in your environment variables.');
}

// ใช้ค่าสำรองเพื่อป้องกัน Error ระหว่าง Build
const dummyUrl = 'https://xyz.supabase.co'
const dummyKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy'

export const supabase = createClient(supabaseUrl || dummyUrl, supabaseKey || dummyKey)

export const getPublicImageUrl = (path) => {
  if (!path || !isSupabaseConfigured) return null;
  // If it's already a full URL, return it as is
  if (path.startsWith('http')) return path;
  // Otherwise, assume it's a path within the 'running_bk' bucket
  const { data } = supabase.storage.from('running_bk').getPublicUrl(path);
  return data?.publicUrl || null;
};
