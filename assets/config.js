// ตั้งค่า Supabase: ใส่ Project URL และ anon (public) key จาก Supabase → Project Settings → API
// anon key ออกแบบให้เปิดเผยได้ ความปลอดภัยมาจาก Row Level Security ใน supabase/schema.sql
// ห้ามใส่ service_role key ที่นี่เด็ดขาด ปล่อยว่างไว้เพื่อปิดการซิงก์
window.HUB_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
};
