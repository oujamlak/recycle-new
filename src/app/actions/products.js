'use server';

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';

// เมนูเริ่มต้นที่เป็นตัวอย่าง
const DEFAULT_PRODUCTS = [
  { name: 'เหล็กหนา', price: 6.50, unit: 'กก.', category: 'เหล็ก' },
  { name: 'เหล็กบาง/เหล็กเส้น', price: 5.00, unit: 'กก.', category: 'เหล็ก' },
  { name: 'พลาสติกขวดใส (PET)', price: 9.00, unit: 'กก.', category: 'พลาสติก' },
  { name: 'พลาสติกรวม/ขวดสี', price: 4.00, unit: 'กก.', category: 'พลาสติก' },
  { name: 'กระดาษกล่องลูกฟูก (หนา)', price: 3.50, unit: 'กก.', category: 'กระดาษ' },
  { name: 'กระดาษขาวดำ/สมุด (บาง)', price: 5.50, unit: 'กก.', category: 'กระดาษ' },
  { name: 'อลูมิเนียมกระป๋องเครื่องดื่ม', price: 35.00, unit: 'กก.', category: 'อลูมิเนียม' },
  { name: 'อลูมิเนียมหนา', price: 45.00, unit: 'กก.', category: 'อลูมิเนียม' },
  { name: 'ทองแดงปอกสายไฟ (ใหญ่)', price: 230.00, unit: 'กก.', category: 'ทองแดง' },
  { name: 'ทองแดงรวม/ทองแดงเผา', price: 190.00, unit: 'กก.', category: 'ทองแดง' },
  { name: 'ขวดแก้วใส/ขวดเบียร์', price: 1.50, unit: 'ขวด', category: 'ขวดแก้ว' },
  { name: 'สังกะสีแผ่นเก่า', price: 8.00, unit: 'กก.', category: 'สังกะสี' }
];

export async function seedProductsIfNeeded() {
  try {
    const count = await prisma.product.count();
    if (count === 0) {
      await prisma.product.createMany({
        data: DEFAULT_PRODUCTS
      });
      console.log('Seeded default products successfully.');
    }
  } catch (error) {
    console.error('Error seeding products:', error);
  }
}

export async function getProducts() {
  await seedProductsIfNeeded();
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: 'asc' }
    });
    return { success: true, data: products };
  } catch (error) {
    console.error('Error getting products:', error);
    return { success: false, error: 'ไม่สามารถดึงข้อมูลสินค้าได้' };
  }
}

export async function addProduct(formData) {
  const name = formData.name;
  const price = parseFloat(formData.price);
  const unit = formData.unit || 'กก.';
  const category = formData.category || 'อื่นๆ';

  if (!name || isNaN(price)) {
    return { success: false, error: 'กรุณากรอกชื่อและราคาให้ถูกต้อง' };
  }

  try {
    const newProduct = await prisma.product.create({
      data: { name, price, unit, category }
    });
    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true, data: newProduct };
  } catch (error) {
    console.error('Error adding product:', error);
    if (error.code === 'P2002') {
      return { success: false, error: 'มีสินค้านี้อยู่ในระบบแล้ว' };
    }
    return { success: false, error: 'ไม่สามารถเพิ่มสินค้าได้' };
  }
}

export async function updateProduct(id, data) {
  const { name, price, unit, category } = data;
  if (!name || isNaN(price)) {
    return { success: false, error: 'ข้อมูลไม่ถูกต้อง' };
  }

  try {
    const updated = await prisma.product.update({
      where: { id },
      data: { name, price: parseFloat(price), unit, category }
    });
    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true, data: updated };
  } catch (error) {
    console.error('Error updating product:', error);
    if (error.code === 'P2002') {
      return { success: false, error: 'มีชื่อสินค้านี้อยู่ในระบบแล้ว' };
    }
    return { success: false, error: 'ไม่สามารถแก้ไขข้อมูลสินค้าได้' };
  }
}

export async function deleteProduct(id) {
  try {
    await prisma.product.delete({
      where: { id }
    });
    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true };
  } catch (error) {
    console.error('Error deleting product:', error);
    return { success: false, error: 'ไม่สามารถลบสินค้าได้' };
  }
}
