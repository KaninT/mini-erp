# Mini ERP

เว็บแอป Mini ERP สำหรับร้านค้าขนาดเล็ก สร้างด้วย React, Vite และ Supabase

## โครงสร้างแอป

- `src/lib/supabaseClient.js` สร้าง Supabase client กลางสำหรับใช้งานทั้งแอป โดยอ่านค่า URL และ anon key จาก `.env.local`
- `src/context/AuthContext.jsx` จัดการ session และสถานะผู้ใช้
- `src/components/layout/` รวม Sidebar และตัวป้องกันเส้นทาง
- `src/pages/` แยกหน้า Login, Dashboard, Inventory, Sales และประวัติการขาย
- `src/App.jsx` กำหนดเส้นทางด้วย React Router

## ความสามารถ

- สมัครสมาชิกด้วยชื่อผู้ใช้และรหัสผ่าน โดยอีเมลไม่บังคับ; เข้าสู่ระบบด้วยชื่อผู้ใช้หรืออีเมล
- ใช้ Supabase Auth เก็บและตรวจรหัสผ่าน โดยตาราง `users` เก็บเฉพาะชื่อผู้ใช้ ไม่เก็บรหัสผ่านที่ถอดกลับได้
- แยกสินค้าและยอดขายตามบัญชีผู้ใช้ด้วย Row Level Security (RLS)
- Dashboard, จัดการสินค้า, บันทึกการขาย และประวัติการขาย
- บันทึกการขายผ่าน RPC ที่ตรวจสอบและตัดสต็อกใน transaction เดียว
- นำเข้าข้อมูลเดิมจาก LocalStorage อัตโนมัติ เมื่อบัญชี Supabase ยังไม่มีข้อมูล
- เก็บสินค้า demo 5 รายการในตาราง `sample_products` และคัดลอกเข้าร้านใหม่ผ่าน RPC

## ตั้งค่า Supabase

1. สร้างโปรเจกต์ Supabase และเปิด **Authentication → Providers → Email** การสมัครโดยไม่กรอกอีเมลจะยืนยันบัญชีให้อัตโนมัติ ส่วนผู้ใช้ที่กรอกอีเมลจะทำตามการตั้งค่ายืนยันอีเมลของโปรเจกต์
2. เปิด SQL Editor แล้วรัน [supabase/schema.sql](./supabase/schema.sql) เพื่อสร้างตาราง, RLS policies, trigger และฟังก์ชัน RPC
3. ติดตั้ง Supabase CLI, เชื่อมโปรเจกต์ แล้ว deploy Edge Functions สำหรับสมัครและล็อกอิน:

   ```sh
   supabase login
   supabase link --project-ref your-project-ref
   supabase functions deploy login
   supabase functions deploy signup
   ```

   `supabase/config.toml` ตั้งให้ทั้งสองฟังก์ชันรับคำขอแบบไม่ต้องมี JWT เพราะผู้ใช้ยังไม่ได้ล็อกอิน; `signup` ใช้ service-role key เฉพาะฝั่ง server เพื่อสร้างบัญชีที่ไม่มีอีเมล และ `login` ใช้ค้นหาบัญชีตามชื่อผู้ใช้

   หากสมัครแล้วพบ CORS หรือ preflight `404` ให้ deploy `signup` ไปยังโปรเจกต์เดียวกับ `VITE_SUPABASE_URL`; Edge Function นี้จัดการ `OPTIONS` preflight ไว้แล้ว
4. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ Project URL และ publishable key จากหน้า **Project Settings → API**
5. รันแอปใหม่หลังแก้ `.env.local`

เมื่อไม่กรอกอีเมล ระบบจะสร้างอีเมลภายในตามชื่อผู้ใช้สำหรับ Supabase Auth เท่านั้น (ไม่สามารถรับอีเมลหรือใช้กู้คืนบัญชีได้) หากต้องการกู้คืนบัญชีทางอีเมล ให้กรอกอีเมลจริงตอนสมัคร

```sh
npm install
npm run dev
```

เว็บแอปเชื่อมต่อผ่าน Supabase Data API ด้วย Project URL และ publishable key ไม่ใช้ PostgreSQL connection string โดยตรง เพราะรหัสผ่านฐานข้อมูลต้องเก็บไว้ฝั่ง backend เท่านั้น

สร้าง production build:

```sh
npm run build
```

รัน unit tests:

```sh
npm test
```

ใช้เฉพาะ anon/publishable key ในเว็บแอป และห้ามนำ `service_role` key มาใส่ใน `VITE_*` หรือ commit ลง repository

## สร้างบัญชี superuser

สร้างบัญชี `superuser@mail.com` โดยไม่ต้องสมัครผ่านหน้าเว็บ ด้วย Supabase Admin API (ยืนยันอีเมลให้อัตโนมัติ) เปิด PowerShell ที่โฟลเดอร์โปรเจกต์แล้วกำหนดตัวแปรสภาพแวดล้อมชั่วคราว:

```powershell
$env:SUPABASE_URL = "https://your-project.supabase.co"
$env:SUPABASE_SECRET_KEY = "your-secret-key"
$env:SUPERUSER_PASSWORD = "your-password"
npm run create:superuser
```

หากใช้ `service_role` key แบบเดิม ให้กำหนดเป็น `SUPABASE_SERVICE_ROLE_KEY` แทน `SUPABASE_SECRET_KEY` ตั้ง `SUPERUSER_PASSWORD` เป็นรหัสผ่านที่ต้องการ (อย่างน้อย 6 ตัวอักษร) สคริปต์จะไม่บันทึกรหัสผ่านหรือ key ลงในโค้ด ควรใช้รหัสผ่านที่รัดกุมและไม่ซ้ำใน production และห้ามนำ key สำหรับจัดการระบบไปไว้ในเว็บเบราว์เซอร์หรือ Git บัญชีนี้เข้าสู่ระบบด้วยอีเมลได้ แต่ไม่ได้สร้างชื่อผู้ใช้ในตาราง `users` อัตโนมัติ

## การย้ายข้อมูลเดิม

เมื่อล็อกอินครั้งแรก บัญชีที่ยังไม่มีสินค้าและยอดขายจะนำข้อมูลเดิมจาก `mini-erp-data-v1` ใน LocalStorage ไปยัง Supabase อัตโนมัติ หากไม่มีข้อมูลเดิม ระบบจะคัดลอกสินค้า demo 5 รายการจากตาราง `sample_products` ไปยัง `products` ของบัญชีนั้น หลังนำเข้าข้อมูลเดิมสำเร็จ แอปจะลบ LocalStorage key เก่านั้น ตาราง `sample_products` เป็นข้อมูลต้นแบบที่อ่านได้สำหรับผู้ใช้ที่ล็อกอินแล้ว ส่วนสินค้าและยอดขายจริงยังแยกตามบัญชีด้วย RLS
