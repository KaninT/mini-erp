# Mini ERP

เว็บแอป Mini ERP สำหรับร้านค้าขนาดเล็ก สร้างด้วย React, Vite, Node.js และ Supabase Database

## โครงสร้างแอป

- `server/` ให้บริการ API สำหรับ login, session และข้อมูลร้าน โดยเชื่อม Supabase Database ด้วย key ฝั่ง server
- `src/context/AuthContext.jsx` จัดการ session และสถานะผู้ใช้
- `src/components/layout/` รวม Sidebar และตัวป้องกันเส้นทาง
- `src/pages/` แยกหน้า Login, Dashboard, Inventory, Sales และประวัติการขาย
- `src/App.jsx` กำหนดเส้นทางด้วย React Router

## ความสามารถ

- สมัครสมาชิกด้วยชื่อผู้ใช้และรหัสผ่าน โดยอีเมลไม่บังคับ; เข้าสู่ระบบด้วยชื่อผู้ใช้หรืออีเมล
- เก็บบัญชีและ password hash ใน `app_users` โดยไม่ใช้ Supabase Auth
- ใช้ session token ที่สร้างและตรวจสอบใน Node.js API; ตารางธุรกิจไม่เปิดให้ client อ่านหรือเขียนโดยตรง
- แยกสินค้าและยอดขายตามบัญชีผู้ใช้ โดย API ตรวจเจ้าของข้อมูลก่อนทุกคำสั่ง
- Dashboard, จัดการสินค้า, บันทึกการขาย และประวัติการขาย
- บันทึกการขายผ่าน RPC ที่ตรวจสอบและตัดสต็อกใน transaction เดียว
- นำเข้าข้อมูลเดิมจาก LocalStorage อัตโนมัติ เมื่อบัญชี Supabase ยังไม่มีข้อมูล
- เก็บสินค้า demo 5 รายการในตาราง `sample_products` และคัดลอกเข้าร้านใหม่ผ่าน RPC

## ตั้งค่า Supabase

1. สร้างโปรเจกต์ Supabase แล้วเปิด SQL Editor รัน [supabase/schema.sql](./supabase/schema.sql) เพื่อสร้างตาราง, RLS และฟังก์ชัน RPC
2. ใช้ไฟล์ `.env.server.local` สำหรับค่าฝั่ง Node.js เท่านั้น (ไฟล์นี้ถูก Git ignore):

   ```powershell
   Copy-Item .env.local .env.server.local
   notepad .env.server.local
   ```

   กรอก `SUPABASE_SERVICE_ROLE_KEY` หรือ `SUPABASE_SECRET_KEY` ด้วยตนเองในไฟล์ ห้ามส่ง key มาในแชตหรือใส่ใน `VITE_*`; server จะอ่าน `SUPABASE_URL` หรือใช้ `VITE_SUPABASE_URL` จากไฟล์เป็นค่า URL สำรอง และค่าที่ตั้งไว้ใน environment ของ host จะมีลำดับความสำคัญสูงกว่า

   เปิด PowerShell terminal แรกแล้วรัน Node.js server:

   ```powershell
   npm run dev:api
   ```

   ใช้ `SUPABASE_SECRET_KEY` แทนได้ในโปรเจกต์ที่ใช้ secret key รุ่นใหม่ ห้ามใส่ key นี้ใน `VITE_*` หรือส่งไปยัง browser

3. เปิด terminal ที่สองแล้วรัน frontend:

   ```powershell
   npm run dev
   ```

   Vite ส่ง `/api` ไปยัง Node server ที่ `localhost:3001` โดยอัตโนมัติ

   หากต้องการดูหน้า Dashboard ก่อนสร้างบัญชี ให้เปิด preview เฉพาะ development ใน terminal ของ frontend:

   ```powershell
   $env:VITE_DASHBOARD_PREVIEW = "true"
   npm run dev
   ```

   จากนั้นเปิด `/dashboard`; preview นี้แสดงข้อมูลว่างแบบอ่านอย่างเดียว ไม่เรียก API และไม่ปลดล็อกหน้าอื่นหรือ production

4. สำหรับ production ให้ build แล้วรัน Node server ซึ่งให้บริการทั้ง frontend และ API บน origin เดียวกัน:

   ```powershell
   npm run build
   npm start
   ```

   กำหนด `PORT` เพื่อเปลี่ยน port; หากแยก host ของ frontend/API ให้ตั้ง `VITE_API_BASE_URL` ตอน build และ `APP_ORIGIN` บน server

ระบบเก็บ password hash ด้วย PBKDF2-SHA-256 ใน `app_users`; รหัสผ่านและ session token จะไม่ถูกบันทึกเป็นข้อความธรรมดาในฐานข้อมูล อีเมลเป็นข้อมูลติดต่อเท่านั้น (ยังไม่มี flow ยืนยันอีเมลหรือกู้คืนรหัสผ่าน) ควรตั้งรหัสผ่านที่รัดกุม และห้ามเปิดเผย service-role key ให้ client

หากอัปเกรดฐานข้อมูลเดิม ให้สำรองข้อมูลก่อนรัน schema ใหม่ บัญชีเดิมที่อยู่ใน Supabase Auth จะไม่สามารถใช้ล็อกอินแบบใหม่ได้ และสินค้า/ยอดขายเดิมจะยังผูกกับ UUID เดิม จึงต้องจัดการย้ายข้อมูล/สร้างบัญชีใหม่แยกต่างหากก่อนใช้งานจริง สคริปต์ schema จะไม่ลบข้อมูลเดิม

```sh
npm install
```

จากนั้นรัน `npm run dev:api` และ `npm run dev` ในคนละ terminal ตามขั้นตอนด้านบน

เว็บเบราว์เซอร์เรียกเฉพาะ Node.js API; มีเพียง server เท่านั้นที่เชื่อม Supabase Data API ด้วย service key

สร้าง production build:

```sh
npm run build
```

รัน unit tests:

```sh
npm test
```

## Deploy บน Vercel

1. ใน Vercel Project Settings ให้ใช้ค่า build/deploy defaults ต่อไปนี้:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
2. เพิ่ม environment variables ฝั่ง server ใน Vercel โดยไม่เติม prefix `VITE_`:
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY` หรือ `SUPABASE_SERVICE_ROLE_KEY`
   - `APP_ORIGIN` (domain production เช่น `https://mini-erp.vercel.app`) หากต้องการจำกัด CORS
3. ห้ามตั้งชื่อ environment variable ของ secret key ด้วย `VITE_*`
4. Deploy จาก branch หลักหรือ GitHub integration; `vercel.json` route `/api/*` ไปยัง Node.js serverless handler และ route หน้าเว็บส่วนที่เหลือไปยัง SPA fallback

ห้ามนำ service-role/secret key มาใส่ใน `VITE_*` หรือ commit ลง repository; ตั้งค่า key เฉพาะใน environment ของ Node.js server

## สร้างบัญชี superuser

สร้างบัญชี `superuser@mail.com` ใน `app_users` โดยไม่ต้องสมัครผ่านหน้าเว็บ เปิด PowerShell ที่โฟลเดอร์โปรเจกต์แล้วกำหนดตัวแปรสภาพแวดล้อมชั่วคราว:

```powershell
$env:SUPABASE_URL = "https://your-project.supabase.co"
$env:SUPABASE_SECRET_KEY = "your-secret-key"
$env:SUPERUSER_PASSWORD = "your-password"
npm run create:superuser
```

หากใช้ `service_role` key แบบเดิม ให้กำหนดเป็น `SUPABASE_SERVICE_ROLE_KEY` แทน `SUPABASE_SECRET_KEY` ตั้ง `SUPERUSER_PASSWORD` เป็นรหัสผ่านที่ต้องการ (อย่างน้อย 6 ตัวอักษร); username จะใช้ส่วนก่อน `@` ของอีเมล หรือกำหนด `SUPERUSER_USERNAME` เอง สคริปต์สร้าง PBKDF2 hash รูปแบบเดียวกับ Node.js API และไม่บันทึกรหัสผ่านหรือ key ลงในโค้ด ห้ามนำ key สำหรับจัดการระบบไปไว้ในเว็บเบราว์เซอร์หรือ Git

## การย้ายข้อมูลเดิม

เมื่อล็อกอินครั้งแรก บัญชีที่ยังไม่มีสินค้าและยอดขายจะนำข้อมูลเดิมจาก `mini-erp-data-v1` ใน LocalStorage ไปยัง Supabase อัตโนมัติ หากไม่มีข้อมูลเดิม ระบบจะคัดลอกสินค้า demo 5 รายการจาก `sample_products` ไปยัง `products` ของบัญชีนั้น หลังนำเข้าข้อมูลเดิมสำเร็จ แอปจะลบ LocalStorage key เก่า ตารางและ RPC ใช้โดย Node.js API ผ่าน service key เท่านั้น; RLS เปิดไว้และไม่มี policy/grant สำหรับ anon หรือ authenticated
