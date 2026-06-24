'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  BarChart3, History, Settings, Plus, Edit2, Trash2, 
  RefreshCw, DollarSign, FileText, Check, X, AlertCircle, TrendingUp 
} from 'lucide-react';
import { getProducts, addProduct, updateProduct, deleteProduct } from '../actions/products';
import { getSalesHistory, getDashboardStats } from '../actions/sales';

const CATEGORIES = ['เหล็ก', 'พลาสติก', 'กระดาษ', 'อลูมิเนียม', 'ทองแดง', 'ขวดแก้ว', 'สังกะสี', 'อื่นๆ'];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  
  // ข้อมูลจาก DB
  const [products, setProducts] = useState([]);
  const [salesHistory, setSalesHistory] = useState([]);
  const [stats, setStats] = useState({
    totalSalesValueToday: 0,
    totalBillsToday: 0,
    bestSellers: []
  });

  // คอนโทรลฟอร์ม
  const [productForm, setProductForm] = useState({ name: '', price: '', unit: 'กก.', category: 'เหล็ก' });
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const addFormRef = useRef(null);

  // การแก้ไขสินค้า
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', price: '', unit: '', category: '' });
  const [editError, setEditError] = useState('');

  // ใบเสร็จในหน้าประวัติ
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // โหลดข้อมูลทั้งหมด
  const loadAllData = async () => {
    setLoading(true);
    
    // โหลดสินค้า
    const prodRes = await getProducts();
    if (prodRes.success) setProducts(prodRes.data);

    // โหลดประวัติขาย
    const salesRes = await getSalesHistory();
    if (salesRes.success) setSalesHistory(salesRes.data);

    // โหลดแดชบอร์ดสถิติ
    const statsRes = await getDashboardStats();
    if (statsRes.success) setStats(statsRes.data);

    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // ส่งฟอร์มเพิ่มสินค้า
  const handleAddProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!productForm.name || !productForm.price) {
      setFormError('กรุณากรอกชื่อและราคาสินค้า');
      return;
    }

    const price = parseFloat(productForm.price);
    if (isNaN(price) || price < 0) {
      setFormError('กรุณากรอกราคาที่ถูกต้อง');
      return;
    }

    const res = await addProduct({
      name: productForm.name,
      price: price,
      unit: productForm.unit,
      category: productForm.category
    });

    if (res.success) {
      setFormSuccess('เพิ่มสินค้าใหม่สำเร็จแล้ว!');
      setProductForm({ name: '', price: '', unit: 'กก.', category: 'เหล็ก' });
      if (addFormRef.current) addFormRef.current.reset();
      
      // โหลดข้อมูลสินค้าและแดชบอร์ดใหม่
      const prodRes = await getProducts();
      if (prodRes.success) setProducts(prodRes.data);
    } else {
      setFormError(res.error || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    }
  };

  // ลบสินค้า
  const handleDeleteProduct = async (id) => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะลบประเภทของเก่านี้? การลบนี้จะไม่ส่งผลต่อบิลประวัติการขายที่บันทึกไปแล้ว')) return;
    
    const res = await deleteProduct(id);
    if (res.success) {
      setProducts(prev => prev.filter(p => p.id !== id));
      
      // โหลดแดชบอร์ดสถิติใหม่ด้วย (เนื่องจากหน่วยขายอาจต้องคำนวณใหม่)
      const statsRes = await getDashboardStats();
      if (statsRes.success) setStats(statsRes.data);
    } else {
      alert(res.error || 'ไม่สามารถลบสินค้าได้');
    }
  };

  // เริ่มแก้ไขสินค้า (เปิด Modal)
  const startEditProduct = (prod) => {
    setEditingProduct(prod);
    setEditForm({
      name: prod.name,
      price: prod.price.toString(),
      unit: prod.unit,
      category: prod.category
    });
    setEditError('');
  };

  // ส่งฟอร์มแก้ไขสินค้า
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditError('');

    if (!editForm.name || !editForm.price) {
      setEditError('กรุณากรอกข้อมูลให้ครบถ้วน');
      return;
    }

    const price = parseFloat(editForm.price);
    if (isNaN(price) || price < 0) {
      setEditError('กรุณากรอกราคาสินค้าให้ถูกต้อง');
      return;
    }

    const res = await updateProduct(editingProduct.id, {
      name: editForm.name,
      price: price,
      unit: editForm.unit,
      category: editForm.category
    });

    if (res.success) {
      setEditingProduct(null);
      
      // โหลดข้อมูลใหม่
      const prodRes = await getProducts();
      if (prodRes.success) setProducts(prodRes.data);
      const statsRes = await getDashboardStats();
      if (statsRes.success) setStats(statsRes.data);
    } else {
      setEditError(res.error || 'ไม่สามารถแก้ไขข้อมูลได้');
    }
  };

  // แสดงใบเสร็จประวัติ
  const viewHistoryReceipt = (sale) => {
    setSelectedReceipt(sale);
    setShowReceiptModal(true);
  };

  return (
    <div className="container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      
      {/* ส่วนหัวแอดมิน */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', color: 'var(--text-main)' }}>แผงผู้ดูแลระบบสำหรับเจ้าของร้าน</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>จัดการข้อมูลสินค้า ตรวจดูยอดขาย และรายงานประสิทธิภาพร้านค้า</p>
        </div>
        <button 
          className="btn btn-secondary" 
          onClick={loadAllData}
          disabled={loading}
          style={{ padding: '0.65rem 1rem' }}
        >
          <RefreshCw size={16} className={loading ? 'spin' : ''} />
          <span>โหลดข้อมูลใหม่</span>
        </button>
      </div>

      {/* แถบแท็บเมนู */}
      <div className="admin-tabs">
        <button 
          className={`admin-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <BarChart3 size={18} />
          <span>สรุปยอดขายวันนี้</span>
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <History size={18} />
          <span>ประวัติการขาย</span>
        </button>
        <button 
          className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
          onClick={() => setActiveTab('products')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Settings size={18} />
          <span>จัดการของเก่า/ราคา</span>
        </button>
      </div>

      {/* หน้าจอหลักตามแท็บ */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '5rem', color: 'var(--text-muted)' }}>
          <RefreshCw size={40} className="spin" style={{ marginBottom: '1rem', color: 'var(--primary)' }} />
          <p style={{ fontSize: '1rem' }}>กำลังโหลดข้อมูลฐานข้อมูล...</p>
        </div>
      ) : (
        <div>
          
          {/* 1. แท็บภาพรวม (Dashboard) */}
          {activeTab === 'dashboard' && (
            <div>
              {/* การ์ดสรุปตัวเลข */}
              <div className="admin-stats-grid">
                <div className="stat-card">
                  <div className="stat-icon-wrapper sales">
                    <DollarSign size={24} />
                  </div>
                  <div>
                    <span className="stat-title">ยอดขายสะสมวันนี้</span>
                    <div className="stat-value">{stats.totalSalesValueToday.toFixed(2)} ฿</div>
                  </div>
                </div>
                
                <div className="stat-card">
                  <div className="stat-icon-wrapper bills">
                    <FileText size={24} />
                  </div>
                  <div>
                    <span className="stat-title">จำนวนบิลธุรกรรมวันนี้</span>
                    <div className="stat-value">{stats.totalBillsToday} รายการ</div>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon-wrapper items">
                    <TrendingUp size={24} />
                  </div>
                  <div>
                    <span className="stat-title">สินค้าขายดีสูงสุด</span>
                    <div className="stat-value" style={{ fontSize: '1.2rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>
                      {stats.bestSellers.length > 0 ? stats.bestSellers[0].name : 'ไม่มีข้อมูล'}
                    </div>
                  </div>
                </div>
              </div>

              {/* อันดับสินค้าขายดี */}
              <div className="card" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontSize: '1.15rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={18} style={{ color: 'var(--primary)' }} />
                  <span>5 อันดับของเก่าที่ขายดีที่สุด (ยอดขายรวมสูงสุด)</span>
                </h3>

                {stats.bestSellers.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <AlertCircle size={36} style={{ margin: '0 auto 1rem auto', color: 'var(--text-muted)' }} />
                    <p>ยังไม่มีข้อมูลธุรกรรมบันทึกในวันนี้</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>อันดับ</th>
                          <th>ชื่อของเก่า</th>
                          <th style={{ textAlign: 'right' }}>ปริมาณที่ขายออก</th>
                          <th style={{ textAlign: 'right' }}>ยอดขายรวม (บาท)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.bestSellers.map((item, idx) => (
                          <tr key={idx}>
                            <td style={{ fontWeight: 'bold', width: '80px' }}>{idx + 1}</td>
                            <td style={{ fontWeight: '600', color: 'var(--text-main)' }}>{item.name}</td>
                            <td style={{ textAlign: 'right' }}>{item.totalQuantity.toFixed(2)} {item.unit}</td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary)' }}>
                              {item.totalRevenue.toFixed(2)} ฿
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. แท็บประวัติการขาย (History) */}
          {activeTab === 'history' && (
            <div className="card" style={{ padding: '1.5rem' }}>
              <h3 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>ประวัติการขายของเก่าทั้งหมด</h3>
              
              {salesHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  <AlertCircle size={36} style={{ margin: '0 auto 1rem auto', color: 'var(--text-muted)' }} />
                  <p>ยังไม่มีประวัติการขายสินค้าในระบบ</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>วันที่ / เวลา</th>
                        <th>เลขที่ใบเสร็จ</th>
                        <th style={{ textAlign: 'right' }}>ยอดรวมสุทธิ</th>
                        <th style={{ textAlign: 'right' }}>รับเงินมา</th>
                        <th style={{ textAlign: 'right' }}>เงินทอน</th>
                        <th style={{ textAlign: 'center' }}>การกระทำ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesHistory.map((sale) => (
                        <tr key={sale.id}>
                          <td>{new Date(sale.createdAt).toLocaleString('th-TH')}</td>
                          <td style={{ fontFamily: 'monospace', fontWeight: 'bold' }}>{sale.id}</td>
                          <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary)' }}>
                            {sale.total.toFixed(2)} ฿
                          </td>
                          <td style={{ textAlign: 'right' }}>{sale.amountReceived.toFixed(2)} ฿</td>
                          <td style={{ textAlign: 'right' }}>{sale.change.toFixed(2)} ฿</td>
                          <td style={{ textAlign: 'center' }}>
                            <button 
                              className="btn btn-secondary btn-icon"
                              style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                              onClick={() => viewHistoryReceipt(sale)}
                            >
                              <FileText size={14} />
                              <span>ดูใบเสร็จ</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 3. แท็บจัดการเมนูสินค้า (Products) */}
          {activeTab === 'products' && (
            <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '1.5rem' }}>
              
              {/* คอลัมน์ซ้าย: ฟอร์มเพิ่มสินค้า */}
              <div className="card" style={{ height: 'fit-content' }}>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Plus size={18} style={{ color: 'var(--primary)' }} />
                  <span>เพิ่มของเก่าชิ้นใหม่</span>
                </h3>

                <form onSubmit={handleAddProduct} ref={addFormRef}>
                  <div className="form-group">
                    <label>ชื่อของเก่า/สินค้า:</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="เช่น เหล็กหล่อหนา, พลาสติกใสขุ่น"
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>ราคาขาย/ราคาต่อหน่วย (บาท):</label>
                    <input 
                      type="number" 
                      step="0.01"
                      min="0"
                      className="form-control" 
                      placeholder="ราคาต่อ 1 หน่วย"
                      value={productForm.price}
                      onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>หน่วยนับ:</label>
                    <select 
                      className="form-control"
                      value={productForm.unit}
                      onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    >
                      <option value="กก.">กิโลกรัม (กก.)</option>
                      <option value="ขวด">ขวด</option>
                      <option value="ชิ้น">ชิ้น</option>
                      <option value="แผ่น">แผ่น</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>หมวดหมู่ประเภทของเก่า:</label>
                    <select 
                      className="form-control"
                      value={productForm.category}
                      onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    >
                      {CATEGORIES.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  {formError && (
                    <div style={{ color: 'var(--danger)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: '0.5rem 0' }}>
                      <AlertCircle size={16} />
                      <span>{formError}</span>
                    </div>
                  )}

                  {formSuccess && (
                    <div style={{ color: 'var(--primary)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', margin: '0.5rem 0' }}>
                      <Check size={16} />
                      <span>{formSuccess}</span>
                    </div>
                  )}

                  <button 
                    type="submit" 
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
                  >
                    <span>บันทึกสินค้าใหม่</span>
                  </button>
                </form>
              </div>

              {/* คอลัมน์ขวา: รายชื่อสินค้าทั้งหมด */}
              <div className="card">
                <h3 style={{ fontSize: '1.15rem', marginBottom: '1rem' }}>รายการและราคารับซื้อปัจจุบัน ({products.length} รายการ)</h3>

                {products.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                    <p>ยังไม่มีการลงข้อมูลสินค้าใดๆ ในระบบ</p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>ชื่อสินค้า</th>
                          <th>หมวดหมู่</th>
                          <th style={{ textAlign: 'right' }}>ราคาต่อหน่วย</th>
                          <th>หน่วย</th>
                          <th style={{ textAlign: 'center' }}>จัดการ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((p) => (
                          <tr key={p.id}>
                            <td style={{ fontWeight: '600', color: 'var(--text-main)' }}>{p.name}</td>
                            <td>
                              <span className="badge badge-success">{p.category}</span>
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary)' }}>
                              {p.price.toFixed(2)} ฿
                            </td>
                            <td>/{p.unit}</td>
                            <td style={{ textAlign: 'center' }}>
                              <div style={{ display: 'flex', gap: '0.35rem', justifyContent: 'center' }}>
                                <button 
                                  className="btn btn-secondary btn-icon"
                                  style={{ padding: '0.35rem', color: 'var(--primary)' }}
                                  onClick={() => startEditProduct(p)}
                                  title="แก้ไขสินค้า"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button 
                                  className="btn btn-outline-danger btn-icon"
                                  style={{ padding: '0.35rem' }}
                                  onClick={() => handleDeleteProduct(p.id)}
                                  title="ลบสินค้า"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      )}

      {/* 1. Modal แก้ไขสินค้า */}
      {editingProduct && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ padding: '1.5rem', maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.2rem' }}>แก้ไขข้อมูลของเก่า</h2>
              <button 
                className="btn btn-secondary btn-icon" 
                style={{ borderRadius: '50%', minWidth: '32px', height: '32px' }}
                onClick={() => setEditingProduct(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label>ชื่อสินค้า:</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>ราคาขายต่อหน่วย (บาท):</label>
                <input 
                  type="number" 
                  step="0.01"
                  min="0"
                  className="form-control" 
                  value={editForm.price}
                  onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>หน่วยนับ:</label>
                <select 
                  className="form-control"
                  value={editForm.unit}
                  onChange={(e) => setEditForm({ ...editForm, unit: e.target.value })}
                >
                  <option value="กก.">กิโลกรัม (กก.)</option>
                  <option value="ขวด">ขวด</option>
                  <option value="ชิ้น">ชิ้น</option>
                  <option value="แผ่น">แผ่น</option>
                </select>
              </div>

              <div className="form-group">
                <label>หมวดหมู่:</label>
                <select 
                  className="form-control"
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {editError && (
                <div style={{ color: 'var(--danger)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1rem' }}>
                  <AlertCircle size={16} />
                  <span>{editError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.75rem', marginTop: '0.5rem' }}
              >
                <span>บันทึกการแก้ไข</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal ดูใบเสร็จประวัติ */}
      {showReceiptModal && selectedReceipt && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.25rem 0.5rem 1.25rem' }}>
              <h2 style={{ fontSize: '1.1rem' }}>ใบเสร็จประวัติการขาย</h2>
              <button 
                className="btn btn-secondary btn-icon" 
                style={{ borderRadius: '50%', minWidth: '32px', height: '32px' }}
                onClick={() => setShowReceiptModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '1rem 1.25rem' }}>
              <div className="receipt">
                <div className="receipt-header">
                  <div className="receipt-title">ออร่า รีไซเคิล</div>
                  <div style={{ fontSize: '0.75rem', color: '#666' }}>ใบเสร็จรับเงิน/ใบเสร็จการซื้อขาย</div>
                  <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '0.2rem' }}>เลขที่: {selectedReceipt.id}</div>
                  <div style={{ fontSize: '0.7rem', color: '#888' }}>
                    วันที่: {new Date(selectedReceipt.createdAt).toLocaleString('th-TH')}
                  </div>
                </div>

                <div className="receipt-divider"></div>

                <div className="receipt-item-row" style={{ fontWeight: 'bold', fontSize: '0.8rem', borderBottom: '1px solid #ddd', paddingBottom: '0.2rem', marginBottom: '0.4rem' }}>
                  <span>รายการ</span>
                  <span className="price">ราคา</span>
                  <span className="qty">จำนวน</span>
                  <span className="subtotal">รวม</span>
                </div>

                <div className="receipt-items">
                  {selectedReceipt.items.map((item, idx) => (
                    <div key={idx} className="receipt-item-row">
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.productName}</span>
                      <span className="price">{item.price.toFixed(2)}</span>
                      <span className="qty">{item.quantity.toFixed(1)} {item.unit || 'หน่วย'}</span>
                      <span className="subtotal">{item.subtotal.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="receipt-divider"></div>

                <div className="receipt-row bold">
                  <span>ยอดสุทธิ</span>
                  <span>{selectedReceipt.total.toFixed(2)} บาท</span>
                </div>
                <div className="receipt-row">
                  <span>รับเงินสด</span>
                  <span>{selectedReceipt.amountReceived.toFixed(2)} บาท</span>
                </div>
                <div className="receipt-row bold">
                  <span>เงินทอน</span>
                  <span>{selectedReceipt.change.toFixed(2)} บาท</span>
                </div>

                <div className="receipt-divider"></div>

                <div className="receipt-footer">
                  <p>ขอบคุณที่รักษ์โลก ร่วมลดขยะกับเรา!</p>
                  <p style={{ marginTop: '0.2rem' }}>Aura Recycle POS</p>
                  <div className="barcode"></div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem' }}>
                <button 
                  className="btn btn-secondary" 
                  style={{ flex: 1 }}
                  onClick={() => window.print()}
                >
                  <span>พิมพ์บิล</span>
                </button>
                <button 
                  className="btn btn-primary" 
                  style={{ flex: 1 }}
                  onClick={() => setShowReceiptModal(false)}
                >
                  <span>ปิดหน้าต่าง</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
