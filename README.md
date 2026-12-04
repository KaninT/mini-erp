# Mini ERP

เว็บแอป Mini ERP สำหรับร้านค้าขนาดเล็ก สร้างด้วย React, Vite และ Supabase

## โครงสร้างแอป

- `src/lib/supabaseClient.js` สร้าง Supabase client กลางสำหรับใช้งานทั้งแอป โดยอ่านค่า URL และ anon key จาก `.env.local`
- `src/context/AuthContext.jsx` จัดการ session และสถานะผู้ใช้
- `src/components/layout/` รวม Sidebar และตัวป้องกันเส้นทาง
- `src/pages/` แยกหน้า Login, Dashboard, Inventory, Sales และประวัติการขาย
- `src/App.jsx` กำหนดเส้นทางด้วย React Router

## ความสามารถ

- สมัครสมาชิกและเข้าสู่ระบบด้วยอีเมลและรหัสผ่าน
- แยกสินค้าและยอดขายตามบัญชีผู้ใช้ด้วย Row Level Security (RLS)
- Dashboard, จัดการสินค้า, บันทึกการขาย และประวัติการขาย
- บันทึกการขายผ่าน RPC ที่ตรวจสอบและตัดสต็อกใน transaction เดียว
- นำเข้าข้อมูลเดิมจาก LocalStorage อัตโนมัติ เมื่อบัญชี Supabase ยังไม่มีข้อมูล
- เก็บสินค้า demo 5 รายการในตาราง `sample_products` และคัดลอกเข้าร้านใหม่ผ่าน RPC

## ตั้งค่า Supabase

1. สร้างโปรเจกต์ Supabase และเปิด **Authentication → Providers → Email**
2. เปิด SQL Editor แล้วรัน [supabase/schema.sql](./supabase/schema.sql) เพื่อสร้างตาราง, RLS policies และฟังก์ชัน RPC
3. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ Project URL และ publishable key จากหน้า **Project Settings → API**
4. รันแอปใหม่หลังแก้ `.env.local`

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

## การย้ายข้อมูลเดิม

เมื่อล็อกอินครั้งแรก บัญชีที่ยังไม่มีสินค้าและยอดขายจะนำข้อมูลเดิมจาก `mini-erp-data-v1` ใน LocalStorage ไปยัง Supabase อัตโนมัติ หากไม่มีข้อมูลเดิม ระบบจะคัดลอกสินค้า demo 5 รายการจากตาราง `sample_products` ไปยัง `products` ของบัญชีนั้น หลังนำเข้าข้อมูลเดิมสำเร็จ แอปจะลบ LocalStorage key เก่านั้น ตาราง `sample_products` เป็นข้อมูลต้นแบบที่อ่านได้สำหรับผู้ใช้ที่ล็อกอินแล้ว ส่วนสินค้าและยอดขายจริงยังแยกตามบัญชีด้วย RLS
