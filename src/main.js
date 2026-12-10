import './styles/main.css';
// CSS khusus tiap fitur; aturan umum (warna, tombol, tabel, layout) tetap di styles/main.css.
import './pages/masuk/style.css';
import './pages/pengguna/style.css';
import './pages/ringkasan/style.css';
import './pages/nasabah/style.css';
import './pages/barang/style.css';
import './pages/penimbangan/style.css';
import './pages/penarikan/style.css';
import './pages/transaksi/style.css';
import './pages/laporan/style.css';
import './pages/harga/style.css';
import './pages/kelayakan/style.css';
import './pages/publik/style.css';
// Styles dan menu HTML/JS dipisah berdasarkan peran admin, pengurus, dan masyarakat.
import './pages/admin/style.css';
import './pages/pengurus/style.css';
import './pages/masyarakat/style.css';
import { createClient } from '@supabase/supabase-js';
import adminMenuTemplate from './pages/admin/index.html?raw';
import pengurusMenuTemplate from './pages/pengurus/index.html?raw';
import masyarakatMenuTemplate from './pages/masyarakat/index.html?raw';
import { adminMenu } from './pages/admin/main.js';
import { pengurusMenu } from './pages/pengurus/main.js';
import { masyarakatMenu } from './pages/masyarakat/main.js';
import publikTemplate from './pages/publik/index.html?raw';
import loginTemplate from './pages/masuk/index.html?raw';
import usersTemplate from './pages/pengguna/index.html?raw';
import dashboardTemplate from './pages/ringkasan/index.html?raw';
import customersTemplate from './pages/nasabah/index.html?raw';
import itemsTemplate from './pages/barang/index.html?raw';
import weighingTemplate from './pages/penimbangan/index.html?raw';
import withdrawalTemplate from './pages/penarikan/index.html?raw';
import transactionsTemplate from './pages/transaksi/index.html?raw';
import reportsTemplate from './pages/laporan/index.html?raw';
import hargaTemplate from './pages/harga/index.html?raw';
import kelayakanTemplate from './pages/kelayakan/index.html?raw';

// Konfigurasi UI yang boleh dibaca browser. Salin .env.example menjadi .env.
const CONFIG = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
};
// Supabase browser client memakai publishable key; keamanan data tetap ditentukan oleh RLS.
const supabase = CONFIG.supabaseUrl && CONFIG.publishableKey ? createClient(CONFIG.supabaseUrl, CONFIG.publishableKey) : null;

const NAV_ICONS = {
  dashboard: '🏠',
  nasabah: '👥',
  penimbangan: '⚖️',
  penarikan: '💸',
  kelayakan: '📸',
  transaksi: '🧾',
  barang: '🏷️',
  harga: '🔥',
  laporan: '📊',
  pengguna: '🔐'
};

const state = {
  page: 'dashboard',
  sidebarOpen: !window.matchMedia('(max-width: 1100px)').matches,
  mobileSheetOpen: false,
  search: '',
  itemSearch: '',
  itemFilter: 'all',
  userRoleFilter: 'all',
  submissionFilter: 'pending',
  guestView: 'public',
  publicOverview: null,
  publicOverviewLoaded: false,
  authTab: 'login',
  claimIdentifier: '',
  claimCheck: null,
  date: new Date().toISOString().slice(0, 10),
  profile: null,
  users: [],
  customers: [],
  customerSummaries: [],
  items: [],
  transactions: [],
  monthlyReports: [],
  submissions: [],
  stats: {},
  draftSubmission: {
    itemId: '',
    estimatedWeight: '',
    notes: '',
    photoDataUrl: '',
    photoBlob: null,
    photoQuality: null,
    flags: { clean: true, dry: true, sorted: true, intact: false }
  },
  notice: '',
  busy: false
};

const app = document.querySelector('#app');
// Utilitas untuk format Rupiah, angka Indonesia, teks aman, dan token sesi.
const idr = value => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value || 0));
const num = value => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(value || 0));
const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const token = () => localStorage.getItem('lentera-session') || '';
const isCustomerRole = role => role === 'masyarakat' || role === 'nasabah';
const isStaffRole = role => role === 'admin' || role === 'petugas';
const formatDate = value => value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value)) : '—';

// Mengubah pesan galat umum dari layanan menjadi keterangan berbahasa Indonesia.
function pesanGalat(error) {
  const source = String(error?.message || error || '').toLowerCase();
  if (source.includes('vite_supabase_url') || source.includes('publishable key supabase belum diisi')) return 'Pengaturan Supabase belum masuk ke hasil build Vercel. Tambahkan VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di pengaturan proyek Vercel, lalu terbitkan ulang.';
  if (source.includes('email not confirmed')) return 'Alamat email belum dikonfirmasi. Periksa kotak masuk email Anda.';
  if (source.includes('invalid login credentials') || source.includes('invalid credentials')) return 'Alamat email atau kata sandi tidak sesuai.';
  if (source.includes('already registered') || source.includes('already been registered')) return 'Alamat email tersebut sudah terdaftar.';
  if (source.includes('password') && (source.includes('short') || source.includes('least'))) return 'Kata sandi terlalu pendek (minimal 8 karakter).';
  if (source.includes('failed to fetch') || source.includes('network')) return 'Tidak dapat terhubung. Periksa koneksi internet Anda.';
  if (source.includes('permission denied') || source.includes('row-level security') || source.includes('not found the function') || source.includes('schema cache')) return 'Aturan akses atau fungsi Supabase belum sesuai. Jalankan ulang supabase/schema.sql di SQL Editor, lalu coba lagi.';
  if (['hanya ', 'nama,', 'fitur ', 'akun ', 'alamat ', 'sesi ', 'profil ', 'jenis ', 'formulir ', 'berat ', 'saldo ', 'nominal ', 'email tersebut', 'nasabah ', 'baru ', 'minimal ', 'data ', 'foto '].some(word => source.includes(word))) return error?.message || String(error);
  return 'Terjadi kendala saat menghubungi layanan. Periksa koneksi atau pengaturan akses, lalu coba kembali.';
}

// Mengisi placeholder {{NAMA}} pada HTML fitur dengan nilai dari state aplikasi.
function fillTemplate(template, values) {
  return Object.entries(values).reduce((html, [key, value]) => html.replaceAll(`{{${key}}}`, String(value ?? '')), template);
}

// Router data langsung ke Supabase; tidak ada API Node atau secret key dalam aplikasi statis.
async function api(path, options = {}) {
  if (!supabase) throw new Error('VITE_SUPABASE_URL atau VITE_SUPABASE_PUBLISHABLE_KEY belum diatur.');
  const payload = options.body ? JSON.parse(options.body) : {};
  const method = options.method || 'GET';

  if (path === '/profil') {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) throw new Error('Sesi login tidak terbaca. Silakan masuk kembali.');
    let { data, error } = await supabase.from('user_profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw error;
    // Bila masyarakat baru mengonfirmasi email setelah daftar mandiri, klaim profilnya otomatis.
    if (!data && user.user_metadata?.customer_identifier) {
      const { data: claimed, error: claimError } = await supabase.rpc('claim_masyarakat_account', { p_identifier: user.user_metadata.customer_identifier });
      if (claimError) throw claimError;
      data = claimed;
    }
    if (!data) throw new Error(`Profil untuk ${user.email || 'akun ini'} belum ada atau belum bisa dibaca. Jalankan ulang supabase/schema.sql, lalu tautkan akun di SQL Editor menggunakan email yang sama.`);
    return data;
  }

  if (path === '/pengguna' && method === 'GET') {
    const { data, error } = await supabase.from('user_profiles').select('*, customers(name, code)').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  }

  if (path === '/nasabah' && method === 'GET') {
    let query = supabase.from('customers').select('*').order('name');
    if (isCustomerRole(state.profile?.role)) query = query.eq('id', state.profile.customer_id);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  }

  if (path === '/nasabah-ringkasan' && method === 'GET') {
    if (!isStaffRole(state.profile?.role)) return [];
    const { data, error } = await supabase.rpc('get_customer_account_summary');
    if (error) throw error;
    return data || [];
  }

  if (path === '/nasabah' && method === 'POST') {
    const { count, error: countError } = await supabase.from('customers').select('id', { count: 'exact', head: true });
    if (countError) throw countError;
    const { data, error } = await supabase.from('customers').insert({
      name: payload.name.trim(),
      code: `NSB-${String((count || 0) + 1).padStart(4, '0')}`,
      phone: payload.phone || null,
      address: payload.address || null
    }).select().single();
    if (error) throw error;
    return data;
  }

  if (path === '/jenis-sampah' && method === 'GET') {
    const { data, error } = await supabase.from('waste_items').select('*').order('category').order('code').order('name');
    if (error) throw error;
    return data;
  }

  if (path === '/jenis-sampah' && method === 'POST') {
    if (state.profile?.role !== 'admin') throw new Error('Hanya admin yang boleh menambah jenis barang.');
    const { data, error } = await supabase.from('waste_items').insert({ ...payload, name: payload.name.trim() }).select().single();
    if (error) throw error;
    return data;
  }

  if (path.startsWith('/jenis-sampah/') && method === 'PATCH') {
    if (state.profile?.role !== 'admin') throw new Error('Hanya admin yang boleh mengubah jenis barang.');
    const id = path.split('/').at(-1);
    const updateBody = { ...payload };
    if (typeof updateBody.name === 'string') updateBody.name = updateBody.name.trim();
    const { data, error } = await supabase.from('waste_items').update(updateBody).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  if (path.startsWith('/jenis-sampah/') && method === 'DELETE') {
    if (state.profile?.role !== 'admin') throw new Error('Hanya admin yang boleh menghapus jenis barang.');
    const id = path.split('/').at(-1);
    const { count, error: countError } = await supabase.from('transaction_items').select('id', { count: 'exact', head: true }).eq('item_id', id);
    if (countError) throw countError;
    if (count) {
      const { error } = await supabase.from('waste_items').update({ active: false }).eq('id', id);
      if (error) throw error;
      return { archived: true };
    }
    const { error } = await supabase.from('waste_items').delete().eq('id', id);
    if (error) throw error;
    return { archived: false };
  }

  if (path === '/transaksi' && method === 'GET') {
    const { data, error } = await supabase.from('transactions').select('*, customers(name, code)').order('date', { ascending: false }).limit(500);
    if (error) throw error;
    return data.map(row => ({ ...row, customer_name: row.customers?.name || '', customer_code: row.customers?.code || '' }));
  }

  if (path === '/laporan' && method === 'GET') {
    if (isCustomerRole(state.profile?.role)) return [];
    const { data, error } = await supabase.from('monthly_reports').select('*').order('year', { ascending: false }).order('month', { ascending: false });
    if (error) throw error;
    return data;
  }

  if (path === '/dashboard' && method === 'GET') {
    const [customers, transactions] = await Promise.all([
      supabase.from('customers').select('id,balance'),
      supabase.from('transactions').select('type,total_amount,total_weight')
    ]);
    if (customers.error) throw customers.error;
    if (transactions.error) throw transactions.error;
    const weighings = transactions.data.filter(t => t.type === 'weighing');
    return {
      customer_count: customers.data.length,
      weighing_count: weighings.length,
      total_weight: weighings.reduce((sum, t) => sum + Number(t.total_weight || 0), 0),
      total_deposit: weighings.reduce((sum, t) => sum + Number(t.total_amount || 0), 0),
      total_balance: customers.data.reduce((sum, c) => sum + Number(c.balance || 0), 0)
    };
  }

  if (path === '/kelayakan' && method === 'GET') {
    const { data, error } = await supabase
      .from('item_submissions')
      .select('*, customers(name, code), waste_items(name, category, price_per_kg, unit, is_needed)')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return data || [];
  }

  if (path === '/kelayakan' && method === 'POST') {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !state.profile?.customer_id) throw new Error('Akun masyarakat tidak terhubung ke data nasabah.');
    const insertRow = {
      customer_id: state.profile.customer_id,
      user_id: user.id,
      item_id: payload.item_id || null,
      item_name: payload.item_name,
      estimated_weight: payload.estimated_weight ? Number(payload.estimated_weight) : null,
      condition_flags: payload.condition_flags || {},
      condition_notes: payload.condition_notes || null,
      photo_url: payload.photo_url,
      pre_check_status: payload.pre_check_status || 'perlu_cek',
      pre_check_summary: payload.pre_check_summary || null,
      status: 'pending'
    };
    const { data, error } = await supabase.from('item_submissions').insert(insertRow).select().single();
    if (error) throw error;
    return data;
  }

  if (path.startsWith('/kelayakan/') && method === 'PATCH') {
    if (!isStaffRole(state.profile?.role)) throw new Error('Hanya petugas atau admin yang boleh menentukan kelayakan barang.');
    const id = path.split('/').at(-1);
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('item_submissions').update({
      status: payload.status,
      item_id: payload.item_id || null,
      item_name: payload.item_name,
      assessed_price: payload.assessed_price !== '' && payload.assessed_price !== null ? Number(payload.assessed_price) : null,
      staff_notes: payload.staff_notes || null,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString()
    }).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }

  if (path.startsWith('/kelayakan/') && method === 'DELETE') {
    const id = path.split('/').at(-1);
    const { error } = await supabase.from('item_submissions').delete().eq('id', id);
    if (error) throw error;
    return { deleted: true };
  }

  if (path === '/penimbangan' && method === 'POST') {
    const date = payload.date || new Date().toISOString().slice(0, 10);
    const reference = await makeReference(date);
    const cashOutReference = payload.cash_out ? await makeReference(date, 'withdrawal') : null;
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.rpc('create_weighing', {
      p_customer_id: payload.customer_id,
      p_date: date,
      p_reference: reference,
      p_user_id: user.id,
      p_source_file: payload.source_file || null,
      p_items: payload.items,
      p_cash_out: !!payload.cash_out,
      p_cash_out_reference: cashOutReference
    });
    if (error) throw error;
    return data;
  }

  if (path === '/penarikan' && method === 'POST') {
    const date = payload.date || new Date().toISOString().slice(0, 10);
    const reference = await makeReference(date, 'withdrawal');
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.rpc('create_withdrawal', {
      p_customer_id: payload.customer_id,
      p_date: date,
      p_reference: reference,
      p_user_id: user.id,
      p_amount: Number(payload.amount)
    });
    if (error) throw error;
    return data;
  }

  if (path === '/pengguna' && method === 'POST') {
    if (state.profile?.role !== 'admin') throw new Error('Hanya admin yang boleh membuat akun.');
    const role = ['admin', 'petugas', 'masyarakat'].includes(payload.role) ? payload.role : '';
    if (!payload.full_name?.trim() || !payload.email?.trim() || String(payload.password || '').length < 8 || !role) {
      throw new Error('Nama, email, peran, dan kata sandi minimal 8 karakter wajib diisi.');
    }
    if (role === 'masyarakat') {
      if (!payload.customer_id) throw new Error('Pilih nasabah yang sudah memenuhi minimal 3x setor sampah.');
      const summary = state.customerSummaries.find(entry => entry.customer_id === payload.customer_id);
      if ((summary?.weighing_count || 0) < 3) throw new Error('Nasabah tersebut belum mencapai minimal 3 kali transaksi jual/nabung sampah.');
      if (summary?.has_account) throw new Error('Nasabah tersebut sudah memiliki akun masyarakat.');
    }
    const signupClient = createClient(CONFIG.supabaseUrl, CONFIG.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
    });
    const { data: signup, error: signupError } = await signupClient.auth.signUp({
      email: payload.email.trim(),
      password: payload.password,
      options: { data: { full_name: payload.full_name.trim() } }
    });
    if (signupError) throw signupError;
    if (!signup.user || (signup.user.identities && signup.user.identities.length === 0)) {
      throw new Error('Email tersebut sudah terdaftar atau tidak dapat dipakai.');
    }
    const { data: profile, error: profileError } = await supabase.from('user_profiles').insert({
      id: signup.user.id,
      email: payload.email.trim(),
      full_name: payload.full_name.trim(),
      role,
      customer_id: role === 'masyarakat' ? payload.customer_id : null
    }).select().single();
    if (profileError) throw new Error(pesanGalat(profileError));
    return profile;
  }

  throw new Error(`Fitur ${path} belum didukung.`);
}

// Login memakai Supabase Auth dan menyimpan token sesi pada browser.
async function login(email, password) {
  if (!CONFIG.supabaseUrl || !CONFIG.publishableKey) throw new Error('URL atau publishable key Supabase belum diisi di .env. Restart Vite setelah mengubah .env.');
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  localStorage.setItem('lentera-session', data.session.access_token);
  localStorage.setItem('lentera-user', JSON.stringify(data.user));
  try {
    await loadData();
  } catch (loadError) {
    await supabase.auth.signOut();
    localStorage.removeItem('lentera-session');
    localStorage.removeItem('lentera-user');
    throw loadError;
  }
}

// Memuat data utama untuk ringkasan dan daftar pada menu aplikasi.
async function loadData() {
  state.profile = await api('/profil');
  const [customers, items, transactions, stats, monthlyReports, customerSummaries, submissions] = await Promise.all([
    api('/nasabah'),
    api('/jenis-sampah'),
    api('/transaksi'),
    api('/dashboard'),
    api('/laporan'),
    api('/nasabah-ringkasan'),
    api('/kelayakan').catch(() => [])
  ]);
  state.customers = customers;
  state.items = items;
  state.transactions = transactions;
  state.stats = stats;
  state.monthlyReports = monthlyReports;
  state.customerSummaries = customerSummaries;
  state.submissions = submissions;
}

// Membuat nomor transaksi unik secara praktis berdasarkan transaksi yang terlihat bagi akun.
async function makeReference(date, type = 'weighing') {
  const { count, error } = await supabase.from('transactions').select('id', { count: 'exact', head: true }).eq('date', date).eq('type', type);
  if (error) throw error;
  return `${type === 'weighing' ? 'BSL' : 'WDR'}-${date.replaceAll('-', '')}-${String((count || 0) + 1).padStart(3, '0')}`;
}

// Mengompres foto produk di browser dan memeriksa pencahayaan/kejelasan awal gambar.
async function processProductPhoto(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Foto gagal dibaca.'));
    reader.readAsDataURL(file);
  });
  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Format foto tidak didukung.'));
    img.src = dataUrl;
  });

  const maxSide = 880;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, width, height);

  // Analisis kecerahan dan kontras sederhana untuk membantu mendeteksi foto gelap/buram total.
  const sampleW = Math.min(80, width);
  const sampleH = Math.min(80, height);
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = sampleW;
  sampleCanvas.height = sampleH;
  const sctx = sampleCanvas.getContext('2d');
  sctx.drawImage(canvas, 0, 0, sampleW, sampleH);
  const pixels = sctx.getImageData(0, 0, sampleW, sampleH).data;
  let sum = 0;
  let sumSq = 0;
  const totalPixels = sampleW * sampleH;
  for (let i = 0; i < pixels.length; i += 4) {
    const luma = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    sum += luma;
    sumSq += luma * luma;
  }
  const avgLuma = sum / totalPixels;
  const variance = Math.max(0, sumSq / totalPixels - avgLuma * avgLuma);
  const stdDev = Math.sqrt(variance);

  const compressedUrl = canvas.toDataURL('image/jpeg', 0.76);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.76));

  let qualityStatus = 'jelas';
  let qualityMessage = 'Foto terlihat jelas dan siap dinilai.';
  if (image.width < 220 || image.height < 220) {
    qualityStatus = 'kurang_jelas';
    qualityMessage = 'Resolusi foto terlalu kecil. Gunakan foto lebih dekat agar barang terlihat jelas.';
  } else if (avgLuma < 32) {
    qualityStatus = 'kurang_jelas';
    qualityMessage = 'Foto tampak terlalu gelap. Ambil ulang di tempat terang atau nyalakan lampu.';
  } else if (avgLuma > 240 || stdDev < 12) {
    qualityStatus = 'kurang_jelas';
    qualityMessage = 'Foto terlalu polos/silau. Pastikan produk terlihat utuh dan fokus.';
  }

  return {
    dataUrl: compressedUrl,
    blob,
    quality: { status: qualityStatus, message: qualityMessage, width: image.width, height: image.height }
  };
}

// Mengunggah foto ke Supabase Storage; bila bucket belum tersedia, fallback aman ke data URL terkompresi.
async function uploadSubmissionPhoto(draft) {
  if (supabase && draft.photoBlob && state.profile?.customer_id) {
    try {
      const filePath = `${state.profile.customer_id}/${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage.from('submission-photos').upload(filePath, draft.photoBlob, { contentType: 'image/jpeg', upsert: false });
      if (!uploadError) {
        const { data } = supabase.storage.from('submission-photos').getPublicUrl(filePath);
        if (data?.publicUrl) return data.publicUrl;
      }
    } catch {
      // Fallback ke data URL terkompresi agar fitur tetap bekerja tanpa konfigurasi storage tambahan.
    }
  }
  return draft.photoDataUrl;
}

// Menghitung hasil pra-kelayakan awal berdasarkan foto, jenis barang, dan checklist kondisi.
function evaluatePreCheck(draft, items) {
  const item = items.find(entry => entry.id === draft.itemId);
  const { clean, dry, sorted, intact } = draft.flags;
  const weight = Number(draft.estimatedWeight || 0);
  const estimatedValue = item && weight > 0 ? weight * Number(item.price_per_kg || 0) : 0;

  if (!draft.photoDataUrl) {
    return { status: 'perlu_cek', tone: 'warn', title: 'Ambil atau unggah foto barang', summary: 'Foto produk diperlukan untuk melihat kondisi fisik dan menentukan kelayakan jual.', estimatedValue };
  }
  if (draft.photoQuality?.status === 'kurang_jelas') {
    return { status: 'perlu_perbaikan', tone: 'warn', title: 'Kualitas foto perlu diperbaiki', summary: draft.photoQuality.message, estimatedValue };
  }
  if (!clean || !dry) {
    return { status: 'perlu_perbaikan', tone: 'warn', title: 'Perlu dibersihkan / dikeringkan dulu', summary: 'Sampah basah atau masih kotor biasanya diturunkan harganya atau ditolak. Keringkan dan bersihkan sebelum disetor.', estimatedValue };
  }
  if (item?.unit === 'unit' && !intact) {
    return { status: 'perlu_cek', tone: 'warn', title: 'Barang elektronik/unit perlu pengecekan petugas', summary: 'Barang per unit yang tidak utuh akan dinilai langsung oleh petugas berdasarkan foto ini.', estimatedValue };
  }
  if (!sorted) {
    return { status: 'perlu_perbaikan', tone: 'warn', title: 'Sebaiknya dipilah sesuai jenis', summary: 'Memilah sampah berdasarkan jenis membantu mendapatkan harga tertinggi sesuai daftar.', estimatedValue };
  }
  return {
    status: 'layak_awal',
    tone: 'ok',
    title: item?.is_needed ? 'Berpotensi Layak & Sedang Dibutuhkan!' : 'Berpotensi Layak Dijual',
    summary: item
      ? `Foto jelas dan kondisi memenuhi syarat awal untuk ${item.name} (${idr(item.price_per_kg)}/${item.unit === 'unit' ? 'unit' : 'kg'}). Kirim ke petugas untuk kepastian akhir.`
      : 'Foto jelas dan kondisi memenuhi syarat awal. Kirim ke petugas untuk penentuan kategori dan kelayakan akhir.',
    estimatedValue
  };
}

// Menghitung jadwal penyetoran berikutnya: setiap 1 bulan sekali pada Jumat minggu pertama pukul 09.00–11.00 WIB.
function getNextFirstFridaySchedule(now = new Date()) {
  const firstFridayOf = (year, month) => {
    const first = new Date(year, month, 1);
    const offset = (5 - first.getDay() + 7) % 7;
    return new Date(year, month, 1 + offset);
  };
  let target = firstFridayOf(now.getFullYear(), now.getMonth());
  const isSameDay = target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth() && target.getDate() === now.getDate();
  const isPastThisMonth = now > target && !(isSameDay && now.getHours() < 11);
  if (isPastThisMonth) {
    target = firstFridayOf(now.getFullYear(), now.getMonth() + 1);
  }
  const formatted = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(target);
  const todayTag = (target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth() && target.getDate() === now.getDate()) ? ' (Hari Ini)' : '';
  return `${formatted}${todayTag} · 09.00–11.00 WIB`;
}

// Mengambil ringkasan kinerja agregat publik tanpa data pribadi nasabah.
async function loadPublicOverview() {
  if (!supabase || state.publicOverviewLoaded) return;
  state.publicOverviewLoaded = true;
  try {
    const { data, error } = await supabase.rpc('public_lentera_overview');
    if (!error && data) {
      state.publicOverview = data;
      if (!token() && state.guestView === 'public') renderPublicLanding();
    }
  } catch {
    // Tetap tampilkan halaman publik dengan fallback informasi umum.
  }
}

// Menampilkan halaman web mobile publik Bank Sampah Lentera tanpa login.
function renderPublicLanding() {
  const overview = state.publicOverview || {};
  const needed = Array.isArray(overview.needed_items) ? overview.needed_items : [];
  const categories = Array.isArray(overview.categories) && overview.categories.length
    ? overview.categories
    : ['KERTAS & KARDUS', 'PLASTIK & BOTOL', 'LOGAM & KALENG', 'MINYAK JELANTAH', 'BELING & KACA', 'ELEKTRONIK'];

  const neededSection = needed.length ? `
    <div style="margin-top:14px;">
      <div class="section-heading compact">
        <div><p class="eyebrow">SEDANG DIBUTUHKAN</p><h3 style="margin:3px 0 0;font-size:15px;">Barang Prioritas Saat Ini</h3></div>
        <span class="badge badge-orange">${needed.length} jenis</span>
      </div>
      <div class="needed-grid">
        ${needed.slice(0, 4).map(item => `
          <article class="needed-card">
            <div class="needed-card-top"><span class="badge badge-orange">🔥 Dibutuhkan</span><span class="code">${safe(item.category || 'Umum')}</span></div>
            <h3>${safe(item.name)}</h3>
            <div class="needed-price">${idr(item.price_per_kg)} <small style="font-weight:500;color:var(--muted)">/ ${item.unit === 'unit' ? 'unit' : 'kg'}</small></div>
            ${item.needed_note ? `<p class="needed-note">${safe(item.needed_note)}</p>` : ''}
          </article>
        `).join('')}
      </div>
    </div>
  ` : '';

  app.innerHTML = fillTemplate(publikTemplate, {
    NEXT_SCHEDULE: safe(getNextFirstFridaySchedule()),
    CUSTOMER_COUNT: num(overview.customer_count ?? 0),
    TOTAL_WEIGHT: num(overview.total_weight ?? 0),
    WEIGHING_COUNT: num(overview.weighing_count ?? 0),
    ITEM_COUNT: num(overview.active_item_count || 61),
    NEEDED_SECTION: neededSection,
    CATEGORY_PILLS: categories.map(cat => `<span class="pub-cat-pill">${safe(cat)}</span>`).join('')
  });

  app.querySelectorAll('[data-open-auth]').forEach(btn => btn.addEventListener('click', () => {
    state.guestView = 'auth';
    state.authTab = btn.dataset.openAuth || 'login';
    state.notice = '';
    renderLogin();
  }));

  if (supabase && !state.publicOverviewLoaded) loadPublicOverview();
}

// Menampilkan halaman login & tab aktivasi akun masyarakat.
function renderLogin() {
  const check = state.claimCheck;
  let eligibilityHtml = '';
  if (check) {
    if (!check.found) {
      eligibilityHtml = `<div class="eligibility-box is-locked"><b>Data nasabah belum ditemukan</b><p class="eligibility-desc">Pastikan Kode Nasabah (misal <code>NSB-0001</code>) atau No. HP sudah pernah didaftarkan oleh petugas Bank Sampah Lentera.</p></div>`;
    } else if (check.has_account) {
      eligibilityHtml = `<div class="eligibility-box is-ready"><div class="eligibility-head"><b>${safe(check.masked_name)} (${safe(check.code)})</b><span class="badge">Akun Aktif</span></div><p class="eligibility-desc">Nasabah ini sudah memiliki akun masyarakat (${check.weighing_count}x setor). Silakan masuk lewat tab <b>Masuk Akun</b>.</p></div>`;
    } else if (!check.eligible) {
      const done = Math.min(3, Number(check.weighing_count || 0));
      const remaining = Math.max(0, 3 - done);
      eligibilityHtml = `<div class="eligibility-box is-locked"><div class="eligibility-head"><b>${safe(check.masked_name)} (${safe(check.code)})</b><span class="badge badge-orange">${done}/3x Setor</span></div><div class="eligibility-steps">${[1, 2, 3].map(n => `<div class="eligibility-step ${n <= done ? 'done' : ''}"></div>`).join('')}</div><p class="eligibility-desc">Baru menabung/jual sampah <b>${done} kali</b>. Lakukan <b>${remaining} kali</b> penimbangan lagi di Lentera untuk membuka akun Masyarakat.</p></div>`;
    } else {
      eligibilityHtml = `<div class="eligibility-box is-ready"><div class="eligibility-head"><b>${safe(check.masked_name)} (${safe(check.code)})</b><span class="badge">${check.weighing_count}x Setor · Memenuhi Syarat</span></div><div class="eligibility-steps"><div class="eligibility-step done"></div><div class="eligibility-step done"></div><div class="eligibility-step done"></div></div><p class="eligibility-desc">Selamat! Anda sudah memenuhi syarat 3x menabung sampah. Lengkapi email dan kata sandi untuk mengaktifkan akun Masyarakat.</p><form id="claim-register-form"><label>Alamat email<input name="email" type="email" required placeholder="nama@email.com"></label><label>Buat kata sandi<input name="password" type="password" minlength="8" required placeholder="Minimal 8 karakter"></label><button class="button primary full" type="submit">Aktifkan Akun Masyarakat</button></form></div>`;
    }
  }

  app.innerHTML = fillTemplate(loginTemplate, {
    BUTTON_TEXT: state.busy ? 'Sedang masuk…' : 'Masuk',
    ERROR: state.notice ? `<p class="notice error">${safe(state.notice)}</p>` : '',
    LOGIN_TAB_ACTIVE: state.authTab === 'login' ? 'is-active' : '',
    CLAIM_TAB_ACTIVE: state.authTab === 'claim' ? 'is-active' : '',
    LOGIN_HIDDEN: state.authTab === 'login' ? '' : 'hidden',
    CLAIM_HIDDEN: state.authTab === 'claim' ? '' : 'hidden',
    CLAIM_IDENTIFIER: safe(state.claimIdentifier),
    ELIGIBILITY_RESULT: eligibilityHtml
  });

  document.querySelector('#back-to-public')?.addEventListener('click', () => {
    state.guestView = 'public';
    state.notice = '';
    renderPublicLanding();
  });

  app.querySelectorAll('[data-auth-tab]').forEach(tab => tab.addEventListener('click', () => {
    state.authTab = tab.dataset.authTab;
    state.notice = '';
    renderLogin();
  }));

  document.querySelector('#login-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const button = form.querySelector('button');
    state.busy = true;
    state.notice = '';
    button.disabled = true;
    button.textContent = 'Sedang masuk…';
    try {
      await login(data.get('email'), data.get('password'));
      state.page = 'dashboard';
      render();
    } catch (error) {
      state.notice = pesanGalat(error);
      renderLogin();
    } finally {
      state.busy = false;
    }
  });

  document.querySelector('#check-eligibility-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!supabase) return alert('Pengaturan Supabase belum diisi di .env.');
    const formData = new FormData(event.currentTarget);
    const identifier = String(formData.get('identifier') || '').trim();
    const button = event.currentTarget.querySelector('button');
    state.claimIdentifier = identifier;
    button.disabled = true;
    button.textContent = 'Memeriksa…';
    try {
      const { data, error } = await supabase.rpc('check_masyarakat_eligibility', { p_identifier: identifier });
      if (error) throw error;
      state.claimCheck = data;
      renderLogin();
    } catch (error) {
      alert(pesanGalat(error));
      button.disabled = false;
      button.textContent = 'Cek Syarat 3x Nabung Sampah';
    }
  });

  document.querySelector('#claim-register-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = String(formData.get('email') || '').trim();
    const password = String(formData.get('password') || '');
    const button = form.querySelector('button');
    button.disabled = true;
    button.textContent = 'Mengaktifkan akun…';
    try {
      const { data: signup, error: signupError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { customer_identifier: state.claimIdentifier } }
      });
      if (signupError) throw signupError;
      if (!signup.user || (signup.user.identities && signup.user.identities.length === 0)) {
        throw new Error('Email tersebut sudah terdaftar. Gunakan email lain atau masuk lewat tab Masuk Akun.');
      }
      if (signup.session) {
        const { error: claimError } = await supabase.rpc('claim_masyarakat_account', { p_identifier: state.claimIdentifier });
        if (claimError) throw claimError;
        localStorage.setItem('lentera-session', signup.session.access_token);
        localStorage.setItem('lentera-user', JSON.stringify(signup.user));
        await loadData();
        state.page = 'dashboard';
        state.notice = 'Akun Masyarakat berhasil diaktifkan!';
        render();
      } else {
        state.authTab = 'login';
        state.claimCheck = null;
        state.notice = 'Pendaftaran berhasil. Silakan konfirmasi email Anda terlebih dahulu, lalu masuk menggunakan email dan kata sandi tersebut.';
        renderLogin();
      }
    } catch (error) {
      alert(pesanGalat(error));
      button.disabled = false;
      button.textContent = 'Aktifkan Akun Masyarakat';
    }
  });
}

// Menampilkan halaman publik (default tanpa login) atau layar masuk/daftar sesuai state.
function renderGuestView() {
  if (state.guestView === 'auth') return renderLogin();
  return renderPublicLanding();
}

// Menampilkan shell navigasi utama (Web Mobile untuk HP/Tab di semua peran & selalu Web Mobile untuk Masyarakat).
function render() {
  if (!token()) return renderGuestView();
  const user = JSON.parse(localStorage.getItem('lentera-user') || '{}');
  const role = state.profile?.role;
  const isMasyarakat = isCustomerRole(role);
  const nav = isMasyarakat ? masyarakatMenu : role === 'admin' ? adminMenu : pengurusMenu;
  if (!nav.some(([key]) => key === state.page)) state.page = 'dashboard';

  const pendingSubmissions = state.submissions.filter(s => s.status === 'pending').length;
  const menuTemplate = isMasyarakat ? masyarakatMenuTemplate : role === 'admin' ? adminMenuTemplate : pengurusMenuTemplate;
  const navLinksHtml = nav.map(([key, label]) => {
    const badge = key === 'kelayakan' && !isMasyarakat && pendingSubmissions ? `<span class="nav-pill">${pendingSubmissions}</span>` : '';
    return `<button class="nav-link ${state.page === key ? 'active' : ''}" data-page="${key}"><span>${NAV_ICONS[key] || '•'}</span>${safe(label)}${badge}</button>`;
  }).join('');
  const navHtml = fillTemplate(menuTemplate, { LINKS: navLinksHtml });
  const roleLabels = { admin: 'Administrator', petugas: 'Petugas', masyarakat: 'Masyarakat', nasabah: 'Masyarakat' };
  const displayName = state.profile?.full_name || user.email || 'Pengguna';

  // Bottom nav bar (4 tab utama untuk Masyarakat; 3 tab utama + Menu Lainnya untuk Admin & Petugas).
  const bottomTabs = isMasyarakat
    ? nav
    : [
        ['dashboard', 'Ringkasan'],
        ['penimbangan', 'Timbang'],
        ['kelayakan', 'Kelayakan']
      ];
  const bottomNavHtml = `
    <nav class="bottom-nav" aria-label="Navigasi bawah mobile">
      ${bottomTabs.map(([key, label]) => {
        const badge = key === 'kelayakan' && !isMasyarakat && pendingSubmissions ? `<span class="bnav-dot">${pendingSubmissions}</span>` : '';
        return `<button class="bnav-btn ${state.page === key ? 'is-active' : ''}" data-page="${key}"><span class="bnav-icon">${NAV_ICONS[key] || '•'}${badge}</span><span class="bnav-label">${safe(label)}</span></button>`;
      }).join('')}
      ${isMasyarakat ? '' : `<button class="bnav-btn ${state.mobileSheetOpen ? 'is-active' : ''}" id="open-mobile-sheet"><span class="bnav-icon">☰</span><span class="bnav-label">Menu</span></button>`}
    </nav>
  `;

  // Sheet menu lengkap saat tombol "Menu" pada bottom bar ditekan di HP/Tab.
  const mobileSheetHtml = !isMasyarakat && state.mobileSheetOpen ? `
    <div class="sheet-backdrop" id="sheet-backdrop">
      <section class="mobile-sheet" aria-label="Semua menu">
        <div class="sheet-handle"></div>
        <div class="sheet-profile">
          <span class="avatar">${safe(displayName.slice(0, 1).toUpperCase())}</span>
          <div><b>${safe(displayName)}</b><small>${safe(roleLabels[role] || 'Pengguna')} · ${safe(user.email || '')}</small></div>
        </div>
        <div class="sheet-grid">
          ${nav.map(([key, label]) => {
            const badge = key === 'kelayakan' && pendingSubmissions ? ` (${pendingSubmissions})` : '';
            return `<button class="sheet-item ${state.page === key ? 'is-active' : ''}" data-page="${key}"><span>${NAV_ICONS[key] || '•'}</span><b>${safe(label)}${badge}</b></button>`;
          }).join('')}
        </div>
        <button id="mobile-logout" class="button danger full">Keluar Akun</button>
      </section>
    </div>
  ` : '';

  app.innerHTML = `
    <div class="app-shell ${isMasyarakat ? 'is-masyarakat-shell' : 'is-staff-shell'}">
      <aside class="sidebar ${state.sidebarOpen ? 'is-open' : 'is-closed'}">
        <a class="brand" href="#dashboard"><span class="brand-mark">♻</span><span><b>Bank Sampah</b><small>Lentera</small></span></a>
        <p class="nav-label">MENU ${role === 'admin' ? 'ADMIN' : isMasyarakat ? 'MASYARAKAT' : 'PENGURUS'}</p>
        ${navHtml}
        <div class="sidebar-bottom">
          <div class="profile">
            <span class="avatar">${safe(displayName.slice(0, 1).toUpperCase())}</span>
            <span><b>${safe(displayName)}</b><small>${safe(roleLabels[role] || 'Pengguna')}</small></span>
          </div>
          <button id="logout" class="nav-link"><span>🚪</span>Keluar</button>
        </div>
      </aside>
      <main class="main ${state.sidebarOpen ? '' : 'sidebar-closed'}">
        <header class="topbar">
          <div class="topbar-title">
            ${isMasyarakat ? `<span class="brand-mark mobile-brand">♻</span>` : `<button id="menu-toggle" class="menu-toggle" aria-label="Buka atau tutup menu" aria-expanded="${state.sidebarOpen}">☰</button>`}
            <div>
              <span class="eyebrow">BANK SAMPAH LENTERA · ${safe((roleLabels[role] || 'PENGGUNA').toUpperCase())}</span>
              <h1>${safe(nav.find(entry => entry[0] === state.page)?.[1] || 'Ringkasan')}</h1>
            </div>
          </div>
          <div class="topbar-actions">
            <div class="top-date">${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date())}</div>
            ${isMasyarakat ? `<button id="mobile-top-logout" class="button secondary compact-btn">Keluar</button>` : `<button class="button secondary print-action" data-print>Cetak</button>`}
          </div>
        </header>
        <section class="content">${pageContent()}</section>
      </main>
      ${bottomNavHtml}
      ${mobileSheetHtml}
      <div id="toast" class="toast ${state.notice ? 'show' : ''}">${safe(state.notice)}</div>
    </div>
  `;

  document.querySelector('#menu-toggle')?.addEventListener('click', () => {
    if (window.innerWidth <= 1100) {
      state.mobileSheetOpen = !state.mobileSheetOpen;
    } else {
      state.sidebarOpen = !state.sidebarOpen;
    }
    render();
  });
  document.querySelector('#open-mobile-sheet')?.addEventListener('click', () => {
    state.mobileSheetOpen = !state.mobileSheetOpen;
    render();
  });
  document.querySelector('#sheet-backdrop')?.addEventListener('click', event => {
    if (event.target.id === 'sheet-backdrop') {
      state.mobileSheetOpen = false;
      render();
    }
  });
  app.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', async () => {
    state.page = button.dataset.page;
    state.notice = '';
    state.mobileSheetOpen = false;
    if (state.page === 'pengguna') {
      try { state.users = await api('/pengguna'); } catch (error) { state.notice = pesanGalat(error); }
    }
    if (state.page === 'kelayakan') {
      try { state.submissions = await api('/kelayakan'); } catch (error) { state.notice = pesanGalat(error); }
    }
    render();
  }));

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('lentera-session');
    localStorage.removeItem('lentera-user');
    state.profile = null;
    state.mobileSheetOpen = false;
    state.guestView = 'public';
    renderPublicLanding();
  };
  document.querySelector('#logout')?.addEventListener('click', handleLogout);
  document.querySelector('#mobile-logout')?.addEventListener('click', handleLogout);
  document.querySelector('#mobile-top-logout')?.addEventListener('click', handleLogout);
  bindPageActions();
}

// Membentuk konten halaman sesuai fitur pengelolaan yang dipilih.
function pageContent() {
  if (state.page === 'pengguna') return usersPage();
  if (state.page === 'dashboard') return dashboardPage();
  if (state.page === 'nasabah') return customersPage();
  if (state.page === 'barang') return itemsPage();
  if (state.page === 'harga') return hargaPage();
  if (state.page === 'kelayakan') return kelayakanPage();
  if (state.page === 'penimbangan') return weighingPage();
  if (state.page === 'penarikan') return withdrawalPage();
  if (state.page === 'transaksi') return transactionsPage();
  if (state.page === 'laporan') return reportPage();
  return dashboardPage();
}

// Menampilkan daftar akun aktor (Admin, Petugas, Masyarakat) dengan tampilan mobile card & tabel cetak.
function usersPage() {
  const roleLabels = { admin: 'Admin', petugas: 'Petugas', masyarakat: 'Masyarakat', nasabah: 'Masyarakat' };
  const filters = [['all', 'Semua'], ['admin', 'Admin'], ['petugas', 'Petugas'], ['masyarakat', 'Masyarakat']];
  const filtered = state.users.filter(account => {
    if (state.userRoleFilter === 'all') return true;
    if (state.userRoleFilter === 'masyarakat') return isCustomerRole(account.role);
    return account.role === state.userRoleFilter;
  });
  const chips = filters.map(([key, label]) => `<button type="button" class="chip ${state.userRoleFilter === key ? 'is-active' : ''}" data-user-filter="${key}">${label}</button>`).join('');
  const rows = filtered.map(account => `<tr><td><b>${safe(account.full_name)}</b></td><td>${safe(account.email || account.id)}</td><td><span class="badge ${isCustomerRole(account.role) ? 'badge-blue' : ''}">${roleLabels[account.role] || safe(account.role)}</span></td><td>${account.customers ? `${safe(account.customers.code)} · ${safe(account.customers.name)}` : '—'}</td><td>${formatDate(account.created_at)}</td></tr>`).join('') || emptyRow(5, 'Belum ada akun pada filter ini.');
  const cards = filtered.map(account => `
    <article class="m-card">
      <div class="m-card-head">
        <div>
          <b>${safe(account.full_name)}</b>
          <small class="muted">${safe(account.email || account.id)}</small>
        </div>
        <span class="badge ${isCustomerRole(account.role) ? 'badge-blue' : ''}">${roleLabels[account.role] || safe(account.role)}</span>
      </div>
      <div class="m-card-meta">
        <span>${account.customers ? `Nasabah: ${safe(account.customers.code)} · ${safe(account.customers.name)}` : 'Akun Pengelola'}</span>
        <span>${formatDate(account.created_at)}</span>
      </div>
    </article>
  `).join('') || `<div class="empty-card">Belum ada akun pada filter ini.</div>`;

  return fillTemplate(usersTemplate, {
    DESCRIPTION: 'Kelola akun login Admin, Petugas, dan Masyarakat (khusus warga yang sudah minimal 3x setor sampah).',
    ROLE_CHIPS: chips,
    CARDS: cards,
    ROWS: rows
  });
}

// Menyusun statistik dan aktivitas terkini (portal web mobile khusus untuk Masyarakat).
function dashboardPage() {
  const stats = state.stats;
  const isCustomer = isCustomerRole(state.profile?.role);
  if (isCustomer) {
    const customer = state.customers[0] || {};
    const weighings = state.transactions.filter(t => t.type === 'weighing');
    const neededItems = state.items.filter(item => item.active !== false && item.is_needed);
    const pendingPhotoCount = state.submissions.filter(s => s.status === 'pending').length;
    return `
      <div class="m-portal-home">
        <section class="m-hero-card">
          <div class="m-hero-top">
            <div>
              <span class="m-hero-eyebrow">SALDO TABUNGAN SAYA</span>
              <div class="m-hero-balance">${idr(customer.balance ?? stats.total_balance)}</div>
              <div class="m-hero-sub">${safe(customer.name || state.profile?.full_name)} · <span class="code" style="color:#d6f5e3">${safe(customer.code || 'Masyarakat')}</span></div>
            </div>
            <span class="m-hero-chip">✓ Akun Masyarakat</span>
          </div>
          <div class="m-hero-stats">
            <div class="m-hero-stat"><span>Setor Sampah</span><strong>${num(weighings.length)}x</strong></div>
            <div class="m-hero-stat"><span>Total Berat</span><strong>${num(stats.total_weight)} kg</strong></div>
            <div class="m-hero-stat"><span>Total Nilai</span><strong>${idr(stats.total_deposit)}</strong></div>
          </div>
        </section>

        <section class="m-quick-actions">
          <button class="m-quick-btn" data-goto="harga">
            <span class="m-quick-icon orange">🔥</span>
            <span><b>Harga & Butuh</b><small>${neededItems.length} barang dibutuhkan</small></span>
          </button>
          <button class="m-quick-btn" data-goto="kelayakan">
            <span class="m-quick-icon green">📸</span>
            <span><b>Foto Kelayakan</b><small>${pendingPhotoCount ? `${pendingPhotoCount} menunggu cek` : 'Foto barang dijual'}</small></span>
          </button>
        </section>

        ${neededItems.length ? `
          <div class="section-heading compact">
            <div><p class="eyebrow">SEDANG DIBUTUHKAN</p><h2>Prioritas Setor Lentera</h2></div>
            <button class="button secondary compact-btn" data-goto="harga">Lihat semua</button>
          </div>
          <div class="needed-grid" style="margin-bottom:18px;">
            ${neededItems.slice(0, 3).map(item => `
              <article class="needed-card">
                <div class="needed-card-top"><span class="badge badge-orange">🔥 Dibutuhkan</span><span class="code">${safe(item.category || 'Umum')}</span></div>
                <h3>${safe(item.name)}</h3>
                <div class="needed-price">${idr(item.price_per_kg)} <small style="font-weight:500;color:var(--muted)">/ ${item.unit === 'unit' ? 'unit' : 'kg'}</small></div>
                ${item.needed_note ? `<p class="needed-note">${safe(item.needed_note)}</p>` : ''}
                <button class="button primary full" data-sell-item="${safe(item.id)}">📸 Foto & Cek Kelayakan</button>
              </article>
            `).join('')}
          </div>
        ` : ''}

        <div class="section-heading compact">
          <div><p class="eyebrow">AKTIVITAS TERBARU</p><h2>Riwayat Transaksi Saya</h2></div>
          <button class="button secondary compact-btn" data-goto="transaksi">Semua</button>
        </div>
        ${transactionTable(state.transactions.slice(0, 5))}
      </div>
    `;
  }

  const pendingPhotos = state.submissions.filter(s => s.status === 'pending').length;
  return fillTemplate(dashboardTemplate, {
    CUSTOMER_LABEL: 'NASABAH TERDAFTAR',
    CUSTOMER_COUNT: num(stats.customer_count),
    CUSTOMER_NOTE: 'nasabah terdaftar',
    TOTAL_WEIGHT: num(stats.total_weight),
    WEIGHT_NOTE: 'Total semua penimbangan',
    TOTAL_DEPOSIT: idr(stats.total_deposit),
    DEPOSIT_NOTE: 'Total tabungan yang masuk',
    BALANCE_LABEL: 'SALDO NASABAH',
    TOTAL_BALANCE: idr(stats.total_balance),
    BALANCE_NOTE: pendingPhotos ? `${pendingPhotos} foto menunggu cek kelayakan` : 'Saldo yang masih tersimpan',
    ACTIVITY_TITLE: 'Penimbangan terakhir',
    WEIGH_BUTTON: `<div class="button-group">${pendingPhotos ? `<button class="button secondary" data-goto="kelayakan">📸 Cek Foto (${pendingPhotos})</button>` : ''}<button class="button primary" data-goto="penimbangan">＋ Catat penimbangan</button></div>`,
    TRANSACTION_TABLE: transactionTable(state.transactions.slice(0, 8)),
    INFO_TITLE: 'Sesuai formulir penimbangan Lentera',
    INFO_DESCRIPTION: 'Data disimpan per nasabah, jenis barang, berat (kg), harga satuan, dan nilai rupiah. Warga dengan 3x transaksi jual sampah dapat mengaktifkan akun Masyarakat.'
  });
}

// Menampilkan dan mencari data nasabah beserta jumlah setoran (syarat 3x untuk akun masyarakat).
function customersPage() {
  const q = state.search.toLowerCase();
  const isAdmin = state.profile?.role === 'admin';
  const summaryMap = new Map(state.customerSummaries.map(row => [row.customer_id, row]));
  const rows = state.customers.filter(customer => `${customer.name} ${customer.code || ''} ${customer.phone || ''} ${customer.address || ''}`.toLowerCase().includes(q));

  const body = rows.map(customer => {
    const sum = summaryMap.get(customer.id) || { weighing_count: 0, has_account: false };
    const statusBadge = sum.has_account
      ? '<span class="badge badge-blue">Akun Aktif</span>'
      : sum.weighing_count >= 3
        ? '<span class="badge">Siap Akun (≥3x)</span>'
        : `<span class="badge badge-orange">${sum.weighing_count}/3x Setor</span>`;
    const actionBtn = isAdmin && !sum.has_account && sum.weighing_count >= 3
      ? `<td class="no-print"><button class="button secondary" data-create-masyarakat="${safe(customer.id)}">Buat Akun</button></td>`
      : isAdmin ? '<td class="no-print">—</td>' : '';
    return `<tr><td><span class="code">${safe(customer.code || '—')}</span></td><td><b>${safe(customer.name)}</b></td><td>${safe(customer.phone || '—')}</td><td>${safe(customer.address || '—')}</td><td>${sum.weighing_count}x · ${statusBadge}</td><td class="right"><b>${idr(customer.balance)}</b></td>${actionBtn}</tr>`;
  }).join('') || emptyRow(isAdmin ? 7 : 6, 'Nasabah belum terdaftar.');

  const cards = rows.map(customer => {
    const sum = summaryMap.get(customer.id) || { weighing_count: 0, has_account: false };
    const statusBadge = sum.has_account
      ? '<span class="badge badge-blue">✓ Akun Masyarakat Aktif</span>'
      : sum.weighing_count >= 3
        ? '<span class="badge">Layak Akun Masyarakat</span>'
        : `<span class="badge badge-orange">${sum.weighing_count}/3x Setor Sampah</span>`;
    return `
      <article class="m-card">
        <div class="m-card-head">
          <div>
            <span class="code">${safe(customer.code || '—')}</span>
            <b>${safe(customer.name)}</b>
          </div>
          <strong class="m-amount">${idr(customer.balance)}</strong>
        </div>
        <div class="m-card-meta">
          <span>${safe(customer.phone || 'Tanpa telepon')}</span>
          <span>${safe(customer.address || 'Alamat belum diisi')}</span>
        </div>
        <div class="m-card-foot">
          ${statusBadge}
          ${isAdmin && !sum.has_account && sum.weighing_count >= 3 ? `<button class="button secondary compact-btn" data-create-masyarakat="${safe(customer.id)}">＋ Buat Akun</button>` : ''}
        </div>
      </article>
    `;
  }).join('') || `<div class="empty-card">Nasabah belum terdaftar.</div>`;

  return fillTemplate(customersTemplate, {
    SEARCH: safe(state.search),
    COUNT: rows.length,
    ACTION_HEADER: isAdmin ? '<th class="no-print">AKUN</th>' : '',
    CARDS: cards,
    ROWS: body
  });
}

// Menampilkan daftar harga barang & status "Sedang Dibutuhkan" untuk Admin dan Petugas.
function itemsPage() {
  const isAdmin = state.profile?.role === 'admin';
  const q = state.itemSearch.toLowerCase();
  const categories = [...new Set(state.items.map(i => i.category || 'Lainnya'))];
  const filterTabs = [['all', 'Semua'], ['needed', '🔥 Dibutuhkan'], ...categories.map(cat => [cat, cat])];
  const chips = filterTabs.map(([key, label]) => `<button type="button" class="chip ${state.itemFilter === key ? 'is-active' : ''}" data-item-filter="${safe(key)}">${safe(label)}</button>`).join('');

  const filtered = state.items.filter(item => {
    const matchesSearch = `${item.name} ${item.category || ''} ${item.code || ''} ${item.needed_note || ''}`.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (state.itemFilter === 'all') return true;
    if (state.itemFilter === 'needed') return !!item.is_needed;
    return (item.category || 'Lainnya') === state.itemFilter;
  });

  const rows = filtered.map(item => `
    <tr>
      <td>${safe(item.category || 'Lainnya')}</td>
      <td><span class="code">${safe(item.code || '—')}</span></td>
      <td><b>${safe(item.name)}</b>${item.needed_note ? `<br><small class="muted">${safe(item.needed_note)}</small>` : ''}</td>
      <td>${item.unit === 'unit' ? 'Per unit' : 'Kg'}</td>
      <td class="right">${idr(item.price_per_kg)}</td>
      <td>${item.is_needed ? '<span class="badge badge-orange">🔥 Dibutuhkan</span>' : '<span class="muted">Normal</span>'}</td>
      <td><span class="badge">${safe(item.active === false ? 'Nonaktif' : 'Aktif')}</span></td>
      ${isAdmin ? `<td class="no-print"><div class="button-group"><button class="button secondary" data-action="toggle-needed" data-id="${safe(item.id)}">${item.is_needed ? 'Hapus Butuh' : 'Tandai Butuh'}</button><button class="button secondary" data-action="edit-item" data-id="${safe(item.id)}">Ubah</button><button class="button danger" data-action="delete-item" data-id="${safe(item.id)}">Hapus</button></div></td>` : ''}
    </tr>
  `).join('') || emptyRow(isAdmin ? 8 : 7, 'Tidak ada barang yang cocok.');

  const cards = filtered.map(item => `
    <article class="m-card">
      <div class="m-card-head">
        <div>
          <span class="code">${safe(item.category || 'Lainnya')} · ${safe(item.code || '—')}</span>
          <b>${safe(item.name)}</b>
        </div>
        <strong class="m-amount">${idr(item.price_per_kg)}<small>/${item.unit === 'unit' ? 'unit' : 'kg'}</small></strong>
      </div>
      ${item.needed_note ? `<p class="needed-note">Catatan: ${safe(item.needed_note)}</p>` : ''}
      <div class="m-card-foot">
        <div class="button-group">
          ${item.is_needed ? '<span class="badge badge-orange">🔥 Sedang Dibutuhkan</span>' : ''}
          <span class="badge">${safe(item.active === false ? 'Nonaktif' : 'Aktif')}</span>
        </div>
        ${isAdmin ? `<div class="button-group"><button class="button secondary compact-btn" data-action="toggle-needed" data-id="${safe(item.id)}">${item.is_needed ? 'Batal Butuh' : '🔥 Butuh'}</button><button class="button secondary compact-btn" data-action="edit-item" data-id="${safe(item.id)}">Ubah</button><button class="button danger compact-btn" data-action="delete-item" data-id="${safe(item.id)}">Hapus</button></div>` : ''}
      </div>
    </article>
  `).join('') || `<div class="empty-card">Tidak ada barang yang cocok.</div>`;

  return fillTemplate(itemsTemplate, {
    ADD_BUTTON: isAdmin ? '<button class="button primary" data-action="add-item">＋ Tambah barang</button>' : '',
    ACTION_HEADER: isAdmin ? '<th class="no-print">AKSI</th>' : '',
    SEARCH: safe(state.itemSearch),
    FILTER_CHIPS: chips,
    CARDS: cards,
    ROWS: rows
  });
}

// Menu Harga Barang & Barang yang Sedang Dibutuhkan khusus peran Masyarakat.
function hargaPage() {
  const activeItems = state.items.filter(item => item.active !== false);
  const neededItems = activeItems.filter(item => item.is_needed);
  const q = state.itemSearch.toLowerCase();
  const categories = [...new Set(activeItems.map(i => i.category || 'Lainnya'))];
  const filterTabs = [['all', 'Semua'], ['needed', '🔥 Dibutuhkan'], ...categories.map(cat => [cat, cat])];

  const filtered = activeItems.filter(item => {
    const matchesSearch = `${item.name} ${item.category || ''} ${item.code || ''} ${item.needed_note || ''}`.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (state.itemFilter === 'all') return true;
    if (state.itemFilter === 'needed') return !!item.is_needed;
    return (item.category || 'Lainnya') === state.itemFilter;
  });

  const neededCards = neededItems.map(item => `
    <article class="needed-card">
      <div class="needed-card-top">
        <span class="badge badge-orange">🔥 Dibutuhkan</span>
        <span class="code">${safe(item.category || 'Umum')}</span>
      </div>
      <h3>${safe(item.name)}</h3>
      <div class="needed-price">${idr(item.price_per_kg)} <small style="font-weight:500;color:var(--muted)">/ ${item.unit === 'unit' ? 'unit' : 'kg'}</small></div>
      ${item.needed_note ? `<p class="needed-note">${safe(item.needed_note)}</p>` : ''}
      <button class="button primary full" data-sell-item="${safe(item.id)}">📸 Foto & Cek Kelayakan</button>
    </article>
  `).join('') || `<div class="empty-card">Belum ada barang yang ditandai prioritas dibutuhkan saat ini. Lihat semua daftar harga di bawah.</div>`;

  const catalogCards = filtered.map(item => `
    <article class="m-card">
      <div class="m-card-head">
        <div>
          <span class="code">${safe(item.category || 'Umum')} · ${safe(item.code || '—')}</span>
          <b>${safe(item.name)}</b>
        </div>
        <strong class="m-amount">${idr(item.price_per_kg)}<small>/${item.unit === 'unit' ? 'unit' : 'kg'}</small></strong>
      </div>
      ${item.needed_note ? `<p class="needed-note">${safe(item.needed_note)}</p>` : ''}
      <div class="m-card-foot">
        ${item.is_needed ? '<span class="badge badge-orange">🔥 Sedang Dibutuhkan</span>' : '<span class="badge">Diterima</span>'}
        <button class="button secondary compact-btn" data-sell-item="${safe(item.id)}">📸 Cek Foto</button>
      </div>
    </article>
  `).join('') || `<div class="empty-card">Jenis barang tidak ditemukan.</div>`;

  return fillTemplate(hargaTemplate, {
    NEEDED_COUNT: neededItems.length,
    NEEDED_CARDS: neededCards,
    CATALOG_COUNT: filtered.length,
    SEARCH: safe(state.itemSearch),
    CATEGORY_CHIPS: filterTabs.map(([key, label]) => `<button type="button" class="chip ${state.itemFilter === key ? 'is-active' : ''}" data-item-filter="${safe(key)}">${safe(label)}</button>`).join(''),
    CATALOG_CARDS: catalogCards
  });
}

// Halaman Foto Produk & Penentuan Kelayakan (untuk Masyarakat mengirim foto, dan Petugas/Admin menilai).
function kelayakanPage() {
  const isMasyarakat = isCustomerRole(state.profile?.role);
  if (isMasyarakat) {
    const draft = state.draftSubmission;
    const preCheck = evaluatePreCheck(draft, state.items);
    const activeItems = state.items.filter(item => item.active !== false);
    const itemOptions = activeItems.map(item => `<option value="${safe(item.id)}" ${item.id === draft.itemId ? 'selected' : ''}>${item.is_needed ? '🔥 ' : ''}${safe(item.category ? `${item.category} - ` : '')}${safe(item.name)} (${idr(item.price_per_kg)}/${item.unit === 'unit' ? 'unit' : 'kg'})</option>`).join('');

    const mySubmissionsHtml = state.submissions.map(sub => renderSubmissionCard(sub, false)).join('') || `<div class="empty-card">Belum ada foto barang yang dikirim. Ambil foto barang Anda di atas untuk cek kelayakan!</div>`;

    return fillTemplate(kelayakanTemplate, {
      CONTENT: `
        <form id="submission-form" class="photo-studio">
          <div class="section-heading compact">
            <div>
              <p class="eyebrow">CEK KELAYAKAN PRODUK</p>
              <h2>Foto Barang yang Ingin Dijual</h2>
            </div>
          </div>
          <p class="muted" style="font-size:12px;margin:0 0 10px;line-height:1.5;">Ambil foto produk dengan kamera HP atau pilih dari galeri untuk mengecek kelayakan awal dan mengirimkannya ke petugas Bank Sampah Lentera.</p>

          <div class="photo-dropzone">
            ${draft.photoDataUrl ? `<img class="photo-preview-img" src="${safe(draft.photoDataUrl)}" alt="Preview foto barang">` : `<p class="muted" style="margin:6px 0 14px;font-size:12px;">Belum ada foto dipilih. Pastikan barang terlihat jelas dan terang.</p>`}
            <div class="photo-actions">
              <label class="photo-btn-label primary">📷 Ambil Foto (Kamera)<input class="sr-file-input" id="photo-camera-input" type="file" accept="image/*" capture="environment"></label>
              <label class="photo-btn-label secondary">🖼️ Pilih dari Galeri<input class="sr-file-input" id="photo-gallery-input" type="file" accept="image/*"></label>
            </div>
          </div>

          <label>Jenis barang (opsional bila belum yakin)
            <select id="submission-item-select" name="item_id">
              <option value="">Belum yakin / Cek oleh petugas</option>
              ${itemOptions}
            </select>
          </label>

          <label>Perkiraan berat (kg) atau jumlah (unit)
            <input id="submission-weight-input" name="estimated_weight" type="number" min="0.1" step="0.1" value="${safe(draft.estimatedWeight)}" placeholder="Contoh: 2.5">
          </label>

          <p style="font-size:11px;font-weight:700;color:#4f5e55;margin:10px 0 4px;">Kondisi fisik barang saat ini:</p>
          <div class="condition-grid">
            <label class="condition-pill"><input type="checkbox" data-flag="clean" ${draft.flags.clean ? 'checked' : ''}> Bersih / bebas sisa makanan</label>
            <label class="condition-pill"><input type="checkbox" data-flag="dry" ${draft.flags.dry ? 'checked' : ''}> Kering / tidak basah</label>
            <label class="condition-pill"><input type="checkbox" data-flag="sorted" ${draft.flags.sorted ? 'checked' : ''}> Sudah dipilah per jenis</label>
            <label class="condition-pill"><input type="checkbox" data-flag="intact" ${draft.flags.intact ? 'checked' : ''}> Masih utuh / lengkap</label>
          </div>

          <label>Catatan tambahan (opsional)
            <textarea id="submission-notes-input" name="condition_notes" rows="2" placeholder="Contoh: Kardus sudah dilipat rapi, 1 karung penuh.">${safe(draft.notes)}</textarea>
          </label>

          <div class="precheck-card ${preCheck.tone === 'warn' ? 'warn' : ''}">
            <b>Pra-Kelayakan: ${safe(preCheck.title)}</b>
            <p>${safe(preCheck.summary)}</p>
            ${preCheck.estimatedValue > 0 ? `<p style="margin-top:6px;font-weight:700;color:var(--green);">Perkiraan nilai: ${idr(preCheck.estimatedValue)}</p>` : ''}
          </div>

          <button class="button primary full" type="submit" ${draft.photoDataUrl ? '' : 'disabled'}>Kirim Foto untuk Penentuan Kelayakan</button>
        </form>

        <div class="section-heading compact">
          <div><p class="eyebrow">STATUS PENILAIAN</p><h2>Riwayat Cek Foto Saya</h2></div>
          <span class="muted">${state.submissions.length} kiriman</span>
        </div>
        <div class="m-card-list">${mySubmissionsHtml}</div>
      `
    });
  }

  // Tampilan Petugas & Admin untuk memeriksa foto produk dan menentukan kelayakan barang.
  const filters = [['pending', 'Menunggu'], ['layak', 'Layak'], ['layak_bersyarat', 'Bersyarat'], ['tidak_layak', 'Tidak Layak'], ['all', 'Semua']];
  const filtered = state.submissions.filter(sub => state.submissionFilter === 'all' || sub.status === state.submissionFilter);
  const cards = filtered.map(sub => renderSubmissionCard(sub, true)).join('') || `<div class="empty-card">Tidak ada pengajuan foto barang pada status ini.</div>`;

  return fillTemplate(kelayakanTemplate, {
    CONTENT: `
      <div class="section-heading compact">
        <div>
          <p class="eyebrow">VERIFIKASI PETUGAS</p>
          <h2>Penentuan Kelayakan Foto Barang</h2>
        </div>
        <span class="muted">${filtered.length} kiriman</span>
      </div>
      <div class="toolbar mobile-toolbar">
        <div class="chip-row" role="tablist">${filters.map(([key, label]) => `<button type="button" class="chip ${state.submissionFilter === key ? 'is-active' : ''}" data-sub-filter="${key}">${label}</button>`).join('')}</div>
      </div>
      <div class="m-card-list">${cards}</div>
    `
  });
}

// Merender satu kartu pengajuan foto kelayakan untuk Masyarakat maupun Petugas/Admin.
function renderSubmissionCard(sub, isStaffView) {
  const statusMap = {
    pending: { label: 'Menunggu Petugas', cls: 'badge-orange' },
    layak: { label: '✓ Layak Dijual', cls: '' },
    layak_bersyarat: { label: '⚠ Layak Bersyarat', cls: 'badge-blue' },
    tidak_layak: { label: '✕ Tidak Layak', cls: 'badge-red' }
  };
  const st = statusMap[sub.status] || statusMap.pending;
  const flags = sub.condition_flags || {};
  const flagLabels = [
    flags.clean ? 'Bersih' : 'Kotor',
    flags.dry ? 'Kering' : 'Basah',
    flags.sorted ? 'Terpilah' : 'Campur',
    flags.intact ? 'Utuh' : ''
  ].filter(Boolean);

  const unitLabel = sub.waste_items?.unit === 'unit' ? 'unit' : 'kg';
  const customerInfo = sub.customers ? `${safe(sub.customers.code)} · ${safe(sub.customers.name)}` : '';
  const priceText = sub.assessed_price ? idr(sub.assessed_price) : sub.waste_items?.price_per_kg ? `${idr(sub.waste_items.price_per_kg)}/${unitLabel}` : '';

  return `
    <article class="submission-card">
      <div class="submission-main">
        <img class="submission-thumb" src="${safe(sub.photo_url)}" alt="${safe(sub.item_name)}" data-zoom-photo="${safe(sub.photo_url)}">
        <div class="submission-meta">
          <div class="m-card-head">
            <h3>${safe(sub.item_name)}</h3>
            <span class="badge ${st.cls}">${st.label}</span>
          </div>
          ${isStaffView && customerInfo ? `<p><b>${customerInfo}</b></p>` : ''}
          <p>${sub.estimated_weight ? `Perkiraan: ${num(sub.estimated_weight)} ${unitLabel}` : 'Berat/jumlah belum diisi'}${priceText ? ` · ${sub.assessed_price ? 'Taksiran: ' : 'Harga acuan: '}<b>${priceText}</b>` : ''}</p>
          <p class="muted">${formatDate(sub.created_at)}</p>
          <div class="submission-flags">${flagLabels.map(label => `<span class="flag-tag">${safe(label)}</span>`).join('')}</div>
        </div>
      </div>
      ${sub.condition_notes ? `<p style="margin:0;font-size:11px;color:#4f5e55;">Catatan warga: ${safe(sub.condition_notes)}</p>` : ''}
      ${sub.staff_notes ? `<div class="staff-review-note"><b>Hasil Petugas:</b> ${safe(sub.staff_notes)}</div>` : ''}
      <div class="m-card-foot">
        <span class="muted" style="font-size:10px;">Pra-cek: ${safe(sub.pre_check_summary || sub.pre_check_status)}</span>
        <div class="button-group">
          ${isStaffView ? `<button class="button primary compact-btn" data-review-submission="${safe(sub.id)}">${sub.status === 'pending' ? 'Tentukan Kelayakan' : 'Ubah Penilaian'}</button>` : ''}
          ${!isStaffView && sub.status === 'pending' ? `<button class="button danger compact-btn" data-delete-submission="${safe(sub.id)}">Batalkan</button>` : ''}
        </div>
      </div>
    </article>
  `;
}

// Menyiapkan pilihan nasabah dan baris barang pada template formulir timbang.
function weighingPage() {
  const customers = state.customers.map(customer => `<option value="${safe(customer.id)}">${safe(customer.code || '')} · ${safe(customer.name)}</option>`).join('');
  return fillTemplate(weighingTemplate, { CUSTOMERS: customers, DATE: state.date, WEIGHT_ROW: weightRow() });
}

// Satu baris input barang dengan harga yang otomatis mengikuti daftar harga aktif.
function weightRow(selected = '') {
  return `<tr class="weight-row"><td><select class="item-choice" required><option value="">Pilih barang</option>${state.items.filter(item => item.active !== false).map(item => `<option value="${safe(item.id)}" ${item.id === selected ? 'selected' : ''}>${safe(item.category ? `${item.category} - ` : '')}${safe(item.name)}</option>`).join('')}</select></td><td class="price-cell">-</td><td><input class="weight-input" type="number" min="0.01" step="0.01" placeholder="0,00" required></td><td class="amount-cell">Rp0</td><td><button class="icon-button remove-row" type="button" aria-label="Hapus baris">x</button></td></tr>`;
}

// Menampilkan riwayat setoran dan penarikan pada halaman transaksi.
function transactionsPage() {
  const isCustomer = isCustomerRole(state.profile?.role);
  return fillTemplate(transactionsTemplate, {
    SUBTITLE: isCustomer ? 'Riwayat penimbangan dan penarikan saldo tabungan Anda.' : 'Riwayat transaksi penimbangan dan perubahan tabungan nasabah.',
    ACTION_BUTTON: isCustomer ? '' : '<button class="button secondary" data-goto="penimbangan">＋ Catat penimbangan</button>',
    TABLE: transactionTable(state.transactions)
  });
}

// Mengisi pilihan nasabah dan tanggal pada template formulir penarikan.
function withdrawalPage() {
  const customers = state.customers.map(customer => `<option value="${safe(customer.id)}">${safe(customer.code || '')} - ${safe(customer.name)} (saldo ${idr(customer.balance)})</option>`).join('');
  return fillTemplate(withdrawalTemplate, { CUSTOMERS: customers, DATE: state.date });
}

// Tabel transaksi untuk desktop/cetak dan kartu transaksi web mobile untuk HP/Tab.
function transactionTable(list) {
  const cards = list.map(trx => `
    <article class="m-card">
      <div class="m-card-head">
        <div>
          <span class="code">${safe(trx.reference || trx.id)}</span>
          <b>${safe(trx.customer_name || '—')}</b>
        </div>
        <strong class="m-amount">${idr(trx.total_amount)}</strong>
      </div>
      <div class="m-card-foot">
        <span class="badge ${trx.type === 'withdrawal' ? 'badge-orange' : ''}">${trx.type === 'withdrawal' ? 'Penarikan' : 'Penimbangan'}</span>
        <span class="muted">${formatDate(trx.date)} · ${trx.type === 'withdrawal' ? 'Tunai' : Number(trx.total_weight) ? `${num(trx.total_weight)} kg` : 'Per unit'}</span>
      </div>
    </article>
  `).join('') || `<div class="empty-card">Belum ada transaksi tercatat.</div>`;

  const table = `<div class="table-wrap desktop-table"><table><thead><tr><th>NO. FORMULIR</th><th>TANGGAL</th><th>NASABAH</th><th>JENIS</th><th class="right">BERAT</th><th class="right">NILAI</th></tr></thead><tbody>${list.map(trx => `<tr><td><span class="code">${safe(trx.reference || trx.id)}</span></td><td>${formatDate(trx.date)}</td><td><b>${safe(trx.customer_name || '—')}</b></td><td><span class="badge ${trx.type === 'withdrawal' ? 'badge-orange' : ''}">${trx.type === 'withdrawal' ? 'Penarikan' : 'Penimbangan'}</span></td><td class="right">${trx.type === 'withdrawal' ? '—' : Number(trx.total_weight) ? `${num(trx.total_weight)} kg` : 'Per unit'}</td><td class="right"><b>${idr(trx.total_amount)}</b></td></tr>`).join('') || emptyRow(6, 'Belum ada transaksi tercatat.')}</tbody></table></div>`;
  return `<div class="m-card-list mobile-only-cards">${cards}</div>${table}`;
}

// Menghitung ringkasan per bulan, lalu menaruh barisnya di template laporan HTML & kartu mobile.
function reportPage() {
  const byMonth = new Map();
  state.transactions.forEach(trx => {
    const month = trx.date.slice(0, 7);
    const row = byMonth.get(month) || { customers: new Set(), weight: 0, amount: 0, cashOut: 0 };
    if (trx.type === 'weighing') {
      row.customers.add(trx.customer_id);
      row.weight += Number(trx.total_weight || 0);
      row.amount += Number(trx.total_amount || 0);
    } else {
      row.cashOut += Number(trx.total_amount || 0);
    }
    byMonth.set(month, row);
  });
  const importedMonths = new Set(state.monthlyReports.map(row => `${row.year}-${String(row.month).padStart(2, '0')}`));
  const rows = [
    ...state.monthlyReports.map(row => ({ month: `${row.year}-${String(row.month).padStart(2, '0')}`, customers: row.customer_count, weight: row.total_weight, amount: row.gross_amount, net: row.net_amount })),
    ...[...byMonth].filter(([month]) => !importedMonths.has(month)).map(([month, row]) => ({ month, customers: row.customers.size, weight: row.weight, amount: row.amount, net: row.amount - row.cashOut }))
  ].sort((a, b) => b.month.localeCompare(a.month));

  const formatMonth = m => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${m}-01T00:00:00`));
  const body = rows.map(row => `<tr><td><b>${formatMonth(row.month)}</b></td><td class="right">${num(row.customers)}</td><td class="right">${num(row.weight)} kg</td><td class="right">${idr(row.amount)}</td><td class="right"><b>${idr(row.net)}</b></td></tr>`).join('') || emptyRow(5, 'Belum ada data untuk dilaporkan.');
  const cards = rows.map(row => `
    <article class="m-card">
      <div class="m-card-head">
        <b>${formatMonth(row.month)}</b>
        <strong class="m-amount">${idr(row.net)}</strong>
      </div>
      <div class="m-card-meta">
        <span>Nasabah: ${num(row.customers)}</span>
        <span>Berat: ${num(row.weight)} kg</span>
        <span>Bruto: ${idr(row.amount)}</span>
      </div>
    </article>
  `).join('') || `<div class="empty-card">Belum ada data untuk dilaporkan.</div>`;

  return fillTemplate(reportsTemplate, { CARDS: cards, ROWS: body });
}

function emptyRow(columns, message) {
  return `<tr><td class="empty" colspan="${columns}">${safe(message)}</td></tr>`;
}

// Mengikat tombol, formulir, pencarian, kamera, dan aksi pada halaman aktif.
function bindPageActions() {
  app.querySelectorAll('[data-goto]').forEach(button => button.addEventListener('click', () => {
    state.page = button.dataset.goto;
    render();
  }));

  app.querySelectorAll('[data-sell-item]').forEach(button => button.addEventListener('click', () => {
    state.draftSubmission.itemId = button.dataset.sellItem;
    state.page = 'kelayakan';
    render();
  }));

  const search = document.querySelector('#search');
  if (search) {
    search.addEventListener('input', event => {
      state.search = event.target.value;
      const selection = event.target.selectionStart;
      render();
      const input = document.querySelector('#search');
      input?.focus();
      input?.setSelectionRange(selection, selection);
    });
  }

  const itemSearch = document.querySelector('#item-search') || document.querySelector('#harga-search');
  if (itemSearch) {
    const id = itemSearch.id;
    itemSearch.addEventListener('input', event => {
      state.itemSearch = event.target.value;
      const selection = event.target.selectionStart;
      render();
      const input = document.querySelector(`#${id}`);
      input?.focus();
      input?.setSelectionRange(selection, selection);
    });
  }

  app.querySelectorAll('[data-item-filter]').forEach(btn => btn.addEventListener('click', () => {
    state.itemFilter = btn.dataset.itemFilter;
    render();
  }));

  app.querySelectorAll('[data-user-filter]').forEach(btn => btn.addEventListener('click', () => {
    state.userRoleFilter = btn.dataset.userFilter;
    render();
  }));

  app.querySelectorAll('[data-sub-filter]').forEach(btn => btn.addEventListener('click', () => {
    state.submissionFilter = btn.dataset.subFilter;
    render();
  }));

  document.querySelector('[data-action="add-customer"]')?.addEventListener('click', showCustomerForm);
  document.querySelector('[data-action="add-item"]')?.addEventListener('click', () => showItemForm(''));
  app.querySelectorAll('[data-action="edit-item"]').forEach(button => button.addEventListener('click', () => showItemForm(button.dataset.id)));
  app.querySelectorAll('[data-action="toggle-needed"]').forEach(button => button.addEventListener('click', async () => {
    const item = state.items.find(row => row.id === button.dataset.id);
    if (!item) return;
    try {
      await api(`/jenis-sampah/${item.id}`, { method: 'PATCH', body: JSON.stringify({ is_needed: !item.is_needed }) });
      await loadData();
      render();
      notify(!item.is_needed ? `"${item.name}" ditandai sedang dibutuhkan.` : `Status dibutuhkan untuk "${item.name}" dihapus.`);
    } catch (error) {
      notify(pesanGalat(error));
    }
  }));

  app.querySelectorAll('[data-action="delete-item"]').forEach(button => button.addEventListener('click', async () => {
    const item = state.items.find(row => row.id === button.dataset.id);
    if (!item || !window.confirm(`Hapus jenis barang "${item.name}" dari daftar aktif?`)) return;
    try {
      const result = await api(`/jenis-sampah/${item.id}`, { method: 'DELETE' });
      await loadData();
      render();
      notify(result.archived ? 'Barang dinonaktifkan agar riwayat transaksi tetap utuh.' : 'Jenis barang berhasil dihapus.');
    } catch (error) {
      notify(pesanGalat(error));
    }
  }));

  document.querySelector('[data-action="add-user"]')?.addEventListener('click', () => showUserForm());
  app.querySelectorAll('[data-create-masyarakat]').forEach(button => button.addEventListener('click', () => showUserForm(button.dataset.createMasyarakat)));

  // Binding foto produk & pengecekan kelayakan oleh masyarakat.
  const handlePhotoSelect = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processProductPhoto(file);
      state.draftSubmission.photoDataUrl = processed.dataUrl;
      state.draftSubmission.photoBlob = processed.blob;
      state.draftSubmission.photoQuality = processed.quality;
      render();
    } catch (error) {
      notify(pesanGalat(error));
    }
  };
  document.querySelector('#photo-camera-input')?.addEventListener('change', handlePhotoSelect);
  document.querySelector('#photo-gallery-input')?.addEventListener('change', handlePhotoSelect);

  document.querySelector('#submission-item-select')?.addEventListener('change', e => {
    state.draftSubmission.itemId = e.target.value;
    render();
  });
  document.querySelector('#submission-weight-input')?.addEventListener('input', e => {
    state.draftSubmission.estimatedWeight = e.target.value;
  });
  document.querySelector('#submission-notes-input')?.addEventListener('input', e => {
    state.draftSubmission.notes = e.target.value;
  });
  app.querySelectorAll('[data-flag]').forEach(checkbox => checkbox.addEventListener('change', e => {
    state.draftSubmission.flags[e.target.dataset.flag] = e.target.checked;
    render();
  }));
  document.querySelector('#submission-form')?.addEventListener('submit', saveSubmission);

  app.querySelectorAll('[data-zoom-photo]').forEach(img => img.addEventListener('click', () => {
    openModal('Foto Produk', `<img class="zoom-photo" src="${safe(img.dataset.zoomPhoto)}" alt="Foto barang"><div class="modal-actions"><button type="button" class="button primary" data-close>Tutup</button></div>`);
  }));
  app.querySelectorAll('[data-review-submission]').forEach(btn => btn.addEventListener('click', () => showReviewModal(btn.dataset.reviewSubmission)));
  app.querySelectorAll('[data-delete-submission]').forEach(btn => btn.addEventListener('click', async () => {
    if (!window.confirm('Batalkan pengajuan foto barang ini?')) return;
    try {
      await api(`/kelayakan/${btn.dataset.deleteSubmission}`, { method: 'DELETE' });
      state.submissions = await api('/kelayakan');
      render();
      notify('Pengajuan foto dibatalkan.');
    } catch (error) {
      notify(pesanGalat(error));
    }
  }));

  document.querySelector('#add-weight-row')?.addEventListener('click', () => {
    document.querySelector('#weight-rows').insertAdjacentHTML('beforeend', weightRow());
    bindWeightRows();
  });
  if (document.querySelector('#weight-rows')) bindWeightRows();
  document.querySelector('#weigh-form')?.addEventListener('submit', saveWeighing);
  document.querySelector('#withdraw-form')?.addEventListener('submit', saveWithdrawal);
  app.querySelectorAll('[data-print]').forEach(button => button.addEventListener('click', () => window.print()));
}

// Mengirim foto produk masyarakat ke server untuk dinilai kelayakannya oleh petugas.
async function saveSubmission(event) {
  event.preventDefault();
  const draft = state.draftSubmission;
  if (!draft.photoDataUrl) return notify('Ambil atau pilih foto barang terlebih dahulu.');
  const button = event.currentTarget.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Mengirim foto…';
  try {
    const selectedItem = state.items.find(i => i.id === draft.itemId);
    const preCheck = evaluatePreCheck(draft, state.items);
    const photoUrl = await uploadSubmissionPhoto(draft);
    await api('/kelayakan', {
      method: 'POST',
      body: JSON.stringify({
        item_id: selectedItem?.id || null,
        item_name: selectedItem ? selectedItem.name : 'Barang Belum Dikategorikan',
        estimated_weight: draft.estimatedWeight || null,
        condition_flags: draft.flags,
        condition_notes: draft.notes,
        photo_url: photoUrl,
        pre_check_status: preCheck.status,
        pre_check_summary: `${preCheck.title} — ${preCheck.summary}`
      })
    });
    state.draftSubmission = {
      itemId: '',
      estimatedWeight: '',
      notes: '',
      photoDataUrl: '',
      photoBlob: null,
      photoQuality: null,
      flags: { clean: true, dry: true, sorted: true, intact: false }
    };
    state.submissions = await api('/kelayakan');
    render();
    notify('Foto barang berhasil dikirim untuk penentuan kelayakan.');
  } catch (error) {
    notify(pesanGalat(error));
    button.disabled = false;
    button.textContent = 'Kirim Foto untuk Penentuan Kelayakan';
  }
}

// Modal untuk Petugas/Admin menilai foto produk dan menentukan status kelayakan.
function showReviewModal(submissionId) {
  const sub = state.submissions.find(row => row.id === submissionId);
  if (!sub) return;
  const activeItems = state.items.filter(i => i.active !== false);
  const itemOptions = activeItems.map(item => `<option value="${safe(item.id)}" ${item.id === sub.item_id ? 'selected' : ''}>${safe(item.name)} (${idr(item.price_per_kg)}/${item.unit === 'unit' ? 'unit' : 'kg'})</option>`).join('');
  const defaultPrice = sub.assessed_price ?? (sub.waste_items?.price_per_kg && sub.estimated_weight ? Math.round(Number(sub.waste_items.price_per_kg) * Number(sub.estimated_weight)) : '');

  openModal('Penentuan Kelayakan Barang', `
    <form id="review-form">
      <img class="photo-preview-img" src="${safe(sub.photo_url)}" alt="${safe(sub.item_name)}" style="max-height:200px;">
      <p class="muted" style="margin:0;font-size:11px;">Pengaju: <b>${safe(sub.customers?.name || 'Masyarakat')}</b> (${safe(sub.customers?.code || '')})</p>
      <label>Hasil Kelayakan
        <select name="status" required>
          <option value="layak" ${sub.status === 'layak' ? 'selected' : ''}>Layak Dijual</option>
          <option value="layak_bersyarat" ${sub.status === 'layak_bersyarat' ? 'selected' : ''}>Layak Bersyarat (perlu bersih/pilah)</option>
          <option value="tidak_layak" ${sub.status === 'tidak_layak' ? 'selected' : ''}>Tidak Layak</option>
        </select>
      </label>
      <label>Klasifikasi Barang Resmi
        <select name="item_id">
          <option value="">Sesuai input (${safe(sub.item_name)})</option>
          ${itemOptions}
        </select>
      </label>
      <label>Perkiraan Taksiran Nilai (Rp, opsional)
        <input name="assessed_price" type="number" min="0" value="${safe(defaultPrice)}" placeholder="Contoh: 12000">
      </label>
      <label>Catatan Petugas untuk Nasabah
        <textarea name="staff_notes" rows="3" placeholder="Contoh: Layak diterima, silakan bawa saat jadwal buka bank sampah.">${safe(sub.staff_notes || '')}</textarea>
      </label>
      <div class="modal-actions">
        <button type="button" class="button secondary" data-close>Batal</button>
        <button class="button primary">Simpan Keputusan</button>
      </div>
    </form>
  `);

  document.querySelector('#review-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const matchedItem = state.items.find(i => i.id === data.item_id);
    try {
      await api(`/kelayakan/${sub.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: data.status,
          item_id: matchedItem?.id || sub.item_id || null,
          item_name: matchedItem ? matchedItem.name : sub.item_name,
          assessed_price: data.assessed_price,
          staff_notes: data.staff_notes
        })
      });
      state.submissions = await api('/kelayakan');
      closeModal();
      render();
      notify('Keputusan kelayakan barang disimpan.');
    } catch (error) {
      notify(pesanGalat(error));
    }
  });
}

// Memperbarui harga dan nilai total saat jenis barang atau berat diganti.
function bindWeightRows() {
  document.querySelectorAll('.weight-row').forEach(row => {
    const recalculate = () => {
      const item = state.items.find(entry => entry.id === row.querySelector('.item-choice').value);
      const weight = Number(row.querySelector('.weight-input').value || 0);
      row.querySelector('.price-cell').textContent = item ? `${idr(item.price_per_kg)} / ${item.unit === 'unit' ? 'unit' : 'kg'}` : '-';
      row.querySelector('.weight-input').step = item?.unit === 'unit' ? '1' : '0.01';
      row.querySelector('.weight-input').min = item?.unit === 'unit' ? '1' : '0.01';
      row.querySelector('.weight-input').placeholder = item?.unit === 'unit' ? 'Jumlah' : '0,00';
      row.querySelector('.amount-cell').textContent = idr(weight * Number(item?.price_per_kg || 0));
      document.querySelector('#weight-total').textContent = idr([...document.querySelectorAll('.weight-row')].reduce((sum, line) => {
        const match = state.items.find(entry => entry.id === line.querySelector('.item-choice').value);
        return sum + Number(line.querySelector('.weight-input').value || 0) * Number(match?.price_per_kg || 0);
      }, 0));
    };
    row.querySelector('.item-choice').addEventListener('change', recalculate);
    row.querySelector('.weight-input').addEventListener('input', recalculate);
    row.querySelector('.remove-row').addEventListener('click', () => {
      if (document.querySelectorAll('.weight-row').length > 1) row.remove();
      recalculate();
    });
  });
}

// Mengirim satu formulir timbang dan item-itemnya untuk ditambahkan ke saldo nasabah.
async function saveWeighing(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const customerId = form.get('customer_id');
  const lines = [...document.querySelectorAll('.weight-row')].map(row => ({
    item_id: row.querySelector('.item-choice').value,
    weight_kg: Number(row.querySelector('.weight-input').value)
  })).filter(line => line.item_id && line.weight_kg > 0);
  if (!lines.length) return notify('Masukkan setidaknya satu berat barang.');
  try {
    await api('/penimbangan', { method: 'POST', body: JSON.stringify({ customer_id: customerId, date: form.get('date'), cash_out: form.get('disposition') === 'cairkan', items: lines }) });
    await loadData();
    state.notice = form.get('disposition') === 'cairkan' ? 'Penimbangan dicatat dan hasilnya langsung dicairkan.' : 'Penimbangan berhasil masuk ke tabungan.';
    render();
  } catch (error) {
    notify(pesanGalat(error));
  }
}

// Mengirim penarikan dan memperbarui saldo dalam satu transaksi basis data.
async function saveWithdrawal(event) {
  event.preventDefault();
  const form = Object.fromEntries(new FormData(event.currentTarget));
  try {
    await api('/penarikan', { method: 'POST', body: JSON.stringify({ customer_id: form.customer_id, date: form.date, amount: Number(form.amount) }) });
    await loadData();
    state.notice = 'Penarikan berhasil dicatat.';
    render();
  } catch (error) {
    notify(pesanGalat(error));
  }
}

// Membuka formulir pendaftaran nasabah baru dengan informasi yang dipakai bank sampah.
function showCustomerForm() {
  openModal('Tambah nasabah', `<form id="customer-form"><label>Nama lengkap<input name="name" required></label><label>Nomor telepon<input name="phone" placeholder="08xxxxxxxxxx"></label><label>Alamat<textarea name="address" rows="3"></textarea></label><div class="modal-actions"><button type="button" class="button secondary" data-close>Batal</button><button class="button primary">Simpan nasabah</button></div></form>`);
  document.querySelector('#customer-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api('/nasabah', { method: 'POST', body: JSON.stringify(data) });
      await loadData();
      closeModal();
      render();
    } catch (error) {
      notify(pesanGalat(error));
    }
  });
}

// Form tambah atau ubah barang beserta status "Sedang Dibutuhkan". Hanya admin yang dapat membuka dialog ini.
function showItemForm(itemId = '') {
  if (state.profile?.role !== 'admin') return notify('Hanya admin yang boleh mengelola jenis barang.');
  const item = state.items.find(row => row.id === itemId);
  const title = item ? 'Ubah jenis barang' : 'Tambah jenis barang';
  openModal(title, `
    <form id="item-form">
      <label>Kategori<input name="category" value="${safe(item?.category || '')}" placeholder="Contoh: KERTAS"></label>
      <label>Nomor barang<input name="code" value="${safe(item?.code || '')}" placeholder="Contoh: 1.1"></label>
      <label>Nama barang<input name="name" value="${safe(item?.name || '')}" required placeholder="Contoh: Kardus / Box"></label>
      <label>Satuan harga<select name="unit"><option value="kg" ${item?.unit !== 'unit' ? 'selected' : ''}>Per kg</option><option value="unit" ${item?.unit === 'unit' ? 'selected' : ''}>Per unit</option></select></label>
      <label>Harga (Rp)<input name="price_per_kg" value="${safe(item?.price_per_kg ?? '')}" required min="0" type="number"></label>
      <label class="check-label"><input name="is_needed" type="checkbox" ${item?.is_needed ? 'checked' : ''}> Tandai sebagai barang sedang dibutuhkan</label>
      <label>Catatan kebutuhan (opsional)<input name="needed_note" value="${safe(item?.needed_note || '')}" placeholder="Contoh: Butuh banyak kondisi bersih & kering"></label>
      ${item ? `<label class="check-label"><input name="active" type="checkbox" ${item.active !== false ? 'checked' : ''}> Barang aktif untuk transaksi baru</label>` : ''}
      <div class="modal-actions"><button type="button" class="button secondary" data-close>Batal</button><button class="button primary">${item ? 'Simpan perubahan' : 'Simpan jenis barang'}</button></div>
    </form>
  `);
  document.querySelector('#item-form').addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    data.price_per_kg = Number(data.price_per_kg);
    data.is_needed = form.elements.is_needed.checked;
    data.needed_note = data.needed_note?.trim() || null;
    if (item) data.active = form.elements.active.checked;
    try {
      await api(item ? `/jenis-sampah/${item.id}` : '/jenis-sampah', { method: item ? 'PATCH' : 'POST', body: JSON.stringify(data) });
      await loadData();
      closeModal();
      render();
      notify(item ? 'Jenis barang berhasil diubah.' : 'Jenis barang berhasil ditambahkan.');
    } catch (error) {
      notify(pesanGalat(error));
    }
  });
}

// Membuat akun login Auth untuk Admin, Petugas, atau Masyarakat (nasabah dengan >= 3x setor).
function showUserForm(preselectedCustomerId = '') {
  const summaryMap = new Map(state.customerSummaries.map(row => [row.customer_id, row]));
  const eligibleCustomers = state.customers.filter(c => {
    const s = summaryMap.get(c.id);
    return (s?.weighing_count || 0) >= 3 && !s?.has_account;
  });
  const initialRole = preselectedCustomerId ? 'masyarakat' : 'petugas';
  const customerOptions = eligibleCustomers.map(c => {
    const count = summaryMap.get(c.id)?.weighing_count || 0;
    return `<option value="${safe(c.id)}" ${c.id === preselectedCustomerId ? 'selected' : ''}>${safe(c.code)} · ${safe(c.name)} (${count}x setor)</option>`;
  }).join('');

  openModal('Tambah akun pengguna', `
    <form id="user-form">
      <label>Peran
        <select name="role" id="user-role-select">
          <option value="petugas" ${initialRole === 'petugas' ? 'selected' : ''}>Petugas</option>
          <option value="admin">Admin</option>
          <option value="masyarakat" ${initialRole === 'masyarakat' ? 'selected' : ''}>Masyarakat (minimal 3x setor)</option>
        </select>
      </label>
      <div id="masyarakat-customer-wrap" ${initialRole === 'masyarakat' ? '' : 'hidden'}>
        <label>Pilih Nasabah (Memenuhi ≥ 3x Setor)
          <select name="customer_id" id="user-customer-select">
            <option value="">Pilih nasabah layak akun</option>
            ${customerOptions}
          </select>
          <small class="muted">${eligibleCustomers.length ? 'Hanya nasabah yang sudah ≥ 3x menabung/jual sampah dan belum punya akun yang tampil.' : 'Belum ada nasabah yang memenuhi minimal 3x setor tanpa akun.'}</small>
        </label>
      </div>
      <label>Nama lengkap<input name="full_name" id="user-fullname-input" value="${safe(eligibleCustomers.find(c => c.id === preselectedCustomerId)?.name || '')}" required></label>
      <label>Email login<input name="email" type="email" required placeholder="nama@email.com"></label>
      <label>Kata sandi sementara<input name="password" type="password" minlength="8" required><small class="muted">Minimal 8 karakter.</small></label>
      <p class="hint">Jika konfirmasi email aktif di Supabase, pengguna perlu mengonfirmasi email sebelum login.</p>
      <div class="modal-actions"><button type="button" class="button secondary" data-close>Batal</button><button class="button primary">Buat akun</button></div>
    </form>
  `);

  const roleSelect = document.querySelector('#user-role-select');
  const customerWrap = document.querySelector('#masyarakat-customer-wrap');
  const customerSelect = document.querySelector('#user-customer-select');
  const nameInput = document.querySelector('#user-fullname-input');
  roleSelect.addEventListener('change', () => {
    const isM = roleSelect.value === 'masyarakat';
    customerWrap.hidden = !isM;
    customerSelect.required = isM;
  });
  customerSelect.addEventListener('change', () => {
    const match = state.customers.find(c => c.id === customerSelect.value);
    if (match) nameInput.value = match.name;
  });

  document.querySelector('#user-form').addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await api('/pengguna', { method: 'POST', body: JSON.stringify(data) });
      const [users, customerSummaries] = await Promise.all([api('/pengguna'), api('/nasabah-ringkasan')]);
      state.users = users;
      state.customerSummaries = customerSummaries;
      closeModal();
      render();
      notify('Akun pengguna berhasil dibuat.');
    } catch (error) {
      notify(pesanGalat(error));
    }
  });
}

// Menampilkan dialog konsisten untuk formulir dan detail foto.
function openModal(title, content) {
  app.insertAdjacentHTML('beforeend', `<div class="modal-backdrop" id="modal"><section class="modal"><button class="icon-button modal-x" data-close aria-label="Tutup">×</button><h2>${safe(title)}</h2>${content}</section></div>`);
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', closeModal));
}
function closeModal() {
  document.querySelector('#modal')?.remove();
}
function notify(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3800);
}

// Memulihkan sesi Supabase tersimpan lalu mengambil data yang diizinkan oleh RLS.
supabase?.auth.getSession().then(({ data, error }) => {
  if (error || !data.session) {
    localStorage.removeItem('lentera-session');
    localStorage.removeItem('lentera-user');
    return renderGuestView();
  }
  localStorage.setItem('lentera-session', data.session.access_token);
  localStorage.setItem('lentera-user', JSON.stringify(data.session.user));
  return loadData().then(render).catch(loadError => {
    state.notice = pesanGalat(loadError);
    state.guestView = 'auth';
    renderLogin();
  });
}).catch(error => {
  state.notice = pesanGalat(error);
  renderGuestView();
});
if (!supabase) renderGuestView();
