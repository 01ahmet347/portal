import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Users, BookOpen, Image as ImageIcon, FileText, Settings, 
  LogOut, LayoutDashboard, PlusCircle, List, User, CheckCircle, 
  XCircle, Trash2, Edit, Download, Printer, Bell, Menu, X, 
  Calendar, MapPin, Award, Clock, BookOpenCheck, ChevronRight, 
  Save, Info, Camera, Building, Phone, MessageSquare, Eye, 
  RefreshCw, ZoomIn, Search, Star, HelpCircle, FileDown
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot, deleteDoc, updateDoc } from 'firebase/firestore';

// Firebase Yapılandırması ve Başlatılması
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {
  apiKey: "mock-key",
  authDomain: "mock-auth",
  projectId: "mock-project",
  storageBucket: "mock-storage",
  messagingSenderId: "mock-sender",
  appId: "mock-app"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'volunteer-portal-1';

// Rastgele Kimlik Üretici
const generateId = () => Math.random().toString(36).substr(2, 9);

// Türkçe Tarih Biçimlendirici
const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('tr-TR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

// Sarıçam Bölgesindeki Popüler Okullar
const PREDEFINED_SCHOOLS = [
  "Sarıçam Evliya Çelebi İlkokulu",
  "Sarıçam TOKİ Cumhuriyet Anadolu Lisesi",
  "Sarıçam Spor Lisesi",
  "Sarıçam Bilge Kağan İlkokulu",
  "Sarıçam İmam Hatip Ortaokulu",
  "Sarıçam Cihadiye Ortaokulu",
  "Sarıçam Kürkçüler Anadolu Lisesi",
  "Sarıçam Remzi Oğuz Arık İlkokulu",
  "Sarıçam Yıldırım Beyazıt İlkokulu",
  "Sarıçam Ahmet Zenbilci Birinci İlkokulu",
  "Sarıçam Atatürk Ortaokulu",
  "Sarıçam Çukurova Üniversitesi Anaokulu",
  "Sarıçam Bilim ve Sanat Merkezi (BİLSEM)"
];

// Popüler Eğitim Konuları
const PREDEFINED_TOPICS = [
  "Kodlama ve Algoritma Atölyesi",
  "Robotik ve Tasarım Teknolojileri",
  "Yapay Zeka ve Geleceğin Meslekleri",
  "Satranç ve Stratejik Düşünme",
  "Akıl ve Zeka Oyunları",
  "Değerler Eğitimi ve Gönüllülük Bilinci",
  "Etkili İletişim ve Liderlik Becerileri",
  "Sürdürülebilirlik ve Sıfır Atık Atölyesi",
  "Astronomi ve Uzay Bilimleri Atölyesi",
  "Geleneksel Çocuk Oyunları ve Spor"
];

// WhatsApp Numarasını Biçimlendirme Yardımcısı
const cleanPhoneForWhatsApp = (phoneStr) => {
  if (!phoneStr) return '';
  const digits = phoneStr.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return '90' + digits.substring(1);
  }
  if (!digits.startsWith('90')) {
    return '90' + digits;
  }
  return digits;
};

// Görsel Boyutunu Düşürme ve Sıkıştırma Fonksiyonu
const resizeImage = (file, maxDim = 600) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = maxDim;
        const MAX_HEIGHT = maxDim;
        let width = img.width;
        let height = img.height;

        if (width > height && width > MAX_WIDTH) {
          height *= MAX_WIDTH / width;
          width = MAX_WIDTH;
        } else if (height > MAX_HEIGHT) {
          width *= MAX_HEIGHT / height;
          height = MAX_HEIGHT;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
};

// Sol Menü Öğe Bileşeni
function NavItem({ icon, label, active, onClick }) {
  return (
    <button 
      onClick={onClick}
      className={`flex items-center space-x-3 w-full p-3 rounded-xl transition-all duration-200 ${
        active 
          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/30 font-semibold scale-[1.02]' 
          : 'text-slate-400 hover:bg-slate-800/60 hover:text-white hover:pl-4'
      }`}
    >
      {icon}
      <span className="text-sm">{label}</span>
    </button>
  );
}

// İstatistik Kartı Bileşeni
function StatCard({ title, value, icon, colorClass, borderClass, onClick }) {
  return (
    <div 
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-sm border ${borderClass || 'border-slate-100'} flex items-center justify-between transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:shadow-md hover:scale-[1.01] hover:border-slate-200' : ''
      }`}
    >
      <div className="space-y-1">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{title}</p>
        <h3 className="text-3xl font-extrabold text-slate-800 tracking-tight">{value}</h3>
      </div>
      <div className={`p-3.5 rounded-xl ${colorClass} transition-transform duration-300 group-hover:scale-110`}>
        {icon}
      </div>
    </div>
  );
}

// Giriş Ekranı Bileşeni
function LoginView({ onLogin, onGoRegister }) {
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    onLogin(formData.get('email'), formData.get('password'));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="max-w-md w-full bg-slate-900 rounded-3xl shadow-2xl p-8 relative z-10 border border-slate-800 animate-fade-in">
        <div className="text-center mb-8">
          <img 
            src="Adsız tasarım.png" 
            className="h-20 object-contain mx-auto mb-4 hover:scale-105 transition-transform duration-300" 
            alt="Genç 2030 Logo" 
            onError={(e) => { e.target.style.display = 'none'; }} 
          />
          <span className="bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3.5 py-1 rounded-full text-xs font-bold tracking-widest uppercase">GÖNÜLLÜ EĞİTMEN PORTALI</span>
          <h2 className="text-2xl font-black text-white mt-4">Kullanıcı Girişi</h2>
          <p className="text-slate-400 text-sm mt-1.5 font-medium">Sarıçam Gençlik Merkezi Eğitim Portalı</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">E-Posta Adresi</label>
            <input 
              type="email" 
              name="email"
              required 
              className="w-full p-3.5 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none text-white text-sm placeholder-slate-500" 
              placeholder="isim@adres.com"
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider">Şifre</label>
              <button 
                type="button" 
                onClick={() => setShowPass(!showPass)}
                className="text-xs text-blue-400 font-semibold hover:underline focus:outline-none"
              >
                {showPass ? "Gizle" : "Göster"}
              </button>
            </div>
            <input 
              type={showPass ? "text" : "password"} 
              name="password"
              required 
              className="w-full p-3.5 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:outline-none text-white text-sm placeholder-slate-500" 
              placeholder="••••••••"
            />
          </div>
          
          <button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 rounded-2xl font-bold hover:shadow-lg hover:shadow-blue-900/30 transition-all text-sm mt-2">
            Giriş Yap
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-800 text-center text-sm text-slate-400">
          Henüz hesabınız yok mu?{" "}
          <button onClick={onGoRegister} className="text-blue-400 font-bold hover:underline">
            Kayıt Olun
          </button>
        </div>
      </div>
    </div>
  );
}

// Kayıt Ekranı Bileşeni
function RegisterView({ onRegister, onGoLogin, admins, triggerAlert }) {
  const [role, setRole] = useState('egitmen'); 
  const [genclikMerkezi, setGenclikMerkezi] = useState('Sarıçam Gençlik Merkezi');
  const [profilFoto, setProfilFoto] = useState('');

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const resized = await resizeImage(file, 200);
      setProfilFoto(resized);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name');
    const email = formData.get('email');
    const pass = formData.get('password');
    const selectedAdminId = formData.get('selectedAdminId') || '';
    const customMerkez = formData.get('customMerkez') || '';

    if (role === 'egitmen' && !selectedAdminId) {
      triggerAlert("Eksik Bilgi", "Lütfen koordinasyonu sağlayacak bağlı olduğunuz hocayı (Yönetici) seçin.");
      return;
    }
    const finalMerkez = genclikMerkezi === 'Diğer' ? customMerkez : genclikMerkezi;
    onRegister(name, email, pass, role, selectedAdminId, finalMerkez, profilFoto);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-4 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-md w-full bg-slate-900 rounded-3xl shadow-2xl p-8 relative z-10 border border-slate-800 animate-fade-in">
        <div className="text-center mb-6">
          <img 
            src="Adsız tasarım.png" 
            className="h-16 object-contain mx-auto mb-3" 
            alt="Genç 2030 Logo" 
            onError={(e) => { e.target.style.display = 'none'; }} 
          />
          <h2 className="text-2xl font-black text-white">Yeni Kayıt Oluştur</h2>
          <p className="text-slate-400 text-sm mt-1 font-medium">Sarıçam ve Genç 2030 Gönüllü Ekibi</p>
        </div>

        <div className="flex bg-slate-950 p-1 rounded-2xl mb-6 border border-slate-800">
          <button 
            type="button"
            className={`flex-1 py-3 text-xs font-bold uppercase rounded-xl transition-all ${role === 'egitmen' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
            onClick={() => setRole('egitmen')}
          >
            Gönüllü Eğitmen
          </button>
          <button 
            type="button"
            className={`flex-1 py-3 text-xs font-bold uppercase rounded-xl transition-all ${role === 'admin' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
            onClick={() => setRole('admin')}
          >
            Yönetici (Hoca)
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col items-center mb-4">
            <div className="relative group">
              {profilFoto ? (
                <img src={profilFoto} className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-700 shadow-md" alt="Önizleme" />
              ) : (
                <div className="w-20 h-20 bg-slate-800 rounded-2xl flex items-center justify-center border-2 border-dashed border-slate-700 text-slate-400 hover:text-white transition-colors">
                  <Camera size={24} />
                </div>
              )}
              <label className="absolute -bottom-1 -right-1 bg-blue-600 hover:bg-blue-500 text-white p-1.5 rounded-lg cursor-pointer shadow-md transition-colors">
                <PlusCircle size={12} />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
              </label>
            </div>
            <p className="text-[10px] text-slate-500 mt-1.5 font-bold uppercase">Profil Fotoğrafı Seçin</p>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">Ad Soyad</label>
            <input 
              type="text" 
              name="name"
              required 
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-white text-sm placeholder-slate-550" 
              placeholder="Örn: Ahmet Yılmaz"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">E-Posta Adresi</label>
            <input 
              type="email" 
              name="email"
              required 
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-white text-sm placeholder-slate-550" 
              placeholder="ornek@adres.com"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">Güvenli Şifre</label>
            <input 
              type="password" 
              name="password"
              required 
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-white text-sm placeholder-slate-550" 
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">Gençlik Merkezi</label>
            <select 
              className="w-full p-3 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-slate-200 text-sm"
              value={genclikMerkezi}
              onChange={e => setGenclikMerkezi(e.target.value)}
            >
              <option className="bg-slate-900" value="Sarıçam Gençlik Merkezi">Sarıçam Gençlik Merkezi</option>
              <option className="bg-slate-900" value="Adana Gençlik Merkezi">Adana Gençlik Merkezi</option>
              <option className="bg-slate-900" value="Yüreğir Gençlik Merkezi">Yüreğir Gençlik Merkezi</option>
              <option className="bg-slate-900" value="Çukurova Gençlik Merkezi">Çukurova Gençlik Merkezi</option>
              <option className="bg-slate-900" value="Seyhan Gençlik Merkezi">Seyhan Gençlik Merkezi</option>
              <option className="bg-slate-900" value="Diğer">Diğer (Lütfen Belirtin)</option>
            </select>
          </div>

          {genclikMerkezi === 'Diğer' && (
            <div className="animate-fade-in">
              <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider mb-1.5">Gençlik Merkezi Adı</label>
              <input 
                type="text" 
                name="customMerkez"
                required 
                className="w-full p-3 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-white text-sm" 
                placeholder="Gençlik Merkezi adını giriniz"
              />
            </div>
          )}

          {role === 'egitmen' && (
             <div className="space-y-2">
               <label className="block text-xs font-bold uppercase text-slate-400 tracking-wider">Bağlı Olduğunuz Yönetici (Hoca)</label>
               <select 
                 name="selectedAdminId"
                 required 
                 className="w-full p-3 bg-slate-800 border border-slate-700 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-slate-200 text-sm"
               >
                 <option className="bg-slate-900" value="" disabled>Seçiniz...</option>
                 {admins.map(admin => (
                   <option className="bg-slate-900" key={admin.uid} value={admin.uid}>{admin.ad_soyad}</option>
                 ))}
               </select>
             </div>
          )}

          <button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3.5 rounded-2xl font-bold hover:shadow-lg transition-all text-sm mt-4">
            Kayıt İşlemini Tamamla
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-800 text-center text-sm text-slate-400">
          Zaten üye misiniz?{" "}
          <button onClick={onGoLogin} className="text-blue-400 font-bold hover:underline">
            Giriş Yapın
          </button>
        </div>
      </div>
    </div>
  );
}

// Yönetici Panel Bileşeni
function AdminDashboard({ users, trainings, setView }) {
  const trainers = users.filter(u => u.rol === 'egitmen');
  const studentsCount = trainings.reduce((sum, t) => sum + Number(t.ogrenci_sayisi || 0), 0);
  
  const getMonthlyStats = (trainingsList) => {
    const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
    const stats = {};
    const result = [];
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mName = months[d.getMonth()];
      const year = d.getFullYear();
      const key = `${mName} ${year}`;
      stats[key] = { name: key, count: 0, students: 0 };
      result.push(key);
    }

    trainingsList.forEach(t => {
      if (!t.tarih) return;
      const d = new Date(t.tarih);
      const mName = months[d.getMonth()];
      const year = d.getFullYear();
      const key = `${mName} ${year}`;
      if (stats[key]) {
        stats[key].count += 1;
        stats[key].students += Number(t.ogrenci_sayisi || 0);
      }
    });

    return result.map(k => stats[k]);
  };

  const monthlyData = getMonthlyStats(trainings);
  const maxTrainingCount = Math.max(...monthlyData.map(d => d.count), 1);

  const now = new Date();
  const thisMonthTrainings = trainings.filter(t => {
    const d = new Date(t.tarih);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const trainerCounts = {};
  trainings.forEach(t => { trainerCounts[t.egitmen_ad] = (trainerCounts[t.egitmen_ad] || 0) + 1; });
  const mostActive = Object.keys(trainerCounts).length > 0 ? Object.keys(trainerCounts).reduce((a, b) => trainerCounts[a] > trainerCounts[b] ? a : b) : 'Yok';

  const schoolCounts = {};
  trainings.forEach(t => { schoolCounts[t.okul_adi] = (schoolCounts[t.okul_adi] || 0) + 1; });
  const topSchool = Object.keys(schoolCounts).length > 0 ? Object.keys(schoolCounts).reduce((a, b) => schoolCounts[a] > schoolCounts[b] ? a : b) : 'Yok';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard title="Aktif Gönüllü Eğitmenlerim" value={trainers.length} icon={<Users size={22} />} colorClass="bg-blue-50 text-blue-600 animate-pulse" borderClass="border-blue-100" onClick={() => setView('admin_trainers')} />
        <StatCard title="Toplam Faaliyet Kaydı" value={trainings.length} icon={<BookOpen size={22} />} colorClass="bg-emerald-50 text-emerald-600" borderClass="border-emerald-100" onClick={() => setView('admin_trainings')} />
        <StatCard title="Ulaşılan Toplam Öğrenci" value={studentsCount} icon={<Award size={22} />} colorClass="bg-purple-50 text-purple-600" borderClass="border-purple-100" />
        <StatCard title="Bu Ayki Aktif Eğitim" value={thisMonthTrainings} icon={<CheckCircle size={22} />} colorClass="bg-amber-50 text-amber-600" borderClass="border-amber-100" />
        <StatCard title="En Çok Eğitim Veren" value={mostActive} icon={<Star size={22} />} colorClass="bg-indigo-50 text-indigo-600" borderClass="border-indigo-100" />
        <StatCard title="En Çok Ziyaret Edilen Okul" value={topSchool} icon={<MapPin size={22} />} colorClass="bg-teal-50 text-teal-600" borderClass="border-teal-100" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-850">Aylık Eğitim Performance Grafiği</h3>
            <p className="text-xs text-slate-400 mt-1">Son 6 ayda gerçekleştirilen toplam eğitim sayısı ve erişim</p>
          </div>
          <div className="flex items-end justify-between h-48 pt-6 px-2">
            {monthlyData.map((d, idx) => {
              const heightPercent = (d.count / maxTrainingCount) * 100;
              return (
                <div key={idx} className="flex flex-col items-center flex-1 group">
                  <div className="w-full px-2 relative flex flex-col items-center justify-end h-36">
                    <div className="absolute -top-10 bg-slate-900 text-white text-[10px] px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10 shadow-lg border border-slate-850">
                      {d.count} Eğitim / {d.students} Öğrenci
                    </div>
                    <div 
                      style={{ height: `${Math.max(heightPercent, 5)}%` }} 
                      className="w-8 sm:w-12 bg-gradient-to-t from-blue-600 to-indigo-500 hover:to-indigo-400 rounded-t-xl transition-all duration-500 shadow-md shadow-blue-100"
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 mt-3">{d.name}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-850">Hızlı Kontrol Araçları</h3>
            <p className="text-xs text-slate-400 mt-1">Sık kullanılan yönetim paneli fonksiyonları</p>
          </div>
          <div className="space-y-2.5 mt-4">
            <button onClick={() => setView('admin_reports')} className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all text-left">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600"><FileText size={18} /></div>
                <div>
                  <p className="text-xs font-bold text-slate-850">Resmi Raporlama</p>
                  <p className="text-[10px] text-slate-400">PDF Çıktısı, İmza Blokları & Excel Verisi</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button onClick={() => setView('admin_trainers')} className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-all text-left">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><Users size={18} /></div>
                <div>
                  <p className="text-xs font-bold text-slate-850">Eğitmen Onay & Takip</p>
                  <p className="text-[10px] text-slate-400">Yeni üye yetkilendirmesi yapın</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-150 text-[11px] text-slate-500 mt-4 leading-normal flex items-start space-x-2">
            <Info className="text-slate-400 flex-shrink-0 mt-0.5" size={14} />
            <span>Sarıçam bölgesindeki okullardan gelen eğitim taleplerine göre eğitmenlerinizi koordine edebilir ve faaliyetleri buradan onaylayabilirsiniz.</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-3">
          <h3 className="text-base font-bold text-slate-850 flex items-center">
            <Bell className="mr-2 h-4 w-4 text-blue-500 animate-bounce" /> Son Eklenen Faaliyet Bildirimleri
          </h3>
          <span className="text-xs font-bold text-blue-600 hover:underline cursor-pointer" onClick={() => setView('admin_trainings')}>Tümünü Gör</span>
        </div>
        <div className="space-y-3.5">
          {trainings.slice(0, 4).map(t => (
            <div key={t.id} className="flex items-start justify-between p-3.5 hover:bg-slate-50/50 rounded-xl border border-transparent hover:border-slate-100 transition-all">
              <div className="flex items-start space-x-3">
                <div className="bg-gradient-to-tr from-blue-500 to-indigo-600 text-white p-2.5 rounded-xl shadow-sm"><BookOpen size={16} /></div>
                <div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    <span className="font-bold text-slate-900">{t.egitmen_ad}</span>, <span className="font-bold text-slate-900">{t.okul_adi}</span> okulunda <span className="text-indigo-600 font-bold">{t.ogrenci_sayisi} öğrenciye</span> ulaştı.
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-[10px] text-slate-400 font-medium">{t.konu}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] text-slate-400 font-medium">{t.il}/{t.ilce}</span>
                  </div>
                </div>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-md font-bold whitespace-nowrap">{formatDate(t.tarih)}</span>
            </div>
          ))}
          {trainings.length === 0 && (
            <div className="text-center py-6">
              <BookOpen className="mx-auto h-8 w-8 text-slate-300 mb-2" />
              <p className="text-xs text-slate-400">Henüz girilmiş bir eğitim faaliyeti kaydı bulunamadı.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Eğitmen Detay Kartı / Modalı (Admin İçin Eğitmen Kartı İncelemesi)
function TrainerDetailModal({ trainer, trainings, photos, onClose, toggleStatus, deleteUser }) {
  const trainerTrainings = trainings.filter(t => t.egitmen_id === trainer.uid);
  const totalStudents = trainerTrainings.reduce((sum, t) => sum + Number(t.ogrenci_sayisi || 0), 0);
  const totalHours = trainerTrainings.reduce((sum, t) => sum + Number(t.sure || 0), 0);
  const wpLink = cleanPhoneForWhatsApp(trainer.telefon);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh]">
        
        {/* Üst Tema Başlığı */}
        <div className={`h-24 ${trainer.profil_renk || 'bg-blue-600'} relative p-5 flex items-end justify-between`}>
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-black/10"></div>
          <div className="relative z-10 flex items-center space-x-3 text-white">
            <span className="bg-white/20 backdrop-blur-sm text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full">
              Eğitmen Detay Kartı
            </span>
          </div>
          <button onClick={onClose} className="relative z-10 p-1.5 bg-black/20 hover:bg-black/30 text-white rounded-full transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Profil Bilgileri */}
        <div className="p-6 pb-2 relative border-b border-slate-100">
          <div className="absolute -top-10 left-6">
            {trainer.profil_foto ? (
              <img src={trainer.profil_foto} className="w-16 h-16 rounded-2xl object-cover border-4 border-white shadow-md" alt={trainer.ad_soyad} />
            ) : (
              <div className={`w-16 h-16 ${trainer.profil_renk || 'bg-blue-600'} rounded-2xl border-4 border-white flex items-center justify-center text-white text-2xl font-black shadow-md`}>
                {trainer.ad_soyad.charAt(0)}
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h4 className="text-lg font-bold text-slate-900">{trainer.ad_soyad}</h4>
              <p className="text-xs text-slate-500 font-medium">{trainer.uzmanlik || 'Genel Gönüllü Eğitmen'}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{trainer.email}</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${trainer.aktif ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                {trainer.aktif ? 'Sistem Yetkilisi' : 'Askıya Alınmış'}
              </span>
            </div>
          </div>

          {trainer.telefon && (
            <div className="mt-4 flex flex-wrap gap-2">
              <a 
                href={`tel:${trainer.telefon}`} 
                className="flex items-center space-x-1.5 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors"
              >
                <Phone size={13} />
                <span>Ara: {trainer.telefon}</span>
              </a>
              {wpLink && (
                <a 
                  href={`https://wa.me/${wpLink}`} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors"
                >
                  <MessageSquare size={13} />
                  <span>WhatsApp Sohbet</span>
                </a>
              )}
            </div>
          )}
        </div>

        {/* İstatistikler */}
        <div className="grid grid-cols-3 bg-slate-50 border-b border-slate-100 p-4 text-center divide-x divide-slate-200">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Faaliyet</p>
            <p className="text-lg font-black text-slate-800">{trainerTrainings.length}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Toplam Öğrenci</p>
            <p className="text-lg font-black text-slate-800">{totalStudents}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Toplam Süre</p>
            <p className="text-lg font-black text-slate-800">{totalHours} Saat</p>
          </div>
        </div>

        {/* Biyografi ve Son Faaliyetler */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {trainer.biyografi && (
            <div>
              <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Eğitmen Hakkında</h5>
              <p className="text-xs text-slate-650 bg-slate-50 p-3 rounded-xl italic border border-slate-150 leading-relaxed">
                "{trainer.biyografi}"
              </p>
            </div>
          )}

          <div>
            <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Eğitmenin Son Faaliyetleri</h5>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {trainerTrainings.map(t => (
                <div key={t.id} className="p-2.5 bg-white border border-slate-100 hover:border-slate-200 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-slate-850">{t.okul_adi}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{t.konu} • {t.ogrenci_sayisi} Öğrenci</p>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-md">
                    {formatDate(t.tarih)}
                  </span>
                </div>
              ))}
              {trainerTrainings.length === 0 && (
                <p className="text-xs text-slate-400 py-2 text-center italic">Henüz kaydedilmiş eğitim bulunmuyor.</p>
              )}
            </div>
          </div>
        </div>

        {/* Alt Butonlar */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between space-x-2">
          <button 
            type="button" 
            onClick={() => { toggleStatus(trainer); onClose(); }} 
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
              trainer.aktif 
                ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-100' 
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100'
            }`}
          >
            {trainer.aktif ? 'Erişimi Askıya Al' : 'Erişim Yetkisi Ver'}
          </button>
          <button 
            type="button" 
            onClick={() => { deleteUser(trainer.id, trainer.ad_soyad); onClose(); }} 
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors"
          >
            Sistemden Sil
          </button>
        </div>

      </div>
    </div>
  );
}

// Gönüllü Eğitmen Yönetim Paneli Bileşeni
function AdminTrainers({ users, trainings, showToast, triggerConfirm }) {
  const trainers = users.filter(u => u.rol === 'egitmen');
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedTrainerDetails, setSelectedTrainerDetails] = useState(null);

  const filteredTrainers = trainers.filter(t => {
    const s = filterQuery.toLowerCase();
    return (
      (t.ad_soyad?.toLowerCase().includes(s) || '') ||
      (t.uzmanlik?.toLowerCase().includes(s) || '') ||
      (t.genclik_merkezi?.toLowerCase().includes(s) || '')
    );
  });

  const toggleStatus = async (user) => {
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', user.id), { aktif: !user.aktif });
    showToast(`${user.ad_soyad} durum bilgisi başarıyla güncellendi.`);
  };

  const deleteUser = (id, name) => {
    triggerConfirm(
      "Eğitmeni Sil", 
      `"${name}" isimli gönüllü eğitmeni sistemden silmek istediğinize emin misiniz? Bu işlem geri alınamaz ve tüm faaliyet ilişkilendirmeleri kaybolabilir.`,
      async () => {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', id));
        showToast("Eğitmen başarıyla silindi.", "error");
      }
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fade-in">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
        <div>
          <h3 className="text-base font-bold text-slate-850">Gönüllü Eğitmen Yetkilendirme ve Yönetim</h3>
          <p className="text-xs text-slate-400 mt-1">Eğitmen bilgilerini incelemek, arama ve WhatsApp sohbeti başlatmak için isimlerine tıklayın.</p>
        </div>
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <input 
            type="text" 
            placeholder="İsim, Uzmanlık, Merkez ara..." 
            className="border border-slate-200 rounded-xl px-4 py-2 text-xs focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64 bg-white text-slate-800"
            value={filterQuery} 
            onChange={e => setFilterQuery(e.target.value)}
          />
          <span className="bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap">{filteredTrainers.length} Eğitmen</span>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-xs font-bold uppercase tracking-wider border-b border-slate-100">
              <th className="p-4 pl-6">Ad Soyad / Uzmanlık</th>
              <th className="p-4">Gençlik Merkezi / İletişim</th>
              <th className="p-4">Kayıt Tarihi</th>
              <th className="p-4">Hesap Durumu</th>
              <th className="p-4 text-right pr-6">İşlemler</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-slate-100">
            {filteredTrainers.map(u => (
              <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="p-4 pl-6 cursor-pointer" onClick={() => setSelectedTrainerDetails(u)}>
                  <div className="flex items-center space-x-3">
                    {u.profil_foto ? (
                      <img src={u.profil_foto} className="h-9 w-9 rounded-xl object-cover shadow-sm border border-slate-200" alt="Profil" />
                    ) : (
                      <div className={`h-9 w-9 rounded-xl ${u.profil_renk || 'bg-slate-700'} flex items-center justify-center text-white font-extrabold shadow-sm`}>
                        {u.ad_soyad.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">{u.ad_soyad}</p>
                      <p className="text-[10px] text-slate-400">{u.uzmanlik || 'Belirtilmemiş'}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4 cursor-pointer" onClick={() => setSelectedTrainerDetails(u)}>
                  <p className="text-xs text-slate-800 font-bold">{u.genclik_merkezi || 'Sarıçam Gençlik Merkezi'}</p>
                  <p className="text-[10px] text-slate-400">{u.email}</p>
                </td>
                <td className="p-4 text-xs text-slate-500 font-medium">{formatDate(u.kayit_tarihi)}</td>
                <td className="p-4">
                  <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${u.aktif ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${u.aktif ? 'bg-emerald-500' : 'bg-red-500'}`} />
                    <span>{u.aktif ? 'YETKİLİ' : 'YETKİSİZ'}</span>
                  </span>
                </td>
                <td className="p-4 text-right pr-6">
                  <div className="flex items-center justify-end space-x-1.5">
                    <button 
                      onClick={() => setSelectedTrainerDetails(u)} 
                      className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-all"
                      title="Kartı Detaylı İncele"
                    >
                      <Eye size={16} />
                    </button>
                    <button 
                      onClick={() => toggleStatus(u)} 
                      className={`p-2 rounded-xl transition-all ${u.aktif ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'}`} 
                      title={u.aktif ? "Yetkiyi Askıya Al" : "Yetki Ver"}
                    >
                      {u.aktif ? <XCircle size={16} /> : <CheckCircle size={16} />}
                    </button>
                    <button 
                      onClick={() => deleteUser(u.id, u.ad_soyad)} 
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all" 
                      title="Sistemden Sil"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredTrainers.length === 0 && (
              <tr>
                <td colSpan="5" className="p-8 text-center text-slate-400 font-medium">
                  Aranan kriterlere uygun veya atanmış bir gönüllü eğitmen bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selectedTrainerDetails && (
        <TrainerDetailModal 
          trainer={selectedTrainerDetails} 
          trainings={trainings} 
          onClose={() => setSelectedTrainerDetails(null)} 
          toggleStatus={toggleStatus} 
          deleteUser={deleteUser} 
        />
      )}
    </div>
  );
}

// Resmi Raporlama Sistemi ve Çıktı Bileşeni
function AdminReports({ trainings, users, isPrinting, setIsPrinting }) {
  const exportCSV = () => {
    const headers = ['Tarih', 'Egitmen', 'Okul', 'Il', 'Ilce', 'Konu', 'Sure(Saat)', 'Ogrenci Sayisi', 'Aciklama'];
    const rows = trainings.map(t => [
      formatDate(t.tarih),
      `"${t.egitmen_ad}"`,
      `"${t.okul_adi}"`,
      `"${t.il}"`,
      `"${t.ilce}"`,
      `"${t.konu}"`,
      t.sure,
      t.ogrenci_sayisi,
      `"${(t.aciklama || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Saricam_Genclik_Merkezi_Resmi_Egitim_Raporu_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // PDF yazdırma mekanizması - isPrinting tetiklendiğinde DOM saf rapora döner
  const handlePrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
    }, 500); // DOM'un PDF şablonunu kusursuz çizmesi için yarım saniye bekletiyoruz
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-850">Resmi Raporlama ve Çıktı Yönetimi</h2>
          <p className="text-xs text-slate-400 mt-1">Gönüllü faaliyetlerini tek tıkla imzalanabilir resmi PDF formatına veya dijital Excel (CSV) tablosuna aktarın.</p>
        </div>
        <div className="flex space-x-3 w-full md:w-auto">
          <button onClick={exportCSV} className="flex-1 md:flex-initial flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-xl transition-all shadow-md shadow-emerald-100 text-sm font-semibold">
            <Download size={18} /><span>Excel (CSV) İndir</span>
          </button>
          <button onClick={handlePrint} className="flex-1 md:flex-initial flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-xl transition-all shadow-md text-sm font-semibold">
            <Printer size={18} /><span>Resmi PDF Al / Yazdır</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// Resmi PDF Yazdırma Görünümü (Yalnızca Print edildiğinde gösterilir)
function PrintReportView({ trainings }) {
  return (
    <div className="p-8 bg-white min-h-screen text-black font-sans leading-relaxed">
      
      {/* Resmi T.C. Gençlik ve Spor Bakanlığı Header Tasarımı */}
      <div className="flex flex-col items-center text-center border-b-2 border-slate-900 pb-5 mb-8 relative">
        <div className="flex justify-between items-center w-full mb-4">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center border border-slate-300 font-black text-xs text-slate-850">
            T.C. GSB
          </div>
          {/* Genç 2030 Logosunun Resmi Rapora Entegre Edilmesi */}
          <img 
            src="Adsız tasarım.png" 
            className="h-16 object-contain" 
            alt="Genç 2030 Logo" 
            onError={(e) => { e.target.style.display = 'none'; }} 
          />
        </div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">T.C. GENÇLİK VE SPOR BAKANLIĞI</h1>
        <h2 className="text-lg font-bold text-slate-700">SARIÇAM GENÇLİK MERKEZİ MÜDÜRLÜĞÜ</h2>
        <h3 className="text-sm font-semibold text-slate-500 mt-1 uppercase tracking-widest">GÖNÜLLÜ FAALİYETLERİ VE EĞİTİM RAPORU</h3>
      </div>

      <div className="flex justify-between items-center mb-6">
        <p className="text-xs font-bold text-slate-500">RAPOR NO: {Math.floor(Math.random() * 90000) + 10000}</p>
        <div className="text-right text-xs">
          <p className="font-bold text-slate-500">RAPOR OLUŞTURMA TARİHİ</p>
          <p className="font-black text-slate-900 mt-0.5">{new Date().toLocaleDateString('tr-TR')}</p>
        </div>
      </div>
      
      {/* İstatistik Göstergeleri */}
      <div className="grid grid-cols-3 gap-4 mb-8 bg-slate-50 p-5 rounded-2xl border border-slate-200">
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase">Toplam Ziyaret & Eğitim</p>
          <p className="text-2xl font-black text-slate-950 mt-1">{trainings.length} Adet</p>
        </div>
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase">Toplam Ulaşılan Öğrenci</p>
          <p className="text-2xl font-black text-slate-950 mt-1">{trainings.reduce((sum, t) => sum + Number(t.ogrenci_sayisi || 0), 0)} Genç</p>
        </div>
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase">Toplam Eğitim Suresi</p>
          <p className="text-2xl font-black text-slate-950 mt-1">{trainings.reduce((sum, t) => sum + Number(t.sure || 0), 0)} Saat</p>
        </div>
      </div>

      {/* Tablo */}
      <table className="w-full text-left border-collapse border border-slate-300 text-xs">
        <thead>
          <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-400">
            <th className="border border-slate-300 p-3">Tarih</th>
            <th className="border border-slate-300 p-3">Gönüllü Eğitmen</th>
            <th className="border border-slate-300 p-3">Ziyaret Edilen Okul / Kurum</th>
            <th className="border border-slate-300 p-3">Uygulanan Eğitim Konusu</th>
            <th className="border border-slate-300 p-3 text-center">Süre</th>
            <th className="border border-slate-300 p-3 text-center">Öğrenci Sayısı</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-300">
          {trainings.map(t => (
            <tr key={t.id} className="text-slate-850">
              <td className="border border-slate-300 p-3 whitespace-nowrap">{formatDate(t.tarih)}</td>
              <td className="border border-slate-300 p-3 font-bold">{t.egitmen_ad}</td>
              <td className="border border-slate-300 p-3">{t.okul_adi} ({t.ilce})</td>
              <td className="border border-slate-300 p-3">{t.konu}</td>
              <td className="border border-slate-300 p-3 text-center font-bold">{t.sure} Saat</td>
              <td className="border border-slate-300 p-3 text-center font-bold text-indigo-700">{t.ogrenci_sayisi}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Resmi İmza Blokları */}
      <div className="mt-16 grid grid-cols-2 gap-12 text-center text-xs">
        <div>
          <p className="font-bold uppercase tracking-wider text-slate-500">Raporu Düzenleyen</p>
          <p className="mt-1 font-bold text-slate-800">Koordinatör Yönetici (Hoca)</p>
          <div className="mt-12 border-t border-dashed border-slate-400 w-48 mx-auto pt-2">İmza</div>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-slate-500">Onaylayan Makam</p>
          <p className="mt-1 font-bold text-slate-800">Sarıçam Gençlik Merkezi Müdürü</p>
          <div className="mt-12 border-t border-dashed border-slate-400 w-48 mx-auto pt-2">İmza / Mühür</div>
        </div>
      </div>

      <div className="mt-16 text-[10px] text-center text-slate-400">
        Bu belge Sarıçam Gençlik Merkezi Gönüllü Eğitim Portalı sisteminden resmi imza amaçlı dijital ortamda üretilmiştir.
      </div>
    </div>
  );
}

// Görsel Işık Kutusu (Lightbox Modal) - Fotoğrafları Tam Ekran İncelemek İçin
function LightboxModal({ photos, currentIndex, title, onClose, onPrev, onNext, downloadImage }) {
  const currentPhoto = photos[currentIndex];
  if (!currentPhoto) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 animate-fade-in text-white">
      
      {/* Üst Kısım */}
      <div className="flex justify-between items-center p-2 border-b border-white/10">
        <div>
          <h4 className="font-bold text-sm truncate max-w-[250px] sm:max-w-md">{title || 'Eğitim Faaliyeti Görseli'}</h4>
          <p className="text-[10px] text-white/60">Görsel {currentIndex + 1} / {photos.length}</p>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => downloadImage(currentPhoto.data, `egitim_gorseli_${currentPhoto.id}.jpg`)}
            className="p-2 hover:bg-white/10 rounded-xl transition-colors flex items-center space-x-1 text-xs font-bold"
            title="Görseli İndir"
          >
            <Download size={16} /> <span className="hidden sm:inline">İndir</span>
          </button>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Orta Görsel ve Gezinme Okları */}
      <div className="flex-1 flex items-center justify-between relative max-w-5xl mx-auto w-full">
        {photos.length > 1 && (
          <button 
            onClick={onPrev} 
            className="absolute left-2 z-10 p-3 bg-white/5 hover:bg-white/15 active:scale-95 rounded-2xl transition-all text-white border border-white/10"
          >
            <ChevronRight className="rotate-180" size={24} />
          </button>
        )}

        <div className="w-full h-full flex items-center justify-center p-4">
          <img 
            src={currentPhoto.data} 
            alt="Eğitim Görseli" 
            className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl border border-white/10 transition-transform"
          />
        </div>

        {photos.length > 1 && (
          <button 
            onClick={onNext} 
            className="absolute right-2 z-10 p-3 bg-white/5 hover:bg-white/15 active:scale-95 rounded-2xl transition-all text-white border border-white/10"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      {/* Alt Bilgi */}
      <div className="text-center p-4 text-xs text-white/70 border-t border-white/10">
        Resimlerin üzerine dokunarak büyütebilir, bilgisayarınıza indirebilirsiniz. Gönüllü Eğitmen Portal Galeri Modülü.
      </div>
    </div>
  );
}

// Fotoğraf Galerisi Bileşeni
function PhotoGallery({ photos, trainings, onOpenLightbox }) {
  const [filter, setFilter] = useState('');
  
  const galleryItems = photos.map(p => {
    const t = trainings.find(tr => tr.id === p.egitim_id) || {};
    return { ...p, okul: t.okul_adi || 'Bilinmeyen Okul', egitmen: t.egitmen_ad || 'Bilinmeyen Eğitmen', tarih: t.tarih };
  }).filter(item => {
    if (!filter) return true;
    const s = filter.toLowerCase();
    return item.okul?.toLowerCase().includes(s) || item.egitmen?.toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-850">Eğitim Fotoğraf Galerisi</h3>
          <p className="text-xs text-slate-400 mt-1">Okul ziyaretlerinden ve faaliyetlerden anlık görseller</p>
        </div>
        <div className="w-full sm:w-auto relative flex items-center">
          <Search size={14} className="absolute left-3 text-slate-400" />
          <input 
            type="text" 
            placeholder="Okul veya Eğitmen ara..." 
            className="border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none w-full sm:w-64 bg-slate-50 text-slate-800"
            value={filter} 
            onChange={e => setFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
        {galleryItems.map((item, index) => (
          <div 
            key={item.id} 
            onClick={() => onOpenLightbox(galleryItems, index, item.okul)}
            className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden group hover:shadow-md hover:scale-[1.01] transition-all cursor-pointer"
          >
            <div className="h-44 overflow-hidden bg-slate-100 relative">
              <img 
                src={item.data} 
                alt="Eğitim Görseli" 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
              />
              <div className="absolute top-3 left-3 bg-slate-900/60 backdrop-blur-md text-[10px] text-white px-2.5 py-1 rounded-lg font-bold uppercase">
                {item.tarih ? formatDate(item.tarih) : 'Tarihsiz'}
              </div>
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="bg-white/90 text-slate-900 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1 shadow-md">
                  <ZoomIn size={12} /> <span>Görüntüle</span>
                </span>
              </div>
            </div>
            <div className="p-4">
              <p className="font-bold text-slate-850 text-xs truncate" title={item.okul}>{item.okul}</p>
              <div className="flex items-center space-x-2 mt-2 pt-2 border-t border-slate-50">
                <div className="h-5 w-5 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-[9px]">
                  {item.egitmen.charAt(0)}
                </div>
                <p className="text-[10px] text-slate-500 font-semibold">{item.egitmen}</p>
              </div>
            </div>
          </div>
        ))}
        {galleryItems.length === 0 && (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-dashed border-slate-200">
            <ImageIcon className="mx-auto text-slate-300 mb-2" size={32} />
            <p className="text-xs text-slate-400 font-medium">Herhangi bir eğitim fotoğrafı bulunamadı.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Profil Düzenleme Bileşeni (Hem Gönüllü Hem de Yönetici İçin Ortaklaştırılmış)
function UserProfile({ user, onUpdateProfile, allUsers, isAdmin }) {
  const [profilRenk, setProfilRenk] = useState(user.profil_renk || 'bg-blue-600');
  const [genclikMerkezi, setGenclikMerkezi] = useState(user.genclik_merkezi || 'Sarıçam Gençlik Merkezi');
  const [profilFoto, setProfilFoto] = useState(user.profil_foto || '');

  const supervisor = !isAdmin ? allUsers.find(u => u.uid === user.bagli_hoca_id) : null;

  const colors = [
    { class: 'bg-blue-600', name: 'Mavi' },
    { class: 'bg-indigo-600', name: 'Lacivert' },
    { class: 'bg-emerald-600', name: 'Yeşil' },
    { class: 'bg-rose-600', name: 'Gül' },
    { class: 'bg-amber-600', name: 'Kehribar' },
    { class: 'bg-purple-600', name: 'Mor' }
  ];

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const resized = await resizeImage(file, 200);
      setProfilFoto(resized);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name');
    const telefon = formData.get('telefon');
    const uzmanlik = formData.get('uzmanlik') || '';
    const customMerkez = formData.get('customMerkez') || '';
    const biyografi = formData.get('biyografi');

    const finalMerkez = genclikMerkezi === 'Diğer' ? customMerkez : genclikMerkezi;

    onUpdateProfile({
      ad_soyad: name,
      biyografi,
      uzmanlik: isAdmin ? 'Yönetici' : uzmanlik,
      telefon,
      profil_renk: profilRenk,
      genclik_merkezi: finalMerkez,
      profil_foto: profilFoto
    });
  };

  const isCustomMerkezActive = !['Sarıçam Gençlik Merkezi', 'Adana Gençlik Merkezi', 'Yüreğir Gençlik Merkezi', 'Çukurova Gençlik Merkezi', 'Seyhan Gençlik Merkezi'].includes(genclikMerkezi) && genclikMerkezi !== 'Diğer';

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fade-in">
      <div className={`h-28 ${profilRenk} transition-all duration-300 relative`}>
        <div className="absolute inset-0 bg-black/15"></div>
      </div>
      <div className="px-6 pb-6 relative">
        <div className="absolute -top-12 left-6">
          <div className="relative group">
            {profilFoto ? (
              <img src={profilFoto} className="w-24 h-24 rounded-3xl border-4 border-white object-cover shadow-lg" alt="Profil" />
            ) : (
              <div className={`w-24 h-24 ${profilRenk} rounded-3xl border-4 border-white flex items-center justify-center text-white text-4xl font-black shadow-lg`}>
                {(user.ad_soyad || "").charAt(0)}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 bg-slate-900 hover:bg-slate-800 text-white p-2 rounded-xl cursor-pointer shadow-md transition-colors border border-slate-700">
              <Camera size={14} />
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>
          </div>
        </div>
        
        <div className="mt-16 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-850">{user.ad_soyad}</h2>
            <div className="flex flex-wrap gap-2 mt-1.5">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isAdmin ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' : 'bg-blue-50 text-blue-700 border border-blue-100'}`}>
                {isAdmin ? 'Yönetici (Hoca)' : 'Gönüllü Eğitmen'}
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                {user.genclik_merkezi || 'Sarıçam Gençlik Merkezi'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-2">{user.email}</p>
          </div>
          {!isAdmin && (
            <div className="flex flex-col space-y-1 bg-slate-50 p-4 rounded-2xl border border-slate-150 shadow-sm min-w-[220px]">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Sorumlu Öğretmen (Hoca)</span>
              <span className="text-xs font-bold text-slate-880 flex items-center gap-2 mt-1">
                <span className="h-2 w-2 rounded-full bg-indigo-500 inline-block animate-pulse"></span>
                {supervisor ? supervisor.ad_soyad : 'Atanmamış'}
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-8 pt-6 border-t border-slate-100 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Ad Soyad</label>
              <input type="text" name="name" className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-800" defaultValue={user.ad_soyad} required />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Telefon Numarası</label>
              <input type="tel" name="telefon" placeholder="Örn: 0555 123 4567" className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800" defaultValue={user.telefon} />
            </div>
            {!isAdmin && (
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Uzmanlık Alanı / Branş</label>
                <input type="text" name="uzmanlik" placeholder="Örn: Kodlama Eğitmeni, Satranç" className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-800" defaultValue={user.uzmanlik} />
              </div>
            )}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Profil Tema Rengi</label>
              <div className="flex items-center space-x-2 mt-1">
                {colors.map(col => (
                  <button 
                    key={col.name}
                    type="button" 
                    onClick={() => setProfilRenk(col.class)}
                    className={`h-7 w-7 rounded-lg ${col.class} border-2 ${profilRenk === col.class ? 'border-slate-850 scale-110 shadow-md' : 'border-transparent hover:scale-105'} transition-all`}
                    title={col.name}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Gençlik Merkezi</label>
              <select 
                className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-800"
                value={isCustomMerkezActive ? 'Diğer' : genclikMerkezi}
                onChange={e => {
                  setGenclikMerkezi(e.target.value);
                }}
              >
                <option value="Sarıçam Gençlik Merkezi">Sarıçam Gençlik Merkezi</option>
                <option value="Adana Gençlik Merkezi">Adana Gençlik Merkezi</option>
                <option value="Yüreğir Gençlik Merkezi">Yüreğir Gençlik Merkezi</option>
                <option value="Çukurova Gençlik Merkezi">Çukurova Gençlik Merkezi</option>
                <option value="Seyhan Gençlik Merkezi">Seyhan Gençlik Merkezi</option>
                <option value="Diğer">Diğer (Belirtiniz)</option>
              </select>
            </div>

            {(genclikMerkezi === 'Diğer' || isCustomMerkezActive) && (
              <div className="animate-fade-in">
                <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Gençlik Merkezi Adı</label>
                <input 
                  type="text" 
                  name="customMerkez"
                  required 
                  className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800" 
                  placeholder="Gençlik Merkezi adını giriniz"
                  defaultValue={isCustomMerkezActive ? genclikMerkezi : ''} 
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Kısa Biyografi (Hakkımda)</label>
            <textarea name="biyografi" rows="3" placeholder="Kendinizden ve çalışma tarzınızdan kısaca bahsedin..." className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none leading-relaxed text-slate-800" defaultValue={user.biyografi}></textarea>
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button type="submit" className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-xl font-bold transition-all text-xs shadow-md">
              <Save size={14} /><span>Değişiklikleri Kaydet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Faaliyet İnceleme Yan Çekmecesi (Detail Drawer)
function DetailDrawer({ training, photos, onClose, onOpenLightbox }) {
  return (
    <div className="fixed inset-0 z-40 overflow-hidden animate-fade-in">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs transition-opacity" onClick={onClose} />
      
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between transform transition-all duration-300">
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">FAALİYET DETAYI</span>
                <h3 className="text-base font-bold text-slate-900 mt-2">{training.okul_adi}</h3>
              </div>
              <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-700 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-start space-x-3.5">
                <Calendar className="text-slate-400 mt-0.5" size={16} />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Uygulama Tarihi</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{formatDate(training.tarih)}</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3.5">
                <User className="text-slate-400 mt-0.5" size={16} />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Gönüllü Eğitmen</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{training.egitmen_ad}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3.5">
                <MapPin className="text-slate-400 mt-0.5" size={16} />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Lokasyon</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{training.il} / {training.ilce}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3.5">
                <Award className="text-slate-400 mt-0.5" size={16} />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Uygulanan Konu</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{training.konu}</p>
                </div>
              </div>

              <div className="flex items-start space-x-3.5">
                <Clock className="text-slate-400 mt-0.5" size={16} />
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Süre ve Ulaşılan Öğrenci</p>
                  <p className="text-xs font-semibold text-slate-700 mt-0.5">{training.sure} Saat Faaliyet • {training.ogrenci_sayisi} Öğrenci</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Rapor Açıklaması</p>
                <p className="text-xs text-slate-650 mt-1 leading-relaxed whitespace-pre-line">{training.aciklama || 'Açıklama girilmemiş.'}</p>
              </div>
            </div>

            {photos.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center">
                  <ImageIcon size={14} className="mr-1.5" /> Faaliyet Fotoğrafları ({photos.length})
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {photos.map((p, idx) => (
                    <div 
                      key={p.id} 
                      onClick={() => onOpenLightbox(photos, idx, training.okul_adi)}
                      className="h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 cursor-pointer relative group"
                    >
                      <img src={p.data} alt="Eğitim Görseli" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <ZoomIn size={16} className="text-white" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-100">
            <button onClick={onClose} className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-all">
              Kapat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Eğitim Kaydı Düzenleme Modalı
function EditTrainingModal({ training, onClose, showToast }) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const updateData = {
      tarih: formData.get('tarih'),
      okul_adi: formData.get('okul_adi'),
      konu: formData.get('konu'),
      sure: formData.get('sure'),
      ogrenci_sayisi: formData.get('ogrenci_sayisi'),
      aciklama: formData.get('aciklama')
    };

    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trainings', training.id), updateData);
      showToast("Eğitim faaliyeti başarıyla güncellendi.");
      onClose();
    } catch (err) {
      console.error(err);
      showToast("Güncelleme başarısız.", "error");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="text-sm font-bold text-slate-850 flex items-center">
            <Edit className="mr-2 text-blue-600" size={16} /> Kaydı Düzenle: {training.okul_adi}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-650 p-1 rounded-lg hover:bg-slate-100">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Tarih</label>
              <input type="date" name="tarih" className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-850 focus:ring-2 focus:ring-blue-500 outline-none" defaultValue={training.tarih} required />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Okul Adı</label>
              <input type="text" name="okul_adi" className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-850 focus:ring-2 focus:ring-blue-500 outline-none" defaultValue={training.okul_adi} required />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Ders Konusu</label>
              <input type="text" name="konu" className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-850 focus:ring-2 focus:ring-blue-500 outline-none" defaultValue={training.konu} required />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Süre (Saat)</label>
                <input type="number" name="sure" className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-850 focus:ring-2 focus:ring-blue-500 outline-none" defaultValue={training.sure} required />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Öğrenci</label>
                <input type="number" name="ogrenci_sayisi" className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs text-slate-850 focus:ring-2 focus:ring-blue-500 outline-none" defaultValue={training.ogrenci_sayisi} required />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Raporlama Açıklaması</label>
            <textarea name="aciklama" rows="3" className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs resize-none leading-relaxed text-slate-850 focus:ring-2 focus:ring-blue-500 outline-none" defaultValue={training.aciklama} />
          </div>

          <div className="flex justify-end space-x-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-200">İptal</button>
            <button type="submit" disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all">
              {loading ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Eğitim Listeleme Bileşeni (Detaylı Arama, Akıllı Filtreleme & Eğitmenler Arası Paylaşım Havuzu)
function TrainingsList({ trainings, currentUserId, users, isAdmin, showToast, triggerConfirm, onSelectTraining, onEditTraining }) {
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [trainerFilter, setTrainerFilter] = useState('mine'); // 'mine' (Sadece benimkiler) veya 'all' (Gözlem havuzu)

  // Okulları, ayları ve eğitmen havuzunu filtreleme için ayrıştır
  const filtered = trainings.filter(t => {
    // Eğer eğitmen panelindeyse ve 'mine' sekmesi seçiliyse sadece kendisine ait eğitimleri filtrele
    if (!isAdmin && trainerFilter === 'mine' && t.egitmen_id !== currentUserId) {
      return false;
    }

    const s = filterQuery.toLowerCase();
    const matchesSearch = (
      (t.okul_adi?.toLowerCase().includes(s) || '') || 
      (t.il?.toLowerCase().includes(s) || '') || 
      (t.ilce?.toLowerCase().includes(s) || '') || 
      (t.egitmen_ad?.toLowerCase().includes(s) || '') ||
      (t.konu?.toLowerCase().includes(s) || '')
    );

    if (!selectedMonth) return matchesSearch;
    
    // Tarih filtrelemesi
    const trainingMonth = new Date(t.tarih).getMonth().toString(); // 0-11
    return matchesSearch && trainingMonth === selectedMonth;
  });

  const handleDelete = (id, okul) => {
    triggerConfirm(
      "Eğitimi Sil", 
      `"${okul}" eğitim faaliyeti kaydını sistemden silmek istediğinize emin misiniz? Bu işlem geri döndürülemez.`,
      async () => {
        await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trainings', id));
        showToast("Eğitim kaydı başarıyla silindi.", "error");
      }
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fade-in">
      
      {/* Eğitmenler Arası Paylaşım Havuzu Tabları */}
      {!isAdmin && (
        <div className="flex border-b border-slate-200 px-5 bg-slate-50/50">
          <button 
            type="button"
            onClick={() => setTrainerFilter('mine')}
            className={`py-3.5 px-5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 ${
              trainerFilter === 'mine' 
                ? 'border-blue-600 text-blue-600' 
                : 'border-transparent text-slate-400 hover:text-slate-650'
            }`}
          >
            <User size={14} />
            <span>Benim Eğitim Faaliyetlerim</span>
          </button>
          <button 
            type="button"
            onClick={() => setTrainerFilter('all')}
            className={`py-3.5 px-5 text-xs font-bold border-b-2 transition-all flex items-center space-x-2 ${
              trainerFilter === 'all' 
                ? 'border-blue-600 text-blue-600 shadow-sm' 
                : 'border-transparent text-slate-400 hover:text-slate-650'
            }`}
          >
            <Users size={14} />
            <span>Eğitmen Paylaşım Havuzu (Tüm Eğitimler)</span>
          </button>
        </div>
      )}

      <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-slate-50">
        <div>
          <h3 className="text-base font-bold text-slate-850">
            {isAdmin ? 'Genel Eğitim Faaliyet Arşivi' : (trainerFilter === 'mine' ? 'Kişisel Eğitim Kayıtlarım' : 'Genel Eğitmen Paylaşım Havuzu')}
          </h3>
          <p className="text-xs text-slate-400 mt-1">Görsel detay ve açıklamaları incelemek için satırlara tıklayabilirsiniz</p>
        </div>
        <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
          <select 
            className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-700"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
          >
            <option value="">Tüm Aylar</option>
            <option value="0">Ocak</option>
            <option value="1">Şubat</option>
            <option value="2">Mart</option>
            <option value="3">Nisan</option>
            <option value="4">Mayıs</option>
            <option value="5">Haziran</option>
            <option value="6">Temmuz</option>
            <option value="7">Ağustos</option>
            <option value="8">Eylül</option>
            <option value="9">Ekim</option>
            <option value="10">Kasım</option>
            <option value="11">Aralık</option>
          </select>
          <div className="relative flex-1 sm:w-80">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder="Okul, Konu, Şehir veya Eğitmen ara..." 
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800"
              value={filterQuery} 
              onChange={e => setFilterQuery(e.target.value)}
            />
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white text-slate-500 text-[10px] font-bold uppercase tracking-wider border-b border-slate-100">
              <th className="p-4 pl-6">Faaliyet Tarihi</th>
              {(isAdmin || trainerFilter === 'all') && <th className="p-4">Gönüllü Eğitmen</th>}
              <th className="p-4">Okul Bilgisi / Lokasyon</th>
              <th className="p-4">Uygulanan Konu</th>
              <th className="p-4">Süre & Erişim</th>
              <th className="p-4 text-right pr-6">İşlemler</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-slate-100">
            {filtered.map(t => {
              // Kayıt sahipliği kontrolü
              const isOwnTraining = t.egitmen_id === currentUserId;

              return (
                <tr key={t.id} className="hover:bg-slate-50/70 transition-colors group">
                  <td 
                    className="p-4 pl-6 cursor-pointer font-medium text-slate-650"
                    onClick={() => onSelectTraining(t)}
                  >
                    <span className="flex items-center space-x-2">
                      <Calendar size={14} className="text-slate-400" />
                      <span className="text-xs">{formatDate(t.tarih)}</span>
                    </span>
                  </td>
                  {(isAdmin || trainerFilter === 'all') && (
                    <td 
                      className="p-4 cursor-pointer font-bold text-slate-800 group-hover:text-blue-600 transition-colors"
                      onClick={() => onSelectTraining(t)}
                    >
                      {t.egitmen_ad}
                      {isOwnTraining && <span className="ml-2 text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full font-bold uppercase">Ben</span>}
                    </td>
                  )}
                  <td 
                    className="p-4 cursor-pointer"
                    onClick={() => onSelectTraining(t)}
                  >
                    <p className="font-bold text-slate-800 text-xs">{t.okul_adi}</p>
                    <span className="text-[10px] text-slate-400 flex items-center mt-1">
                      <MapPin size={10} className="mr-1 text-slate-400" />
                      {t.il} / {t.ilce}
                    </span>
                  </td>
                  <td 
                    className="p-4 cursor-pointer text-slate-600 font-medium text-xs"
                    onClick={() => onSelectTraining(t)}
                  >
                    {t.konu}
                  </td>
                  <td 
                    className="p-4 cursor-pointer"
                    onClick={() => onSelectTraining(t)}
                  >
                    <div className="flex items-center space-x-2">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-bold">{t.sure} Saat</span>
                      <span className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded font-bold">{t.ogrenci_sayisi} Öğr</span>
                    </div>
                  </td>
                  <td className="p-4 text-right pr-6">
                    <div className="flex items-center justify-end space-x-1">
                      <button 
                        onClick={() => onSelectTraining(t)} 
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        title="Görüntüle"
                      >
                        <Eye size={15} />
                      </button>
                      
                      {/* Sadece yetkili admin veya faaliyetin sahibi olan eğitmen düzenleyebilir/silebilir */}
                      {(isAdmin || isOwnTraining) && (
                        <>
                          <button 
                            onClick={() => onEditTraining(t)} 
                            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
                            title="Düzenle"
                          >
                            <Edit size={15} />
                          </button>
                          <button 
                            onClick={() => handleDelete(t.id, t.okul_adi)} 
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            title="Sil"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={isAdmin || trainerFilter === 'all' ? 6 : 5} className="p-8 text-center text-slate-400 font-medium">
                  Seçilen kriterlere uygun herhangi bir kayıt bulunamadı.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Eğitmen Özet Ekranı Bileşeni
function TrainerDashboard({ user, trainings, setView, onSelectTraining }) {
  const studentsCount = trainings.reduce((sum, t) => sum + Number(t.ogrenci_sayisi || 0), 0);
  
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-6 md:p-8 text-white relative overflow-hidden shadow-xl shadow-blue-900/10">
        <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-blue-600/30 rounded-full blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="max-w-xl">
            <span className="bg-white/15 backdrop-blur-md text-white border border-white/10 px-3.5 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase">
              {user.genclik_merkezi || 'Sarıçam Gençlik Merkezi'}
            </span>
            <h2 className="text-2xl md:text-3xl font-black mt-4">Hoş Geldin, {user.ad_soyad}!</h2>
            <p className="text-blue-100 text-xs md:text-sm mt-1.5 leading-relaxed">
              Bugün Sarıçam bölgesindeki çocuklarımıza yeni ufuklar kazandırmak için harika bir gün. Gerçekleştirdiğin okul ziyaretlerini ve faaliyetleri hemen kaydedebilirsin.
            </p>
            <div className="mt-6 flex space-x-3">
              <button onClick={() => setView('trainer_add')} className="bg-white text-blue-700 px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-slate-100 transition-all flex items-center space-x-2 shadow-md">
                <PlusCircle size={14} /><span>Yeni Eğitim Bildir</span>
              </button>
              <button onClick={() => setView('trainer_list')} className="bg-blue-600/35 border border-white/10 hover:bg-blue-600/50 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all">
                Kayıtlarımı İncele
              </button>
            </div>
          </div>
          <div className="flex-shrink-0">
            {user.profil_foto ? (
              <img src={user.profil_foto} className="h-28 w-28 rounded-3xl object-cover border-4 border-white/20 shadow-xl" alt="Profil" />
            ) : (
              <div className={`h-28 w-28 ${user.profil_renk || 'bg-blue-600'} rounded-3xl flex items-center justify-center text-white font-black text-4xl shadow-xl border-4 border-white/20`}>
                {user.ad_soyad.charAt(0)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard title="Verdiğim Toplam Eğitim" value={trainings.length} icon={<BookOpen size={20} />} colorClass="bg-blue-50 text-blue-600" borderClass="border-blue-100" />
        <StatCard title="Ulaştığım Toplam Genç" value={studentsCount} icon={<Users size={20} />} colorClass="bg-emerald-50 text-emerald-600" borderClass="border-emerald-100" />
        <StatCard title="Son Faaliyet Tarihi" value={trainings.length > 0 ? formatDate(trainings[0].tarih) : '-'} icon={<Calendar size={20} />} colorClass="bg-purple-50 text-purple-600" borderClass="border-purple-100" />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex justify-between items-center mb-4 border-b border-slate-50 pb-3">
          <h3 className="text-base font-bold text-slate-850">Son Eklenen Eğitim Girdilerim</h3>
          <span className="text-xs font-bold text-blue-600 hover:underline cursor-pointer" onClick={() => setView('trainer_list')}>Tümünü Gör</span>
        </div>
        <div className="space-y-3.5">
          {trainings.slice(0, 3).map(t => (
            <div 
              key={t.id} 
              onClick={() => onSelectTraining && onSelectTraining(t)}
              className="p-4 border border-slate-100 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50/50 hover:bg-slate-100 hover:border-slate-200 cursor-pointer transition-all gap-4 animate-fade-in"
              title="Detayları İncelemek İçin Tıklayın"
            >
              <div className="flex items-start space-x-3">
                <div className="bg-blue-100 text-blue-600 p-2.5 rounded-xl"><Award size={18} /></div>
                <div>
                  <p className="font-bold text-slate-850 text-sm">{t.okul_adi} <span className="text-slate-400 font-medium text-xs">({t.il}/{t.ilce})</span></p>
                  <p className="text-xs text-slate-500 mt-1">{t.konu} • {t.ogrenci_sayisi} Öğrenci • {t.sure} Saat Faaliyet</p>
                </div>
              </div>
              <div className="text-xs text-slate-600 bg-white font-bold px-3 py-1.5 rounded-xl border border-slate-150 shadow-sm self-start sm:self-center">
                {formatDate(t.tarih)}
              </div>
            </div>
          ))}
          {trainings.length === 0 && (
            <p className="text-slate-500 text-xs py-4 text-center">Henüz girilmiş bir eğitim kaydınız bulunmuyor. Yeni Eğitim Ekle sayfasından kayıt oluşturun.</p>
          )}
        </div>
      </div>
    </div>
  );
}

// Akıllı ve Seçmeli Eğitim Giriş Formu Bileşeni
function TrainingForm({ user, showToast, setView }) {
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);

  const [selectedSchool, setSelectedSchool] = useState(PREDEFINED_SCHOOLS[0]);
  const [customSchool, setCustomSchool] = useState('');
  const [selectedTopic, setSelectedTopic] = useState(PREDEFINED_TOPICS[0]);
  const [customTopic, setCustomTopic] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);

    const finalSchoolName = selectedSchool === "Diğer" ? customSchool : selectedSchool;
    const finalTopicName = selectedTopic === "Diğer" ? customTopic : selectedTopic;

    if (!finalSchoolName) {
      showToast("Lütfen geçerli bir okul adı belirtin.", "error");
      setLoading(false);
      return;
    }
    if (!finalTopicName) {
      showToast("Lütfen eğitim konusunu belirtin.", "error");
      setLoading(false);
      return;
    }

    try {
      const egitimId = generateId();
      const newTraining = {
        id: egitimId,
        tarih: formData.get('tarih'),
        okul_adi: finalSchoolName,
        il: formData.get('il'),
        ilce: formData.get('ilce'),
        konu: finalTopicName,
        sure: formData.get('sure'),
        ogrenci_sayisi: formData.get('ogrenci_sayisi'),
        aciklama: formData.get('aciklama'),
        egitmen_id: user.uid, 
        egitmen_ad: user.ad_soyad,
        olusturma_tarihi: new Date().toISOString()
      };
      
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'trainings', egitimId), newTraining);

      for (let file of files) {
        const base64Data = await resizeImage(file);
        const photoId = generateId();
        await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'photos', photoId), {
          id: photoId, 
          egitim_id: egitimId, 
          data: base64Data
        });
      }

      showToast("Eğitim faaliyeti ve görselleri başarıyla kaydedildi!");
      setView('trainer_list');
    } catch (err) {
      console.error(err);
      showToast("Kayıt sırasında hata oluştu.", "error");
    }
    setLoading(false);
  };

  const removeFile = (indexToRemove) => {
    setFiles(files.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fade-in">
      <div className="p-6 border-b border-slate-100 bg-slate-50">
        <h2 className="text-base font-bold text-slate-850 flex items-center">
          <PlusCircle className="mr-2 text-blue-500 animate-pulse" size={18} /> Yeni Eğitim Kayıt Formu
        </h2>
        <p className="text-xs text-slate-400 mt-1">Okul ziyaretlerinden sonra gerçekleştirdiğiniz eğitim ve faaliyetlerin verisini tam ve doğru giriniz.</p>
      </div>
      
      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Eğitim Tarihi *</label>
            <input type="date" name="tarih" required className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-800" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Hedef Okul Adı *</label>
            <select 
              className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium"
              value={selectedSchool}
              onChange={e => setSelectedSchool(e.target.value)}
            >
              {PREDEFINED_SCHOOLS.map(sc => (
                <option key={sc} value={sc}>{sc}</option>
              ))}
              <option value="Diğer">Diğer (Özel Okul İsmi Gir)</option>
            </select>
          </div>

          {selectedSchool === "Diğer" && (
            <div className="animate-fade-in col-span-1 sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-blue-600 tracking-wider mb-2">Özel Okul İsmi *</label>
              <input 
                type="text" 
                placeholder="Lütfen tam okul adını yazınız (Örn: Sarıçam Evliya Çelebi İlkokulu)" 
                className="w-full p-3 border border-blue-200 bg-blue-50/20 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-850" 
                value={customSchool}
                onChange={e => setCustomSchool(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Uygulanan Konu / Atölye *</label>
            <select 
              className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium"
              value={selectedTopic}
              onChange={e => setSelectedTopic(e.target.value)}
            >
              {PREDEFINED_TOPICS.map(tp => (
                <option key={tp} value={tp}>{tp}</option>
              ))}
              <option value="Diğer">Diğer (Kendi Eğitim Konunu Yaz)</option>
            </select>
          </div>

          {selectedTopic === "Diğer" && (
            <div className="animate-fade-in col-span-1 sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-blue-600 tracking-wider mb-2">Özel Eğitim Konusu *</label>
              <input 
                type="text" 
                placeholder="Uyguladığınız atölye veya konu başlığını yazın" 
                className="w-full p-3 border border-blue-200 bg-blue-50/20 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-850" 
                value={customTopic}
                onChange={e => setCustomTopic(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">İl *</label>
            <input type="text" name="il" required className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-bold" defaultValue="Adana" />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">İlçe *</label>
            <input type="text" name="ilce" required className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-bold" defaultValue="Sarıçam" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Süre (Saat) *</label>
              <input type="number" name="sure" required min="1" placeholder="Örn: 2" className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Öğrenci Sayısı *</label>
              <input type="number" name="ogrenci_sayisi" required min="1" placeholder="Örn: 25" className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-800" />
            </div>
          </div>
        </div>
        
        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Detaylı Rapor ve Faaliyet Açıklaması</label>
          <textarea name="aciklama" rows="3" placeholder="Uygulanan metodoloji, öğrencilerin katılım durumu ve faaliyet çıktılarını yazabilirsiniz..." className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none leading-relaxed text-slate-800"></textarea>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 tracking-wider mb-2">Faaliyet Görselleri</label>
          <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors">
            <ImageIcon className="text-slate-400 mb-2 animate-bounce" size={28} />
            <p className="text-xs font-bold text-slate-600 mb-1">Eğitim Esnasında Çekilen Fotoğrafları Yükleyin</p>
            <p className="text-[10px] text-slate-400 mb-4">Görseller otomatik sıkıştırılacaktır (Maksimum 4 adet temporize edilir)</p>
            <input 
              type="file" 
              multiple 
              accept="image/jpeg, image/png, image/webp" 
              className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" 
              onChange={(e) => setFiles([...files, ...Array.from(e.target.files)])} 
            />
            {files.length > 0 && (
              <div className="mt-4 w-full space-y-2">
                <div className="flex justify-between items-center bg-emerald-50 py-2 px-3 rounded-xl border border-emerald-100 text-xs text-emerald-800 font-bold animate-fade-in">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle size={14} /> {files.length} Görsel Seçildi
                  </span>
                  <button 
                    type="button" 
                    onClick={() => setFiles([])} 
                    className="text-red-600 hover:text-red-800 hover:underline flex items-center gap-1 font-bold"
                  >
                    <Trash2 size={12} /> Hepsini Temizle
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {files.map((file, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 bg-white border border-slate-150 rounded-xl text-xs shadow-sm">
                      <span className="truncate max-w-[180px] font-medium text-slate-650">{file.name}</span>
                      <button 
                        type="button" 
                        onClick={() => removeFile(idx)}
                        className="text-red-500 hover:text-red-700 p-1.5 hover:bg-red-50 rounded-lg transition-colors flex items-center justify-center"
                        title="Dosyayı Kaldır"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-150">
          <button type="submit" disabled={loading} className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:to-indigo-500 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50 text-xs shadow-md shadow-blue-100">
            {loading ? 'Sisteme Kaydediliyor...' : 'Eğitim Kaydını Gönder'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState(null);
  
  const [portalUser, setPortalUser] = useState(() => {
    const saved = localStorage.getItem('portalUser');
    return saved ? JSON.parse(saved) : null;
  }); 

  const [view, setView] = useState(() => {
    const savedUser = localStorage.getItem('portalUser');
    if (savedUser) {
      const user = JSON.parse(savedUser);
      return user.rol === 'admin' ? 'admin_dash' : 'trainer_dash';
    }
    return 'login';
  }); 
  
  const [allUsers, setAllUsers] = useState([]);
  const [allTrainings, setAllTrainings] = useState([]);
  const [allPhotos, setAllPhotos] = useState([]);
  
  const [toast, setToast] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
  const [alertModal, setAlertModal] = useState({ isOpen: false, title: '', message: '' });
  const [detailTraining, setDetailTraining] = useState(null);
  const [editingTraining, setEditingTraining] = useState(null);

  // Global Işık Kutusu (Lightbox) State'i
  const [lightbox, setLightbox] = useState(null); // { photos, index, title }

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const triggerConfirm = (title, message, onConfirm) => {
    setConfirmModal({ isOpen: true, title, message, onConfirm });
  };

  const triggerAlert = (title, message) => {
    setAlertModal({ isOpen: true, title, message });
  };

  // Işık kutusu üzerinde görsel indirme yardımı
  const handleDownloadImage = (dataUrl, filename) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename || 'egitim-gorseli.jpg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Fotoğraf bilgisayarınıza indirildi.");
  };

  // Firebase Kimlik Doğrulama ve Kullanıcı İzleme
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth init error:", err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setFirebaseUser);
    return () => unsubscribe();
  }, []);

  // FLAWLESS YAZDIRMA KÖPRÜSÜ (Tarayıcının Yazdırma Tamamlandığında/İptal Edildiğinde Fırlattığı afterprint Dinleyicisi)
  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPrinting(false);
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  // Gerçek Zamanlı Veri İzleme (Firestore onSnapshot)
  useEffect(() => {
    if (!firebaseUser) return;

    const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
    const trainingsRef = collection(db, 'artifacts', appId, 'public', 'data', 'trainings');
    const photosRef = collection(db, 'artifacts', appId, 'public', 'data', 'photos');

    const unsubUsers = onSnapshot(usersRef, (snap) => {
      setAllUsers(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, (err) => console.error("Users load error:", err));

    const unsubTrainings = onSnapshot(trainingsRef, (snap) => {
      setAllTrainings(snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a,b) => new Date(b.olusturma_tarihi) - new Date(a.olusturma_tarihi)));
    }, (err) => console.error("Trainings load error:", err));

    const unsubPhotos = onSnapshot(photosRef, (snap) => {
      setAllPhotos(snap.docs.map(d => ({ ...d.data(), id: d.id })));
    }, (err) => console.error("Photos load error:", err));

    return () => { unsubUsers(); unsubTrainings(); unsubPhotos(); };
  }, [firebaseUser]);

  // Hesap Durumu ve Değişiklikleri İzleme (Watchdog)
  useEffect(() => {
    if (portalUser && allUsers.length > 0) {
      const refreshedUser = allUsers.find(u => u.uid === portalUser.uid);
      if (refreshedUser) {
        if (!refreshedUser.aktif) {
          handleLogout();
          triggerAlert("Hesap Askıda", "Hesabınız yönetici tarafından pasif duruma getirilmiş.");
        } else {
          const needsUpdate = 
            refreshedUser.ad_soyad !== portalUser.ad_soyad ||
            refreshedUser.email !== portalUser.email ||
            refreshedUser.rol !== portalUser.rol ||
            refreshedUser.genclik_merkezi !== portalUser.genclik_merkezi ||
            refreshedUser.profil_foto !== portalUser.profil_foto ||
            refreshedUser.biyografi !== portalUser.biyografi ||
            refreshedUser.uzmanlik !== portalUser.uzmanlik ||
            refreshedUser.telefon !== portalUser.telefon ||
            refreshedUser.profil_renk !== portalUser.profil_renk ||
            refreshedUser.bagli_hoca_id !== portalUser.bagli_hoca_id;

          if (needsUpdate) {
            setPortalUser(refreshedUser);
            localStorage.setItem('portalUser', JSON.stringify(refreshedUser));
          }
        }
      }
    }
  }, [allUsers, portalUser]);

  const handleRegister = async (name, email, password, role, selectedAdminId, genclikMerkezi, profilFoto) => {
    if (allUsers.find(u => u.email === email)) {
      showToast("Bu e-posta zaten kayıtlı!", "error");
      return;
    }
    const newId = generateId();
    
    const newUser = {
      uid: newId, 
      ad_soyad: name, 
      email, 
      sifre: btoa(password), 
      rol: role, 
      aktif: true, 
      kayit_tarihi: new Date().toISOString(),
      bagli_hoca_id: role === 'egitmen' ? selectedAdminId : null,
      genclik_merkezi: genclikMerkezi || "Sarıçam Gençlik Merkezi",
      profil_foto: profilFoto || "",
      biyografi: "",
      uzmanlik: role === 'admin' ? "Yönetici" : "",
      telefon: "",
      profil_renk: "bg-blue-600"
    };
    
    await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', newId), newUser);
    showToast("Kayıt başarılı! Giriş yapabilirsiniz.");
    setView('login');
  };

  const handleLogin = (email, password) => {
    const user = allUsers.find(u => u.email === email && u.sifre === btoa(password));
    if (user) {
      if (!user.aktif) {
        showToast("Hesabınız pasif duruma getirilmiş. Yönetici ile iletişime geçin.", "error");
        return;
      }
      setPortalUser(user);
      setView(user.rol === 'admin' ? 'admin_dash' : 'trainer_dash');
      localStorage.setItem('portalUser', JSON.stringify(user));
      showToast(`Hoş geldiniz, ${user.ad_soyad}!`);
    } else {
      showToast("E-posta veya şifre hatalı!", "error");
    }
  };

  const handleLogout = () => {
    setPortalUser(null);
    setView('login');
    localStorage.removeItem('portalUser');
  };

  const handleUpdateProfile = async (updatedData) => {
    if (!portalUser) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', portalUser.id), updatedData);
      const newSession = { ...portalUser, ...updatedData };
      setPortalUser(newSession);
      localStorage.setItem('portalUser', JSON.stringify(newSession));
      showToast("Profil bilgileriniz başarıyla güncellendi!");
    } catch (err) {
      console.error(err);
      showToast("Güncelleme başarısız.", "error");
    }
  };

  let visibleTrainings = allTrainings;
  let visibleUsers = allUsers;
  let visiblePhotos = allPhotos;

  if (portalUser) {
    if (portalUser.rol === 'admin') {
      const myTrainers = allUsers.filter(u => u.bagli_hoca_id === portalUser.uid);
      const myTrainerIds = myTrainers.map(t => t.uid);
      
      visibleUsers = myTrainers; 
      visibleTrainings = allTrainings.filter(t => myTrainerIds.includes(t.egitmen_id));
      
      const visibleTrainingIds = visibleTrainings.map(t => t.id);
      visiblePhotos = allPhotos.filter(p => visibleTrainingIds.includes(p.egitim_id));
    } else if (portalUser.rol === 'egitmen') {
      // Dashboard gibi yerlerde yalnızca eğitmenin kendi eğitimleri görünmelidir (İstatistik hesaplamaları için)
      visibleTrainings = allTrainings.filter(t => t.egitmen_id === portalUser.uid);
      const visibleTrainingIds = visibleTrainings.map(t => t.id);
      visiblePhotos = allPhotos.filter(p => visibleTrainingIds.includes(p.egitim_id));
    }
  }

  // FLAWLESS YAZDIRMA KÖPRÜSÜ (isPrinting tetiklendiğinde tüm arayüzü ezip sadece PDF şablonunu render eder!)
  if (isPrinting) {
    return <PrintReportView trainings={portalUser.rol === 'admin' ? visibleTrainings : allTrainings} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col relative">
      
      {/* Özel Gelişmiş CSS Animasyonları */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes shrinkWidth {
          from { width: 100%; }
          to { width: 0%; }
        }
        .animate-fade-in {
          animation: fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-slide-in-right {
          animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-progress {
          animation: shrinkWidth 3.5s linear forwards;
        }
      `}</style>

      {/* Toast Bildirim Modülü */}
      {toast && (
        <div className={`fixed top-6 right-6 p-4 rounded-xl shadow-2xl z-50 text-white flex flex-col overflow-hidden border animate-slide-in-right max-w-sm ${
          toast.type === 'error' ? 'bg-red-500 border-red-400' : 'bg-emerald-600 border-emerald-500'
        }`}>
          <div className="flex items-center space-x-3 mb-1">
            {toast.type === 'error' ? <XCircle className="h-5 w-5" /> : <CheckCircle className="h-5 w-5" />}
            <span className="font-bold text-sm pr-4">{toast.msg}</span>
          </div>
          <div className="h-1 bg-white/40 absolute bottom-0 left-0 animate-progress"></div>
        </div>
      )}

      {/* Karar / Onay Modali */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-100 transform scale-100 transition-all">
            <h3 className="text-lg font-bold text-slate-900 flex items-center">
              <Info className="mr-2 text-red-500 h-5 w-5" /> {confirmModal.title}
            </h3>
            <p className="text-slate-650 text-sm mt-3 leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end space-x-3 mt-6">
              <button 
                onClick={() => setConfirmModal({ ...confirmModal, isOpen: false })} 
                className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 font-medium text-sm transition-colors"
              >
                Vazgeç
              </button>
              <button 
                onClick={() => { confirmModal.onConfirm(); setConfirmModal({ ...confirmModal, isOpen: false }); }} 
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-medium text-sm rounded-xl shadow-lg shadow-red-200 transition-all"
              >
                Onayla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bilgilendirme / Uyarı Modali */}
      {alertModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-100 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-amber-100 text-amber-600 mb-4">
              <Info className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{alertModal.title}</h3>
            <p className="text-slate-600 text-sm mt-2">{alertModal.message}</p>
            <button 
              onClick={() => setAlertModal({ isOpen: false, title: '', message: '' })} 
              className="mt-6 w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-xl transition-all"
            >
              Tamam
            </button>
          </div>
        </div>
      )}

      {/* PUBLIC VIEWS */}
      {!portalUser && view === 'login' && (
        <LoginView onLogin={handleLogin} onGoRegister={() => setView('register')} />
      )}
      {!portalUser && view === 'register' && (
        <RegisterView 
          onRegister={handleRegister} 
          onGoLogin={() => setView('login')} 
          admins={allUsers.filter(u => u.rol === 'admin')}
          triggerAlert={triggerAlert}
        />
      )}

      {/* AUTHENTICATED LAYOUT */}
      {portalUser && (
        <div className="flex h-screen overflow-hidden">
          <aside className={`absolute z-30 md:relative w-64 bg-slate-900 text-white h-full transform transition-transform duration-300 ease-in-out ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <img 
                  src="Adsız tasarım.png" 
                  className="h-9 w-9 object-contain rounded-lg" 
                  alt="Genç 2030 Logo" 
                  onError={(e) => { e.target.style.display = 'none'; }} 
                />
                <span className="font-extrabold text-base tracking-wide leading-tight">Eğitmen<br/><span className="text-blue-400">Portalı</span></span>
              </div>
              <button className="md:hidden text-slate-400 hover:text-white" onClick={() => setIsMobileMenuOpen(false)}>
                <X />
              </button>
            </div>
            
            <nav className="p-4 space-y-1.5 overflow-y-auto h-[calc(100%-150px)]">
              <div className="mb-6 px-3 py-4 bg-slate-800/40 rounded-2xl border border-slate-800/60 text-center">
                <div className="relative inline-block mb-3">
                  {portalUser.profil_foto ? (
                    <img src={portalUser.profil_foto} className="h-16 w-16 rounded-2xl object-cover mx-auto shadow-md border-2 border-slate-750" alt="Profil" />
                  ) : (
                    <div className={`h-16 w-16 ${portalUser.profil_renk || 'bg-blue-600'} rounded-2xl flex items-center justify-center text-white font-black text-2xl mx-auto shadow-md`}>
                      {(portalUser.ad_soyad || "").charAt(0)}
                    </div>
                  )}
                </div>
                <p className="font-semibold text-sm text-slate-200 truncate">{portalUser.ad_soyad}</p>
                <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5">{portalUser.genclik_merkezi || 'Gençlik Merkezi Belirtilmedi'}</p>
                <span className={`text-[10px] font-bold tracking-wider inline-block px-2.5 py-0.5 rounded-full mt-2 uppercase ${portalUser.rol === 'admin' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'}`}>
                  {portalUser.rol === 'admin' ? 'Yönetici' : 'Eğitmen'}
                </span>
              </div>

              {portalUser.rol === 'admin' ? (
                <>
                  <NavItem icon={<LayoutDashboard size={20} />} label="Genel Özet" active={view==='admin_dash'} onClick={() => { setView('admin_dash'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<Users size={20} />} label="Eğitmenlerim" active={view==='admin_trainers'} onClick={() => { setView('admin_trainers'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<List size={20} />} label="Tüm Eğitimler" active={view==='admin_trainings'} onClick={() => { setView('admin_trainings'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<ImageIcon size={20} />} label="Fotoğraf Galerisi" active={view==='admin_gallery'} onClick={() => { setView('admin_gallery'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<FileText size={20} />} label="Raporlama & Çıktı" active={view==='admin_reports'} onClick={() => { setView('admin_reports'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<User size={20} />} label="Profil Bilgilerim" active={view==='admin_profile'} onClick={() => { setView('admin_profile'); setIsMobileMenuOpen(false); }} />
                </>
              ) : (
                <>
                  <NavItem icon={<LayoutDashboard size={20} />} label="Genel Özet" active={view==='trainer_dash'} onClick={() => { setView('trainer_dash'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<PlusCircle size={20} />} label="Yeni Eğitim Ekle" active={view==='trainer_add'} onClick={() => { setView('trainer_add'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<List size={20} />} label="Eğitim Kayıtlarım" active={view==='trainer_list'} onClick={() => { setView('trainer_list'); setIsMobileMenuOpen(false); }} />
                  <NavItem icon={<User size={20} />} label="Profil Bilgilerim" active={view==='trainer_profile'} onClick={() => { setView('trainer_profile'); setIsMobileMenuOpen(false); }} />
                </>
              )}
            </nav>

            <div className="absolute bottom-0 w-full p-4 border-t border-slate-800 bg-slate-900">
              <button onClick={() => triggerConfirm("Çıkış Yapılıyor", "Sistemden çıkış yapmak istediğinize emin misiniz?", handleLogout)} className="flex items-center space-x-3 text-slate-400 hover:text-white w-full p-3 rounded-xl hover:bg-slate-800/80 transition-all duration-200">
                <LogOut size={18} className="text-red-400" />
                <span className="text-sm font-medium">Güvenli Çıkış</span>
              </button>
            </div>
          </aside>

          <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
            <header className="bg-white border-b border-slate-200 h-16 flex items-center px-4 md:px-8 justify-between z-20 shadow-sm">
              <div className="flex items-center space-x-3">
                <button className="p-2 hover:bg-slate-100 rounded-xl transition-colors md:hidden" onClick={() => setIsMobileMenuOpen(true)}>
                  <Menu className="h-6 w-6 text-slate-700" />
                </button>
                <h1 className="text-lg font-bold text-slate-850 hidden md:block">
                  {view === 'admin_dash' && 'Yönetici Kontrol Paneli'}
                  {view === 'admin_trainers' && 'Gönüllü Eğitmen Kadrom'}
                  {view === 'admin_trainings' && 'Tüm Eğitim Faaliyetleri Arşivi'}
                  {view === 'admin_reports' && 'Resmi Raporlama ve Dijital Çıktı'}
                  {view === 'admin_gallery' && 'Eğitim Fotoğraf Galerisi'}
                  {view === 'admin_profile' && 'Yönetici Profil Bilgilerim'}
                  {view === 'trainer_dash' && 'Eğitmen Özet Paneli'}
                  {view === 'trainer_add' && 'Yeni Eğitim Giriş Ekranı'}
                  {view === 'trainer_list' && 'Eğitimlerim ve Takip Listesi'}
                  {view === 'trainer_profile' && 'Eğitmen Profil Bilgilerim'}
                </h1>
              </div>

              <div className="flex items-center space-x-4">
                <div className="hidden sm:flex items-center space-x-2 bg-slate-100 py-1.5 px-3 rounded-full border border-slate-200">
                  <span className="text-xs font-bold text-slate-750">Sarıçam Gençlik Merkezi</span>
                </div>
                <div className="hidden sm:flex items-center space-x-2 bg-indigo-50 py-1.5 px-3 rounded-full border border-indigo-100 text-indigo-700">
                  <img 
                    src="Adsız tasarım.png" 
                    className="h-4 w-4 object-contain mr-1 animate-pulse" 
                    alt="Genç 2030 Mini Logo" 
                    onError={(e) => { e.target.style.display = 'none'; }} 
                  />
                  <span className="text-xs font-bold">Genç 2030</span>
                </div>
                {portalUser.profil_foto ? (
                  <img src={portalUser.profil_foto} className="h-9 w-9 rounded-xl object-cover shadow-md border border-slate-200" alt="Profil" />
                ) : (
                  <div className={`h-9 w-9 ${portalUser.profil_renk || 'bg-blue-600'} rounded-xl flex items-center justify-center text-white font-extrabold shadow-md`}>
                    {(portalUser.ad_soyad || "").charAt(0)}
                  </div>
                )}
              </div>
            </header>

            <div className="flex-1 overflow-y-auto p-4 md:p-8">
              
              {/* YÖNETİCİ GÖRÜNÜMLERİ */}
              {portalUser.rol === 'admin' && view === 'admin_dash' && (
                <AdminDashboard users={visibleUsers} trainings={visibleTrainings} setView={setView} />
              )}
              {portalUser.rol === 'admin' && view === 'admin_trainers' && (
                <AdminTrainers users={visibleUsers} trainings={allTrainings} showToast={showToast} triggerConfirm={triggerConfirm} />
              )}
              {portalUser.rol === 'admin' && view === 'admin_trainings' && (
                <TrainingsList 
                  trainings={visibleTrainings} 
                  currentUserId={portalUser.uid}
                  users={visibleUsers} 
                  isAdmin={true} 
                  showToast={showToast} 
                  triggerConfirm={triggerConfirm}
                  onSelectTraining={setDetailTraining}
                  onEditTraining={setEditingTraining}
                />
              )}
              {portalUser.rol === 'admin' && view === 'admin_reports' && (
                <AdminReports trainings={visibleTrainings} users={visibleUsers} isPrinting={isPrinting} setIsPrinting={setIsPrinting} />
              )}
              {portalUser.rol === 'admin' && view === 'admin_gallery' && (
                <PhotoGallery 
                  photos={visiblePhotos} 
                  trainings={visibleTrainings} 
                  onOpenLightbox={(photosList, index, titleText) => setLightbox({ photos: photosList, index, title: titleText })} 
                />
              )}
              {portalUser.rol === 'admin' && view === 'admin_profile' && (
                <UserProfile user={portalUser} onUpdateProfile={handleUpdateProfile} allUsers={allUsers} isAdmin={true} />
              )}

              {/* EĞİTMEN GÖRÜNÜMLERİ */}
              {portalUser.rol === 'egitmen' && view === 'trainer_dash' && (
                <TrainerDashboard user={portalUser} trainings={visibleTrainings} setView={setView} onSelectTraining={setDetailTraining} />
              )}
              {portalUser.rol === 'egitmen' && view === 'trainer_add' && (
                <TrainingForm user={portalUser} showToast={showToast} setView={setView} />
              )}
              {portalUser.rol === 'egitmen' && view === 'trainer_list' && (
                <TrainingsList 
                  trainings={allTrainings} /* Paylaşım havuzu için tüm eğitim listesi gönderilir */
                  currentUserId={portalUser.uid}
                  users={allUsers} 
                  isAdmin={false} 
                  showToast={showToast} 
                  triggerConfirm={triggerConfirm}
                  onSelectTraining={setDetailTraining}
                  onEditTraining={setEditingTraining}
                />
              )}
              {portalUser.rol === 'egitmen' && view === 'trainer_profile' && (
                <UserProfile user={portalUser} onUpdateProfile={handleUpdateProfile} allUsers={allUsers} isAdmin={false} />
              )}
            </div>
          </main>
        </div>
      )}

      {/* DETAY ÇEKMECESİ */}
      {detailTraining && (
        <DetailDrawer 
          training={detailTraining} 
          photos={allPhotos.filter(p => p.egitim_id === detailTraining.id)}
          onClose={() => setDetailTraining(null)} 
          onOpenLightbox={(photosList, index, titleText) => setLightbox({ photos: photosList, index, title: titleText })}
        />
      )}

      {/* DÜZENLEME MODALİ */}
      {editingTraining && (
        <EditTrainingModal 
          training={editingTraining} 
          onClose={() => setEditingTraining(null)} 
          showToast={showToast} 
        />
      )}

      {/* RESİM LIGHTBOX (IŞIK KUTUSU) MODALİ */}
      {lightbox && (
        <LightboxModal 
          photos={lightbox.photos} 
          currentIndex={lightbox.index} 
          title={lightbox.title} 
          onClose={() => setLightbox(null)} 
          onPrev={() => setLightbox({ ...lightbox, index: (lightbox.index - 1 + lightbox.photos.length) % lightbox.photos.length })}
          onNext={() => setLightbox({ ...lightbox, index: (lightbox.index + 1) % lightbox.photos.length })}
          downloadImage={handleDownloadImage}
        />
      )}
    </div>
  );
}