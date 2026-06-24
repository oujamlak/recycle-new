'use client';

import { useState, useEffect } from 'react';
import { 
  Search, Trash2, Plus, Minus, ShoppingCart, 
  Check, Printer, X, RefreshCw, AlertCircle 
} from 'lucide-react';
import { getProducts } from './actions/products';
import { createSale } from './actions/sales';

const CATEGORIES = ['ทั้งหมด', 'เหล็ก', 'พลาสติก', 'กระดาษ', 'อลูมิเนียม', 'ทองแดง', 'ขวดแก้ว', 'สังกะสี', 'อื่นๆ'];
const CATEGORY_EMOJIS = {
  'ทั้งหมด': '♻️',
  'เหล็ก': '🔩',
  'พลาสติก': '🥤',
  'กระดาษ': '📦',
  'อลูมิเนียม': '🥫',
  'ทองแดง': '🔌',
  'ขวดแก้ว': '🍾',
  'สังกะสี': '🧱',
  'อื่นๆ': '🏷️'
};

export default function POSPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ทั้งหมด');
  
  // ตะกร้าสินค้า
  const [cart, setCart] = useState([]);
  
  // สถานะโมดอลชำระเงิน
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [amountReceived, setAmountReceived] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  
  // สถานะใบเสร็จ
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);

  // โหลดสินค้าจากฐานข้อมูล
  const loadProducts = async () => {
    setLoading(true);
    const res = await getProducts();
    if (res.success) {
      setProducts(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // ค้นหาและกรองสินค้า
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ทั้งหมด' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // เพิ่มสินค้าเข้าตะกร้า
  const addToCart = (product) => {
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === product.id);
      if (existing) {
        return prevCart.map(item => 
          item.id === product.id 
            ? { ...item, quantity: parseFloat((item.quantity + 1).toFixed(2)) } 
            : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  // ปรับปริมาณ/น้ำหนักสินค้าแบบพิมพ์ตรงๆ
  const updateQuantity = (id, newQty) => {
    const qty = parseFloat(newQty);
    if (isNaN(qty)) return;
    setCart(prevCart => 
      prevCart.map(item => 
        item.id === id ? { ...item, quantity: qty } : item
      )
    );
  };

  // เพิ่ม/ลดทีละ 1 หรือ 0.5
  const adjustQuantity = (id, amount) => {
    setCart(prevCart => 
      prevCart.map(item => {
        if (item.id === id) {
          const newQty = Math.max(0.1, item.quantity + amount);
          return { ...item, quantity: Math.round(newQty * 100) / 100 };
        }
        return item;
      }).filter(item => item.quantity > 0)
    );
  };

  // ลบสินค้าออก
  const removeFromCart = (id) => {
    setCart(prevCart => prevCart.filter(item => item.id !== id));
  };

  // ยอดราคารวม
  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  // คำนวณเงินทอน
  const calculatedChange = amountReceived ? parseFloat(amountReceived) - cartTotal : 0;

  // เปิดโมดอลชำระเงิน
  const handleOpenPayment = () => {
    if (cart.length === 0) return;
    setAmountReceived('');
    setPaymentError('');
    setShowPaymentModal(true);
  };

  // ใส่จำนวนเงินแบบด่วน
  const handleQuickCash = (val) => {
    if (val === 'exact') {
      setAmountReceived(Math.ceil(cartTotal).toString());
    } else {
      const current = parseFloat(amountReceived) || 0;
      setAmountReceived((current + val).toString());
    }
  };

  // กดยืนยันชำระเงิน
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    const received = parseFloat(amountReceived);
    if (isNaN(received) || received < cartTotal) {
      setPaymentError('จำนวนเงินที่รับมาไม่ถูกต้อง หรือน้อยกว่ายอดรวมที่ต้องชำระ');
      return;
    }

    setPaymentLoading(true);
    setPaymentError('');

    const saleData = {
      items: cart.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      total: cartTotal,
      amountReceived: received,
      change: received - cartTotal
    };

    const res = await createSale(saleData);
    setPaymentLoading(false);

    if (res.success) {
      const savedSale = res.data;
      // ใส่รายการสินค้าดั้งเดิมกลับเข้าไปสำหรับแสดงผลบิล
      savedSale.items = cart;
      
      setLastReceipt(savedSale);
      setShowPaymentModal(false);
      setCart([]); // ล้างตะกร้า
      setShowReceiptModal(true);
    } else {
      setPaymentError(res.error || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    }
  };

  return (
    <div className="container" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <div className="pos-layout">
        
        {/* คอลัมน์ซ้าย: รายการสินค้าและตัวกรอง */}
        <div>
          {/* ค้นหา */}
          <div className="search-container">
            <div style={{ position: 'relative', flex: 1 }}>
              <Search 
                size={18} 
                style={{ 
                  position: 'absolute', 
                  left: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  color: 'var(--text-muted)' 
                }} 
              />
              <input 
                type="text" 
                placeholder="ค้นหาชื่อของเก่า..." 
                className="form-control"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '38px' }}
              />
            </div>
            <button 
              className="btn btn-secondary" 
              onClick={loadProducts}
              title="รีเฟรชข้อมูลสินค้า"
              style={{ padding: '0.75rem' }}
            >
              <RefreshCw size={18} className={loading ? 'spin' : ''} />
            </button>
          </div>

          {/* แท็บประเภทสินค้า */}
          <div className="category-list">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                className={`category-card-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                <span className="category-icon">{CATEGORY_EMOJIS[cat] || '♻️'}</span>
                <span style={{ fontSize: '0.85rem' }}>{cat}</span>
              </button>
            ))}
          </div>

          {/* รายชื่อสินค้า */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <RefreshCw size={32} className="spin" style={{ marginBottom: '1rem', color: 'var(--primary)' }} />
              <p>กำลังโหลดรายการของเก่า...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <AlertCircle size={48} style={{ margin: '0 auto 1rem auto', color: 'var(--text-muted)' }} />
              <h3>ไม่พบข้อมูลของเก่าที่ค้นหา</h3>
              <p style={{ marginTop: '0.5rem' }}>คุณสามารถเพิ่มเมนูสินค้าใหม่ได้ที่หน้าแอดมิน</p>
            </div>
          ) : (
            <div className="products-grid">
              {filteredProducts.map(product => (
                <div 
                  key={product.id}
                  className="product-card"
                  data-category={product.category}
                  onClick={() => addToCart(product)}
                >
                  <div className="product-card-category">{product.category}</div>
                  <div className="product-card-name">{product.name}</div>
                  <div className="product-card-price">
                    {product.price.toFixed(2)}
                    <span className="product-card-unit"> ฿ / {product.unit}</span>
                  </div>
                  <div style={{ 
                    position: 'absolute', 
                    bottom: '10px', 
                    right: '10px', 
                    background: 'var(--primary-light)',
                    color: 'var(--primary)',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.9rem',
                    fontWeight: 'bold'
                  }}>
                    +
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* คอลัมน์ขวา: ตะกร้าสินค้า */}
        <div>
          <div className="cart-panel">
            <div className="cart-header">
              <h2 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShoppingCart size={20} style={{ color: 'var(--primary)' }} />
                <span>รายการของเก่าที่จะขาย</span>
              </h2>
              <span className="badge badge-success">{cart.length} รายการ</span>
            </div>

            <div className="cart-items-container">
              {cart.length === 0 ? (
                <div className="cart-empty">
                  <ShoppingCart size={48} style={{ color: 'var(--border-focus)', opacity: 0.5 }} />
                  <p>ตะกร้าว่างเปล่า</p>
                  <p style={{ fontSize: '0.8rem', textAlign: 'center' }}>คลิกเลือกประเภทของเก่าด้านซ้าย<br />เพื่อใส่ลงในตะกร้า</p>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-info">
                      <span className="cart-item-name">{item.name}</span>
                      <span className="cart-item-price">{item.price.toFixed(2)} บาท / {item.unit}</span>
                    </div>
                    <div className="cart-item-actions">
                      <button 
                        className="btn btn-secondary btn-icon"
                        style={{ padding: '0.2rem', minWidth: '24px', height: '24px' }}
                        onClick={() => adjustQuantity(item.id, -0.5)}
                      >
                        <Minus size={14} />
                      </button>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        className="qty-input"
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.id, e.target.value)}
                      />
                      <button 
                        className="btn btn-secondary btn-icon"
                        style={{ padding: '0.2rem', minWidth: '24px', height: '24px' }}
                        onClick={() => adjustQuantity(item.id, 0.5)}
                      >
                        <Plus size={14} />
                      </button>
                      
                      <span className="cart-item-subtotal">
                        {(item.price * item.quantity).toFixed(2)} ฿
                      </span>

                      <button 
                        className="btn btn-outline-danger btn-icon"
                        style={{ padding: '0.3rem', marginLeft: '0.25rem', minWidth: '24px', height: '24px' }}
                        onClick={() => removeFromCart(item.id)}
                        title="ลบรายการ"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="cart-footer">
              <div className="cart-summary-row">
                <span>จำนวนรวม</span>
                <span>{cart.reduce((sum, item) => sum + item.quantity, 0).toFixed(2)} กก./ชิ้น</span>
              </div>
              <div className="cart-summary-row total">
                <span>ยอดเงินสุทธิ</span>
                <span>{cartTotal.toFixed(2)} ฿</span>
              </div>
              
              <button 
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.9rem', fontSize: '1.05rem', marginTop: '0.5rem' }}
                disabled={cart.length === 0}
                onClick={handleOpenPayment}
              >
                <Check size={20} />
                <span>ชำระเงิน (รับเงินสด)</span>
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* 1. Modal ชำระเงิน */}
      {showPaymentModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>ชำระเงิน / รับเงินสด</h2>
              <button 
                className="btn btn-secondary btn-icon" 
                style={{ borderRadius: '50%', minWidth: '32px', height: '32px' }}
                onClick={() => setShowPaymentModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit}>
              <div className="card" style={{ backgroundColor: 'var(--primary-light)', border: 'none', marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem', color: 'var(--text-main)', alignItems: 'center' }}>
                  <span>ยอดชำระเงินทั้งหมด:</span>
                  <span style={{ fontWeight: 'bold', fontSize: '1.4rem' }}>{cartTotal.toFixed(2)} บาท</span>
                </div>
              </div>

              <div className="form-group">
                <label>จำนวนเงินสดที่รับมา (บาท):</label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  className="form-control"
                  placeholder="กรอกยอดเงิน..."
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  required
                  autoFocus
                  style={{ fontSize: '1.2rem', padding: '0.85rem' }}
                />
              </div>

              {/* ปุ่มเงินสดด่วน */}
              <div style={{ marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.4rem' }}>ปุ่มลัดระบุยอดเงิน:</span>
                <div className="quick-cash-grid">
                  <button type="button" className="quick-cash-btn" onClick={() => handleQuickCash('exact')}>พอดีบิล</button>
                  <button type="button" className="quick-cash-btn" onClick={() => handleQuickCash(50)}>+50</button>
                  <button type="button" className="quick-cash-btn" onClick={() => handleQuickCash(100)}>+100</button>
                  <button type="button" className="quick-cash-btn" onClick={() => handleQuickCash(500)}>+500</button>
                </div>
              </div>

              {/* คำนวณเงินทอน */}
              <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', flexDirection: 'row', alignItems: 'center' }}>
                <span style={{ fontSize: '1rem' }}>เงินทอน:</span>
                <span style={{ 
                  fontWeight: 'bold', 
                  fontSize: '1.4rem', 
                  color: calculatedChange < 0 ? 'var(--danger)' : 'var(--primary)' 
                }}>
                  {calculatedChange >= 0 ? `${calculatedChange.toFixed(2)} บาท` : `ยังขาดอีก ${Math.abs(calculatedChange).toFixed(2)} บาท`}
                </span>
              </div>

              {paymentError && (
                <div style={{ color: 'var(--danger)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1rem' }}>
                  <AlertCircle size={16} />
                  <span>{paymentError}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.85rem', fontSize: '1.1rem' }}
                disabled={paymentLoading || !amountReceived || parseFloat(amountReceived) < cartTotal}
              >
                {paymentLoading ? 'กำลังบันทึก...' : 'ยืนยันชำระเงิน'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Modal ใบเสร็จ */}
      {showReceiptModal && lastReceipt && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '420px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.25rem 0.5rem 1.25rem' }}>
              <h2 style={{ fontSize: '1.1rem' }}>ทำรายการสำเร็จแล้ว</h2>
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
                  <div style={{ fontSize: '0.7rem', color: '#888', marginTop: '0.2rem' }}>เลขที่: {lastReceipt.id}</div>
                  <div style={{ fontSize: '0.7rem', color: '#888' }}>
                    วันที่: {new Date(lastReceipt.createdAt).toLocaleString('th-TH')}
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
                  {lastReceipt.items.map((item, idx) => (
                    <div key={idx} className="receipt-item-row">
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                      <span className="price">{item.price.toFixed(2)}</span>
                      <span className="qty">{item.quantity.toFixed(1)} {item.unit || 'กก.'}</span>
                      <span className="subtotal">{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="receipt-divider"></div>

                <div className="receipt-row bold">
                  <span>ยอดสุทธิ</span>
                  <span>{lastReceipt.total.toFixed(2)} บาท</span>
                </div>
                <div className="receipt-row">
                  <span>รับเงินสด</span>
                  <span>{lastReceipt.amountReceived.toFixed(2)} บาท</span>
                </div>
                <div className="receipt-row bold">
                  <span>เงินทอน</span>
                  <span>{lastReceipt.change.toFixed(2)} บาท</span>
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
                  <Printer size={18} />
                  <span>พิมพ์บิล</span>
                </button>
                <button 
                  className="btn btn-primary" 
                  style={{ flex: 1 }}
                  onClick={() => setShowReceiptModal(false)}
                >
                  <span>เสร็จสิ้น</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
