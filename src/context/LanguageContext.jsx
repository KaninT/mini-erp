import { useEffect, useMemo, useState } from 'react'
import { LanguageContext } from './language-context'

const translations = {
  'มินิมาร์ท': 'Mini Mart',
  'ระบบจัดการร้านค้า': 'Store management system',
  'เมนูหลัก': 'Main menu',
  'ซ่อนแถบเมนู': 'Hide sidebar',
  'แสดงแถบเมนู': 'Show sidebar',
  'สินค้าและสต็อก': 'Products & inventory',
  'บันทึกการขาย': 'New sale',
  'ประวัติการขาย': 'Sales history',
  'จัดการร้านได้ง่ายขึ้น': 'Manage your store with ease',
  'ข้อมูลสินค้าและยอดขายจัดเก็บอย่างปลอดภัยบน Supabase': 'Your product and sales data is securely stored on Supabase',
  'บัญชีร้านค้า': 'Store account',
  'ออนไลน์': 'Online',
  'ออกจากระบบ': 'Sign out',
  'เมนูผู้ใช้': 'User menu',
  'ข้อมูลผู้ใช้': 'User profile',
  'จัดการข้อมูลบัญชีของคุณ': 'Manage your account information',
  'ชื่อที่แสดง': 'Display name',
  'ระบุชื่อที่ต้องการแสดง': 'Enter the name to display',
  'กรุณากรอกชื่อที่แสดง': 'Enter a display name',
  'บันทึกข้อมูล': 'Save changes',
  'บันทึกข้อมูลไม่สำเร็จ': 'Failed to save changes',
  'ข้อมูลผู้ใช้ได้รับการบันทึกแล้ว': 'Profile updated',
  'ร้านค้าของฉัน': 'My store',
  'กำลังโหลดข้อมูลร้านค้าจาก Supabase...': 'Loading store data from Supabase...',
  'เชื่อมต่อฐานข้อมูลไม่สำเร็จ': 'Could not connect to the database',
  'ลองอีกครั้ง': 'Try again',
  'ปิดข้อความ': 'Dismiss notification',
  'ภาพรวมร้านค้า': 'Store overview',
  'สวัสดี, เจ้าของร้าน 👋': 'Hello, Store Owner 👋',
  'นี่คือสรุปภาพรวมร้านค้าของคุณในวันนี้': "Here's your store summary for today",
  'ยอดขายรวม': 'Total sales',
  'จากบิลขายทั้งหมด {count} รายการ': 'Across {count} sales',
  'จำนวนรายการขาย': 'Number of sales',
  'บิลขายที่บันทึกไว้ทั้งหมด': 'Total recorded sales',
  'สินค้าทั้งหมด': 'Total products',
  'ต้องเติมสต็อก {count} รายการ': '{count} items need restocking',
  'สรุปข้อมูลร้านค้า': 'Store summary',
  'สินค้าใกล้หมด': 'Low stock',
  '{count} รายการ': '{count} items',
  'รายการสินค้าที่มีจำนวนคงเหลือน้อยกว่า 5 ชิ้น': 'Products with fewer than 5 units in stock',
  'ดูสินค้าทั้งหมด': 'View all products',
  'สต็อกสินค้าพร้อมขาย': 'All products are in stock',
  'ไม่มีสินค้าที่ต่ำกว่า 5 ชิ้นในขณะนี้': 'No products are below 5 units right now',
  'รายการขายล่าสุด': 'Recent sales',
  'บิลขายที่บันทึกเข้าระบบล่าสุด': 'Latest sales recorded',
  'ดูประวัติทั้งหมด': 'View all history',
  'ยังไม่มีรายการขาย': 'No sales yet',
  'เริ่มบันทึกการขายเพื่อดูสรุปของร้านที่นี่': 'Record a sale to see your store summary here',
  'จัดการสินค้า': 'Manage products',
  'จัดการรายการสินค้า ราคา และจำนวนคงเหลือในร้าน': 'Manage products, prices, and stock levels',
  'เพิ่มสินค้าใหม่': 'Add product',
  'รายการสินค้าทั้งหมด': 'All products',
  'ค้นหาชื่อหรือรหัสสินค้า': 'Search product name or code',
  'ไม่พบสินค้า': 'No products found',
  'ลองค้นหาด้วยชื่อหรือรหัสสินค้าอื่น': 'Try another product name or code',
  'รหัสสินค้า': 'Product code',
  'ชื่อสินค้า': 'Product name',
  'ราคาขาย': 'Price',
  'จำนวนคงเหลือ': 'In stock',
  'จัดการ': 'Actions',
  'ชิ้น': 'units',
  'แก้ไขสินค้า': 'Edit product',
  'แก้ไข': 'Edit',
  'ลบสินค้า': 'Delete product',
  'ลบ': 'Delete',
  'แสดง {count} รายการ': 'Showing {count} items',
  'ขายหน้าร้าน': 'Point of sale',
  'เลือกสินค้าและจำนวนเพื่อสร้างบิลขายใหม่': 'Choose products and quantities to create a sale',
  'เลือกสินค้า': 'Select products',
  'สินค้าที่มีสต็อกพร้อมขาย': 'Products in stock and ready to sell',
  'สินค้า': 'Product',
  'เลือกสินค้าที่ต้องการ': 'Choose a product',
  'เหลือ {count}': '{count} left',
  'จำนวน': 'Quantity',
  'เพิ่มลงในบิล': 'Add to bill',
  'เหลือ {count} ชิ้น': '{count} units left',
  'ไม่มีสินค้าพร้อมขาย': 'No products available',
  'เพิ่มจำนวนสินค้าในหน้าสินค้าและสต็อก': 'Add stock on the Products & inventory page',
  'รายการในบิล': 'Items in bill',
  'นำ {name} ออกจากบิล': 'Remove {name} from bill',
  'ยังไม่มีสินค้าในบิล': 'No items in bill yet',
  'เลือกสินค้าจากรายการเพื่อเริ่มขาย': 'Select products from the list to start a sale',
  'ยอดรวมสุทธิ': 'Total',
  'ยืนยันการขาย': 'Complete sale',
  'เมื่อยืนยันแล้ว ระบบจะตัดสต็อกสินค้าอัตโนมัติ': 'Stock is automatically deducted when you complete the sale',
  'รายการย้อนหลัง': 'Sales records',
  'ตรวจสอบบิลและรายละเอียดการขายที่บันทึกไว้': 'Review recorded receipts and sale details',
  'บิลขายทั้งหมด': 'All sales',
  'เรียงจากรายการล่าสุด': 'Newest first',
  'ยังไม่มีประวัติการขาย': 'No sales history yet',
  'บิลที่ยืนยันแล้วจะแสดงอยู่ที่หน้านี้': 'Completed sales will appear here',
  'เลขที่บิล': 'Receipt',
  'วันที่และเวลา': 'Date & time',
  'จำนวนสินค้า': 'Items',
  'รายละเอียด': 'Details',
  'ดูบิล': 'View receipt',
  'ตั้งค่าครั้งแรก': 'Initial setup',
  'เชื่อมต่อ Supabase': 'Connect to Supabase',
  'เพิ่ม URL และ anon key ของโปรเจกต์ Supabase ในไฟล์': 'Add your Supabase project URL and anon key to',
  'จากนั้นรันสคริปต์': 'Then run',
  'ใน Supabase SQL Editor แล้วเริ่มแอปใหม่': 'in the Supabase SQL Editor, then restart the app',
  'ยินดีต้อนรับกลับ': 'Welcome back',
  'เริ่มต้นใช้งาน': 'Get started',
  'เข้าสู่ระบบ': 'Sign in',
  'สร้างบัญชีร้านค้า': 'Create a store account',
  'เข้าสู่ระบบเพื่อจัดการสินค้าและยอดขายของคุณ': 'Sign in to manage your products and sales',
  'สมัครด้วยอีเมลเพื่อเริ่มจัดการร้านค้าของคุณ': 'Sign up with email to start managing your store',
  'อีเมล': 'Email',
  'รหัสผ่าน': 'Password',
  'อย่างน้อย 6 ตัวอักษร': 'At least 6 characters',
  'กำลังดำเนินการ...': 'Working...',
  'สมัครสมาชิก': 'Sign up',
  'ยังไม่มีบัญชี?': "Don't have an account?",
  'มีบัญชีอยู่แล้ว?': 'Already have an account?',
  'ข้อมูลร้านค้าของคุณถูกแยกตามบัญชีผู้ใช้': 'Your store data is separated by user account',
  'สมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ': 'You are signed up. Check your email to confirm your account before signing in.',
  'กรุณากรอกรหัสสินค้าและชื่อสินค้า': 'Enter a product code and name',
  'กรุณากรอกราคาขายเป็นตัวเลขตั้งแต่ 0 ขึ้นไป': 'Enter a price of 0 or greater',
  'กรุณากรอกจำนวนคงเหลือเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป': 'Enter a whole number of units in stock (0 or greater)',
  'กรอกรายละเอียดสินค้าให้ครบถ้วน': 'Enter all product details',
  'ปิดหน้าต่าง': 'Close dialog',
  'เช่น กาแฟคั่วบด': 'e.g. Ground coffee',
  'ราคาขาย (บาท)': 'Price (THB)',
  'จำนวนคงเหลือ (ชิ้น)': 'Stock (units)',
  'ยกเลิก': 'Cancel',
  'กำลังบันทึก...': 'Saving...',
  'บันทึกสินค้า': 'Save product',
  'รายละเอียดบิล': 'Receipt details',
  'วันที่ขาย': 'Sale date',
  'เรียบร้อย': 'Done',
  'บาท': 'THB',
  'ภาษา': 'Language',
  'โหลดข้อมูลจาก Supabase ไม่สำเร็จ': 'Failed to load data from Supabase',
  'รหัสสินค้านี้มีอยู่แล้ว กรุณาใช้รหัสอื่น': 'This product code already exists. Choose another code.',
  'บันทึกการแก้ไขสินค้าแล้ว': 'Product changes saved',
  'เพิ่มสินค้าเรียบร้อยแล้ว': 'Product added',
  'บันทึกสินค้าไม่สำเร็จ': 'Failed to save product',
  'ต้องการลบสินค้า "{name}" หรือไม่?': 'Delete product "{name}"?',
  'ลบสินค้าเรียบร้อยแล้ว': 'Product deleted',
  'ลบสินค้าไม่สำเร็จ': 'Failed to delete product',
  'กรุณาเลือกสินค้าและระบุจำนวนให้ถูกต้อง': 'Select a product and enter a valid quantity',
  'สินค้า "{name}" มีในสต็อกเพียง {count} ชิ้น': 'Only {count} units of "{name}" are in stock',
  'เพิ่ม {name} ลงในบิลแล้ว': 'Added {name} to the bill',
  'กรุณาเพิ่มสินค้าในบิลก่อนยืนยันการขาย': 'Add products to the bill before completing the sale',
  'สต็อกสินค้า "{name}" ไม่เพียงพอ กรุณาตรวจสอบอีกครั้ง': 'Not enough stock for "{name}". Please check again.',
  'บันทึกการขาย {id} เรียบร้อยแล้ว': 'Sale {id} recorded',
  'บันทึกการขายไม่สำเร็จ': 'Failed to record sale',
  'ออกจากระบบไม่สำเร็จ': 'Failed to sign out',
  'ยอดรวม': 'Total',
  'กำลังตรวจสอบการเข้าสู่ระบบ...': 'Checking your sign-in...',
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const savedLanguage = window.localStorage.getItem('mini-erp-language')
    return savedLanguage === 'en' ? 'en' : 'th'
  })

  useEffect(() => {
    document.documentElement.lang = language
    document.title = language === 'en'
      ? 'Mini Mart | Store management system'
      : 'มินิมาร์ท | ระบบจัดการร้านค้า'
    document.querySelector('meta[name="description"]')?.setAttribute(
      'content',
      language === 'en'
        ? 'Mini ERP for managing products, inventory, and sales for small stores'
        : 'ระบบ Mini ERP สำหรับจัดการสินค้า สต็อก และการขายของร้านค้าขนาดเล็ก',
    )
    window.localStorage.setItem('mini-erp-language', language)
  }, [language])

  const value = useMemo(() => ({
    language,
    setLanguage(nextLanguage) {
      if (nextLanguage !== 'th' && nextLanguage !== 'en') {
        throw new Error(`Unsupported language: ${nextLanguage}`)
      }
      setLanguage(nextLanguage)
    },
    t(text, values = {}) {
      const translated = language === 'en' ? translations[text] || text : text
      return translated.replace(/\{(\w+)\}/g, (match, key) => (
        Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match
      ))
    },
  }), [language])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}
