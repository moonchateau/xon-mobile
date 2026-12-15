/**
 * Reference half of the component-kit comparison. It renders the mockup's
 * OWN components (ui.jsx, QuestCard.jsx, Layout.jsx) and CSS classes, read
 * from d:\id-jobstreet (never modified). src/app/dev/kit.tsx renders the
 * same content with the native kit, page for page.
 *
 * Bundled by kit/build.mjs; the page to show comes from window.KIT_PAGE.
 */
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AlertTriangle, Bell, Camera, Check, CheckCircle2, Minus, Plus, Search, Video, ChevronRight, FileText, Flag, Info, MapPin, Share2, ShieldAlert, Target, Trophy, Wallet, Zap, CalendarDays, Clock } from 'lucide-react'
import { AppStoreProvider, useQuestHelpers, useStore } from '@mockup/store/AppStore'
import { BrandTabs, PlayerTabs, Screen } from '@mockup/components/Layout'
import {
  AutoChecks, Avatar, BrandName, Empty, Logo, MapView, ProgressBar, ProofThumbs, Ring, Sheet, StatusBadge, Stars, Tier, Toggle, TopBar, XpTag,
} from '@mockup/components/ui'
import QuestCard, { QuestCover, SlotInfo } from '@mockup/components/QuestCard'
import { BADGES, KATEGORI, kategoriById, levelIdx, levelOf } from '@mockup/data/mock'
import { rupiah } from '@mockup/utils/format'

function useSamples() {
  const { state } = useStore()
  const player = state.players[state.auth.playerId]
  const lvl = levelOf(player.xp)
  const live = state.quests.filter((q) => q.status === 'aktif')
  return {
    state,
    player,
    qNormal: live.find((q) => !q.online && levelIdx(q.minLevel) <= levelIdx(lvl.id)),
    qLocked: live.find((q) => levelIdx(q.minLevel) > levelIdx(lvl.id)),
    qOnline: live.find((q) => q.online),
    nearby: live.filter((q) => !q.online && q.distanceKm != null).slice(0, 2),
    verified: Object.values(state.brands).find((b) => b.kyb?.status === 'lolos' && !b.badBrand),
    bad: Object.values(state.brands).find((b) => b.badBrand),
  }
}

const Head = ({ title }) => <TopBar title={title} back={false} right={<Logo size={18} />} />

/* ---------------- dasar ---------------- */
function Dasar() {
  const s = useSamples()
  return (
    <>
      <Head title="Kit · Dasar" />
      <div className="pad pb-nav">
        <div className="section-head" style={{ marginTop: 8 }}><h2>Kartu</h2></div>
        <div className="stack">
          <div className="card"><b className="small">Kartu biasa</b><p className="xs muted mt4">Surface, garis 1px, radius 14.</p></div>
          <div className="card flat"><b className="small">Kartu flat</b></div>
          <div className="card outline-primary"><b className="small">Outline kuning</b></div>
          <div className="card outline-teal"><b className="small">Outline teal</b></div>
          <div className="card outline-danger"><b className="small">Outline merah</b></div>
          <button className="card tap row outline-primary">
            <span className="list-ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}><ShieldAlert size={20} /></span>
            <span className="grow">
              <b className="small" style={{ display: 'block' }}>Verifikasi identitas dulu</b>
              <span className="xs ink2">Verifikasi KTP + selfie untuk mulai ambil quest.</span>
            </span>
            <ChevronRight size={18} color="var(--muted)" />
          </button>
        </div>

        <div className="section-head"><h2>Badge & label</h2></div>
        <div className="row wrap" style={{ gap: 6 }}>
          {['primary', 'teal', 'success', 'warning', 'danger', 'info', 'neutral'].map((t) => <span key={t} className={`badge ${t}`}>{t}</span>)}
          <span className="badge solid-danger">BAD BRAND</span>
        </div>
        <div className="row wrap mt12" style={{ gap: 6 }}>
          {['berjalan', 'ditinjau', 'selesai', 'ditolak', 'draf', 'ditinjau_admin'].map((st) => <StatusBadge key={st} status={st} />)}
        </div>
        <div className="row wrap mt12" style={{ gap: 6 }}>
          {['bronze', 'silver', 'gold', 'platinum'].map((l) => <Tier key={l} level={l} />)}
          <Tier level="gold" short />
          <XpTag xp={40} />
        </div>
        <div className="qmeta">
          <span className="tag"><MapPin size={13} /> 2,1 km · Kemang</span>
          <span className="tag"><CalendarDays size={13} /> 3 hari lagi</span>
          <span className="tag"><Clock size={13} /> ±30 mnt</span>
        </div>
        <div className="mt12 col" style={{ gap: 8 }}>
          <BrandName brand={s.verified} />
          <BrandName brand={s.bad} />
        </div>

        <div className="section-head"><h2>Chip & tab</h2></div>
        <div className="chips">
          {['Semua', ...KATEGORI.slice(0, 5).map((k) => `${k.emoji} ${k.label}`)].map((c, i) => <button key={c} className={`chip ${i === 0 ? 'active' : ''}`}>{c}</button>)}
        </div>
        <div className="tabs mt12">
          <button className="tab active">Berjalan <span className="count">2</span></button>
          <button className="tab">Ditinjau</button>
          <button className="tab">Selesai</button>
        </div>

        <div className="section-head"><h2>Avatar & rating</h2></div>
        <div className="row">
          <Avatar name="Budi Santoso" color="#7C5CFF" size={44} />
          <Avatar name="Kopi Senja" color="#FF8A5B" size={44} square />
          <div className="avatars">
            {['Ani Wijaya', 'Rudi Hartono', 'Sinta Dewi', 'Tono Saputra'].map((n, i) => <Avatar key={n} name={n} color={['#2EE6C5', '#FF6B6B', '#5AA9FF', '#FFC531'][i]} size={26} />)}
          </div>
          <Stars value={4} />
        </div>
        <div className="mt12"><Stars value={3} size={30} large onChange={() => {}} /></div>

        <div className="section-head"><h2>Banner</h2></div>
        <div className="stack-sm">
          <div className="banner warning"><AlertTriangle size={18} style={{ flexShrink: 0 }} /><span>Saldo escrow kurang untuk menayangkan quest ini.</span></div>
          <div className="banner info"><Info size={18} style={{ flexShrink: 0 }} /><span>Reward cair otomatis 48 jam setelah bukti dikirim.</span></div>
          <div className="banner success"><CheckCircle2 size={18} style={{ flexShrink: 0 }} /><span>Identitas terverifikasi.</span></div>
          <div className="banner primary"><Zap size={18} style={{ flexShrink: 0 }} /><span>Bonus streak aktif: +10 XP per quest.</span></div>
          <div className="banner teal"><Info size={18} style={{ flexShrink: 0 }} /><span>Quest pertama ditinjau admin sebelum tayang.</span></div>
          <div className="banner danger"><AlertTriangle size={18} style={{ flexShrink: 0 }} /><span>Bukti ditolak: foto buram.</span></div>
        </div>

        <div className="section-head"><h2>Rincian</h2></div>
        <div className="card">
          <div className="kv"><span>Reward</span><span>{rupiah(150000)}</span></div>
          <div className="kv"><span>Biaya layanan</span><span>{rupiah(15000)}</span></div>
          <div className="divider" />
          <div className="kv"><span>Total</span><span className="text-primary">{rupiah(165000)}</span></div>
        </div>
      </div>
    </>
  )
}

/* ---------------- progres ---------------- */
function Progres() {
  return (
    <>
      <Head title="Kit · Progres" />
      <div className="pad pb-nav">
        <div className="section-head" style={{ marginTop: 8 }}><h2>Progress bar</h2></div>
        <div className="stack">
          <ProgressBar value={60} />
          <ProgressBar value={45} variant="teal" />
          <ProgressBar value={80} variant="success" thin />
          <ProgressBar value={30} variant="danger" thin />
          <ProgressBar value={70} variant="pixel" />
          <ProgressBar value={55} variant="pixel teal" />
        </div>

        <div className="section-head"><h2>Ring, langkah, titik</h2></div>
        <div className="row" style={{ justifyContent: 'space-around' }}>
          <Ring value={65} max={100}>
            <div className="h1" style={{ fontSize: 22 }}>65%</div>
            <div className="xs muted bold">tercapai</div>
          </Ring>
          <Ring value={40} max={100} size={100} stroke={10} color="var(--teal)">
            <div className="px">40%</div>
          </Ring>
        </div>
        <div className="steps mt20">{[0, 1, 2, 3].map((i) => <i key={i} className={i <= 1 ? 'on' : ''} />)}</div>
        <div className="row mt16" style={{ justifyContent: 'space-between' }}>
          <div className="dots">{[0, 1, 2].map((i) => <i key={i} className={i === 0 ? 'on' : ''} />)}</div>
          <span className="spinner" style={{ animation: 'none' }} />
        </div>

        <div className="section-head"><h2>Statistik</h2></div>
        <div className="stat-grid">
          <div className="stat"><div className="ic" style={{ background: 'var(--primary-50)', color: 'var(--primary)' }}><Trophy size={16} /></div><div className="v">12</div><div className="k">Quest selesai</div></div>
          <div className="stat"><div className="ic" style={{ background: 'var(--teal-50)', color: 'var(--teal)' }}><Wallet size={16} /></div><div className="v">1,2jt</div><div className="k">Total reward</div></div>
          <div className="stat"><div className="ic" style={{ background: 'var(--success-50)', color: 'var(--success)' }}><Target size={16} /></div><div className="v">96</div><div className="k">Reputasi</div></div>
        </div>
        <div className="info-grid mt12">
          <div className="info-tile"><div className="k"><CalendarDays size={13} /> Mulai</div><div className="v">3 Des 2026</div></div>
          <div className="info-tile"><div className="k"><Clock size={13} /> Durasi</div><div className="v">±30 mnt</div></div>
        </div>

        <div className="section-head"><h2>Timeline & poin</h2></div>
        <div className="card">
          <div className="timeline">
            <div className="tl-item done"><div className="t">Quest diambil</div><div className="d">3 Des, 09.05</div></div>
            <div className="tl-item done"><div className="t">Bukti dikirim</div><div className="d">3 Des, 11.40</div></div>
            <div className="tl-item now"><div className="t">Ditinjau brand</div><div className="d">Maks. 48 jam</div></div>
            <div className="tl-item fail"><div className="t">Ditolak</div><div className="d">Foto buram</div></div>
          </div>
        </div>
        <div className="card mt12">
          {['Datang ke lokasi', 'Foto produk dengan jelas', 'Unggah ulasan'].map((t, i) => (
            <div key={t} className="bullet"><span className="b" style={{ background: 'var(--primary-50)', color: 'var(--primary)', fontSize: 11, fontWeight: 800 }}>{i + 1}</span><span>{t}</span></div>
          ))}
        </div>

        <div className="section-head"><h2>Daftar & cek</h2></div>
        <div className="menu-group">
          {[[Wallet, 'Dompet', 'var(--teal-50)', 'var(--teal)'], [FileText, 'Riwayat transaksi', 'var(--info-50)', 'var(--info)'], [Bell, 'Notifikasi', 'var(--warning-50)', 'var(--warning)']].map(([I, t, bg, c]) => (
            <button key={t} className="list-item">
              <span className="list-ic" style={{ background: bg, color: c }}><I size={20} /></span>
              <span className="grow bold small">{t}</span>
              <ChevronRight size={18} color="var(--muted)" />
            </button>
          ))}
        </div>
        <div className="card mt12">
          {[['Ambil 1 quest', true, 5], ['Kirim bukti tepat waktu', false, 10]].map(([t, done, xp]) => (
            <div key={t} className="check-row">
              <span className={`check-dot ${done ? 'ok' : 'wait'}`}>{done ? <Check size={13} strokeWidth={3} /> : ''}</span>
              <span className={`grow ${done ? 'muted' : ''}`} style={{ textDecoration: done ? 'line-through' : 'none' }}>{t}</span>
              <XpTag xp={xp} />
            </div>
          ))}
        </div>
        <div className="card mt12">
          <AutoChecks checks={{ gps: 'lolos', waktu: 'lolos', duplikat: 'gagal' }} ai={{ score: 92, notes: ['Foto unik (tidak ada duplikat)', 'Sesuai contoh bukti'] }} />
        </div>
        <Empty emoji="🔍" title="Quest tidak ditemukan" text="Coba ubah kata kunci atau filter." />
      </div>
    </>
  )
}

/* ---------------- form ---------------- */
function Form() {
  return (
    <>
      <Head title="Kit · Formulir" />
      <div className="pad pb-nav" style={{ paddingTop: 8 }}>
        <label className="field"><span>Nama lengkap</span><input className="input" defaultValue="Budi Santoso" /></label>
        <label className="field"><span>Email</span><input className="input" placeholder="nama@email.com" /></label>
        <label className="field"><span>Nomor HP</span><input className="input error" defaultValue="0812" /><div className="hint text-danger">Nomor HP belum lengkap.</div></label>
        <label className="field"><span>Reward per player</span><div className="input-wrap"><span className="prefix">Rp</span><input className="input with-prefix" defaultValue="150.000" /></div><div className="hint">Minimal Rp10.000.</div></label>
        <label className="field"><span>Radius</span><div className="input-wrap"><input className="input" defaultValue="500" /><span className="suffix">meter</span></div></label>
        <label className="field"><span>Deskripsi</span><textarea className="input" placeholder="Ceritakan apa yang harus dilakukan player…" /></label>
        <label className="search"><Search size={18} /><input placeholder="Cari quest atau brand…" /></label>

        <div className="section-head"><h2>Pilihan</h2></div>
        <div className="stepper"><button><Minus size={20} /></button><span className="val">10 player</span><button><Plus size={20} /></button></div>
        <div className="select-grid mt12">
          <button className="select-tile active"><span style={{ fontSize: 20 }}>📸</span>Foto</button>
          <button className="select-tile"><span style={{ fontSize: 20 }}>🎥</span>Video</button>
        </div>
        <div className="select-grid three mt8">
          <button className="select-tile">Mudah</button>
          <button className="select-tile active">Sedang</button>
          <button className="select-tile" disabled>Sulit</button>
        </div>
        <div className="stack mt12">
          <button className="upload"><Camera size={26} style={{ marginBottom: 4 }} /><div>Ambil foto dari kamera</div><div className="xs" style={{ fontWeight: 500, opacity: 0.8 }}>Galeri dinonaktifkan · waktu & GPS tercap otomatis</div></button>
          <button className="upload teal"><Video size={24} style={{ marginBottom: 4 }} /><div>Rekam video dari kamera</div></button>
          <div className="file-row"><FileText size={18} /><span className="grow ellipsis">akta-pendirian.pdf</span><span className="xs text-success bold">Terunggah</span></div>
        </div>

        <div className="section-head"><h2>Saklar & centang</h2></div>
        <div className="menu-group">
          <div className="list-item"><span className="grow bold small">Notifikasi quest baru</span><Toggle on onChange={() => {}} /></div>
          <div className="list-item"><span className="grow bold small">Pengingat deadline</span><Toggle on={false} onChange={() => {}} /></div>
        </div>
        <div className="card mt12" style={{ paddingTop: 4, paddingBottom: 4 }}>
          <button className="check-item"><span className="checkbox on"><Check size={15} strokeWidth={3} /></span><span className="txt done">Datang ke lokasi</span></button>
          <button className="check-item"><span className="checkbox" /><span className="txt">Foto produk dengan jelas</span></button>
        </div>
        <div className="row mt12" style={{ gap: 16 }}>
          <span className="row gap6"><span className="radio on" /><span className="small bold">Bank</span></span>
          <span className="row gap6"><span className="radio" /><span className="small bold">E-wallet</span></span>
        </div>
      </div>
    </>
  )
}

/* ---------------- quest ---------------- */
function Quest() {
  const s = useSamples()
  const { filled, brandOf } = useQuestHelpers()
  return (
    <>
      <Head title="Kit · Quest" />
      <div className="pad pb-nav">
        <div className="section-head" style={{ marginTop: 8 }}><h2>Kartu quest</h2></div>
        <div className="stack">
          <QuestCard quest={s.qNormal} lockable />
          <QuestCard quest={s.qOnline} status="berjalan" showSlots={false} />
          <QuestCard quest={s.qLocked} lockable showSlots={false} />
        </div>
        <div className="section-head"><h2>Di sekitarmu</h2></div>
        <div className="hscroll">
          {s.nearby.map((q) => {
            const k = kategoriById(q.category)
            const left = q.slots - filled(q)
            return (
              <button key={q.id} className="card tap feature-card">
                <div className="band" style={{ background: `linear-gradient(135deg, ${k.color}33, ${k.color}0d)` }}>
                  {k.emoji}
                  <span className={`badge ${left <= 2 ? 'danger' : 'neutral'}`}>{String(q.distanceKm).replace('.', ',')} km</span>
                </div>
                <div className="body">
                  <div className="xs muted bold ellipsis">{brandOf(q).name}</div>
                  <div className="bold clamp2 mt4" style={{ fontSize: 14, minHeight: 38 }}>{q.title}</div>
                  <div className="row between mt8"><span className="price">{rupiah(q.reward)}</span><XpTag xp={q.xp} /></div>
                </div>
              </button>
            )
          })}
        </div>
        <div className="card mt8">
          <div className="row"><QuestCover quest={s.qNormal} size={42} /><QuestCover quest={s.qOnline} size={42} /><QuestCover quest={s.qLocked} size={42} /></div>
          <SlotInfo quest={s.qNormal} />
        </div>

        <div className="section-head"><h2>Peta & kamera</h2></div>
        <MapView pins={[{ id: 'a', x: 30, y: 40, label: '50rb' }, { id: 'b', x: 66, y: 30, label: '120rb', dim: true }, { id: 'c', x: 72, y: 70, label: '75rb' }]} selected="c" radius={{ x: 30, y: 42, size: 90 }} legend="● Kamu · angka = reward (rb)" />
        <div className="row mt12" style={{ alignItems: 'stretch' }}>
          <div className="grow"><div className="camera"><span className="frame" /><span style={{ fontSize: 28 }}>📷</span><span className="stamp">09.05 · GPS</span></div></div>
          <div className="grow"><div className="camera"><span className="frame face" /><span style={{ fontSize: 28 }}>🙂</span></div></div>
        </div>
        <div className="mt12"><ProofThumbs photos={[{ name: 'a.jpg', ts: '2026-12-03T09:05:00', gps: '-6.1944, 106.8890' }, { name: 'b.jpg', ts: '2026-12-03T09:07:00', gps: '-6.1944, 106.8890' }]} video="c.mp4" /></div>

        <div className="section-head"><h2>Lencana & kategori</h2></div>
        <div className="cat-grid" style={{ gap: '14px 6px' }}>
          {BADGES.slice(0, 4).map((b, i) => (
            <button key={b.id} className={`badge-tile ${i < 2 ? '' : 'off'}`}><span className="ic">{b.emoji}</span>{b.name}</button>
          ))}
        </div>
        <div className="cat-grid mt16">
          {KATEGORI.slice(0, 4).map((k) => (
            <button key={k.id} className="cat"><span className="ic" style={{ background: k.color + '22' }}>{k.emoji}</span>{k.label}</button>
          ))}
        </div>
        <div className="row mt24" style={{ justifyContent: 'center' }}><div className="success-ic">🎉</div></div>
      </div>
    </>
  )
}

/* ---------------- layout pages (fixed 844px) ---------------- */
function TabContent() {
  const s = useSamples()
  return (
    <div className="pad pb-nav">
      <div className="row" style={{ padding: '12px 0 16px' }}>
        <Avatar name={s.player.name} color={s.player.color} size={44} />
        <div className="grow">
          <div className="small muted bold">Selamat pagi,</div>
          <div className="h3">{s.player.name.split(' ')[0]}</div>
        </div>
        <Tier xp={s.player.xp} />
        <button className="icon-btn solid"><Bell size={20} /><span className="dot" /></button>
      </div>
      <div className="hero">
        <div className="small muted-w bold">Saldo reward</div>
        <div className="xbold mt4" style={{ fontSize: 28, letterSpacing: '-0.02em' }}>{rupiah(1250000)}</div>
        <div className="row mt16" style={{ gap: 8 }}>
          <div className="glass grow"><div className="xs muted-w">Bulan ini</div><div className="bold">Rp350rb</div></div>
          <div className="glass grow"><div className="xs muted-w">Pending</div><div className="bold">Rp75rb</div></div>
        </div>
      </div>
      <div className="section-head"><h2>Sesuai Minatmu</h2><button className="link">Jelajah</button></div>
      <QuestCard quest={s.qNormal} lockable />
    </div>
  )
}

function BrandContent() {
  return (
    <>
      <TopBar title="Notifikasi" variant="surface" right={<button className="link" style={{ paddingRight: 6 }}>Tandai dibaca</button>} />
      <div className="pad">
        <div className="menu-group mt16">
          {['Bukti baru dari Budi', 'Quest disetujui tayang', 'Top up berhasil'].map((t) => (
            <div key={t} className="list-item"><span className="list-ic" style={{ background: 'var(--teal-50)', color: 'var(--teal)' }}><Bell size={20} /></span><span className="grow"><b className="small" style={{ display: 'block' }}>{t}</b><span className="xs muted">2 jam lalu</span></span></div>
          ))}
        </div>
      </div>
    </>
  )
}

function Detail() {
  const s = useSamples()
  const q = s.qNormal
  const k = kategoriById(q.category)
  return (
    <div className="phone">
      <Screen className="pb-cta" footer={<div className="cta-bar"><div style={{ flexShrink: 0 }}><div className="xs muted bold">Reward</div><div className="xbold" style={{ fontSize: 17 }}>{rupiah(q.reward)}</div></div><button className="btn btn-primary block">Ambil Quest</button></div>}>
        <div style={{ background: `linear-gradient(180deg, ${k.color}30, transparent)`, paddingBottom: 52 }}>
          <TopBar title="" variant="clear" right={<><button className="icon-btn solid"><Flag size={18} /></button><button className="icon-btn solid"><Share2 size={18} /></button></>} />
          <div className="center" style={{ fontSize: 64, paddingTop: 64 }}>{k.emoji}</div>
        </div>
        <div className="pad" style={{ marginTop: -40 }}>
          <div className="card" style={{ boxShadow: 'var(--shadow)' }}>
            <div className="h2">{q.title}</div>
            <p className="small ink2 mt8" style={{ lineHeight: 1.5 }}>{q.description}</p>
          </div>
          <div className="card mt12"><SlotInfo quest={q} compact /></div>
        </div>
      </Screen>
    </div>
  )
}

function SheetPage() {
  return (
    <div className="phone">
      <Screen>
        <TopBar title="Kelola Quest" />
        <div className="pad"><div className="card"><b className="small">Konten di balik sheet</b></div></div>
      </Screen>
      <Sheet open onClose={() => {}} title="Tutup quest?" subtitle="Slot yang belum terisi dikembalikan ke saldo escrow kamu.">
        <div className="stack-sm">
          <button className="btn btn-danger block">Ya, tutup quest</button>
          <button className="btn btn-ghost block">Batal</button>
        </div>
      </Sheet>
    </div>
  )
}

function ToastStatic() {
  return <div className="toast"><CheckCircle2 size={18} color="var(--success)" />Quest berhasil diambil</div>
}

const PAGES = {
  dasar: () => <div className="phone"><main className="screen"><Dasar /></main></div>,
  progres: () => <div className="phone"><main className="screen"><Progres /></main></div>,
  form: () => <div className="phone"><main className="screen"><Form /></main></div>,
  quest: () => <div className="phone"><main className="screen"><Quest /></main></div>,
  tab: () => (
    <div className="phone">
      <Routes><Route path="/p" element={<PlayerTabs />}><Route path="beranda" element={<TabContent />} /></Route></Routes>
      <ToastStatic />
    </div>
  ),
  brand: () => (
    <div className="phone">
      <Routes><Route path="/b" element={<BrandTabs />}><Route path="quest" element={<BrandContent />} /></Route></Routes>
    </div>
  ),
  detail: Detail,
  sheet: SheetPage,
}

const ENTRY = { tab: '/p/beranda', brand: '/b/quest' }
const Page = PAGES[window.KIT_PAGE] ?? PAGES.dasar
createRoot(document.getElementById('root')).render(
  <MemoryRouter initialEntries={[ENTRY[window.KIT_PAGE] ?? '/']}>
    <AppStoreProvider>
      <Page />
    </AppStoreProvider>
  </MemoryRouter>,
)
