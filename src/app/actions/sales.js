'use server';

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';

export async function createSale(data) {
  const { items, total, amountReceived, change } = data;
  if (!items || items.length === 0 || isNaN(total) || isNaN(amountReceived)) {
    return { success: false, error: 'ข้อมูลการชำระเงินไม่ถูกต้อง' };
  }

  // สร้างเลขที่ใบเสร็จ REC-YYYYMMDD-XXXX
  // แปลงเขตเวลาของเซิร์ฟเวอร์เพื่อให้แสดงวันที่ไทยถูกต้อง (ใช้ offset กทม. +7 ชม.)
  const now = new Date();
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const bangkokTime = new Date(utc + (3600000 * 7));
  const todayStr = bangkokTime.toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const saleId = `REC-${todayStr}-${randomSuffix}`;

  try {
    const sale = await prisma.$transaction(async (tx) => {
      // 1. สร้าง Record การขาย
      const newSale = await tx.sale.create({
        data: {
          id: saleId,
          total: parseFloat(total),
          amountReceived: parseFloat(amountReceived),
          change: parseFloat(change),
        }
      });

      // 2. สร้าง Record รายการสินค้าในใบเสร็จ
      const itemCreates = items.map(item => ({
        saleId: saleId,
        productId: item.id,
        productName: item.name,
        price: parseFloat(item.price),
        quantity: parseFloat(item.quantity),
        subtotal: parseFloat(item.price) * parseFloat(item.quantity)
      }));

      await tx.saleItem.createMany({
        data: itemCreates
      });

      return newSale;
    });

    revalidatePath('/');
    revalidatePath('/admin');
    return { success: true, data: sale };
  } catch (error) {
    console.error('Error creating sale:', error);
    return { success: false, error: 'ไม่สามารถบันทึกการขายได้' };
  }
}

export async function getSalesHistory() {
  try {
    const sales = await prisma.sale.findMany({
      include: {
        items: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    });
    return { success: true, data: sales };
  } catch (error) {
    console.error('Error getting sales history:', error);
    return { success: false, error: 'ไม่สามารถดึงประวัติการขายได้' };
  }
}

export async function getDashboardStats() {
  try {
    // คำนวณวันปัจจุบันตามโซนเวลาประเทศไทย (+7)
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const bangkokToday = new Date(utc + (3600000 * 7));

    const startOfToday = new Date(bangkokToday);
    startOfToday.setHours(0, 0, 0, 0);
    // แปลงกลับเป็น UTC เผื่อเซิร์ฟเวอร์เก็บเป็น UTC
    const startOfTodayUTC = new Date(startOfToday.getTime() - (3600000 * 7));

    const endOfToday = new Date(bangkokToday);
    endOfToday.setHours(23, 59, 59, 999);
    const endOfTodayUTC = new Date(endOfToday.getTime() - (3600000 * 7));

    // 1. ยอดขายรวมวันนี้
    const salesToday = await prisma.sale.findMany({
      where: {
        createdAt: {
          gte: startOfTodayUTC,
          lte: endOfTodayUTC
        }
      }
    });

    const totalSalesValueToday = salesToday.reduce((sum, s) => sum + s.total, 0);
    const totalBillsToday = salesToday.length;

    // 2. สินค้าขายดีที่สุด (รวมทุกออเดอร์)
    const allItems = await prisma.saleItem.findMany();
    const itemMap = {};

    allItems.forEach(item => {
      if (!itemMap[item.productName]) {
        itemMap[item.productName] = {
          name: item.productName,
          totalQuantity: 0,
          totalRevenue: 0,
        };
      }
      itemMap[item.productName].totalQuantity += item.quantity;
      itemMap[item.productName].totalRevenue += item.subtotal;
    });

    // ดึงหน่วยของแต่ละสินค้า
    const products = await prisma.product.findMany({ select: { name: true, unit: true } });
    const productUnits = {};
    products.forEach(p => {
      productUnits[p.name] = p.unit;
    });

    const bestSellers = Object.values(itemMap).map(item => ({
      ...item,
      unit: productUnits[item.name] || 'กก.'
    })).sort((a, b) => b.totalRevenue - a.totalRevenue);

    return {
      success: true,
      data: {
        totalSalesValueToday,
        totalBillsToday,
        bestSellers: bestSellers.slice(0, 5)
      }
    };
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    return { success: false, error: 'ไม่สามารถดึงข้อมูลสถิติได้' };
  }
}
