/**
 * Component-kit gallery (dev only). Each page mirrors the reference page in
 * scripts/compare/kit/mockup.jsx, which renders the same content with the
 * mockup's own components, so `npm run compare -- kit-*` lines them up.
 *
 *   /dev/kit?p=dasar | progres | form | quest | tab | brand | detail | sheet
 */
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import {
  Bell,
  Briefcase,
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  CircleCheck,
  Clock,
  Compass,
  FileText,
  Flag,
  Home,
  Info,
  LayoutGrid,
  MapPin,
  Share2,
  ShieldAlert,
  Target,
  TriangleAlert,
  Trophy,
  User,
  Video,
  Wallet,
  Zap,
} from 'lucide-react-native';

import { HScroll, QuestCard, QuestCover, QuestFeatureCard, SlotInfo, useFeatureCardWidth } from '@/components/quest/QuestCard';
import {
  AutoChecks,
  Avatar,
  Avatars,
  Badge,
  BadgeTile,
  Banner,
  BottomNav,
  BrandName,
  Bullet,
  Button,
  CameraFrame,
  Card,
  Cat,
  CheckItem,
  CheckRow,
  Chip,
  Chips,
  CtaBar,
  Divided,
  Divider,
  Dots,
  Empty,
  Field,
  FileRow,
  Glass,
  Grid,
  Grow,
  Hero,
  IconButton,
  InfoTile,
  Input,
  Kv,
  Link,
  ListIc,
  ListItem,
  Logo,
  MapView,
  MenuGroup,
  ProgressBar,
  ProofThumbs,
  Radio,
  Ring,
  Row,
  Screen,
  Search,
  SectionHead,
  SegTabs,
  SelectTile,
  Sheet,
  Spinner,
  Stack,
  Stars,
  Stat,
  StatusBadge,
  Stepper,
  Steps,
  SuccessIcon,
  Tag,
  Tier,
  Timeline,
  TlItem,
  ToastView,
  Toggle,
  TopBar,
  Txt,
  Upload,
  XpTag,
  type BadgeTone,
} from '@/components/ui';
import { BADGES, KATEGORI, kategoriById, levelIdx, levelOf } from '@xon/shared/mock';
import { useBrandSubmissions, useStore } from '@/store/AppStore';
import { colors, shadows } from '@/theme/tokens';
import { rupiah } from '@xon/shared/format';

const noop = () => {};

function useSamples() {
  const { state } = useStore();
  const player = state.players[state.auth.playerId];
  const lvl = levelOf(player.xp);
  const live = state.quests.filter((q) => q.status === 'aktif');
  return {
    state,
    player,
    qNormal: live.find((q) => !q.online && levelIdx(q.minLevel) <= levelIdx(lvl.id))!,
    qLocked: live.find((q) => levelIdx(q.minLevel) > levelIdx(lvl.id))!,
    qOnline: live.find((q) => q.online)!,
    nearby: live.filter((q) => !q.online && q.distanceKm != null).slice(0, 2),
    verified: Object.values(state.brands).find((b) => b.kyb?.status === 'lolos' && !b.badBrand),
    bad: Object.values(state.brands).find((b) => b.badBrand),
  };
}

const Head = ({ title }: { title: string }) => <TopBar title={title} back={false} right={<Logo size={18} />} />;

/* ---------------- dasar ---------------- */
function Dasar() {
  const s = useSamples();
  return (
    <Screen topBar={<Head title="Kit · Dasar" />} pad bottom="nav">
      <SectionHead title="Kartu" style={{ marginTop: 8 }} />
      <Stack>
        <Card>
          <Txt v="small" w={700} strut>
            Kartu biasa
          </Txt>
          <Txt v="xs" color="muted" style={st.mt4}>
            Surface, garis 1px, radius 14.
          </Txt>
        </Card>
        <Card flat>
          <Txt v="small" w={700} strut>
            Kartu flat
          </Txt>
        </Card>
        <Card outline="primary">
          <Txt v="small" w={700} strut>
            Outline kuning
          </Txt>
        </Card>
        <Card outline="teal">
          <Txt v="small" w={700} strut>
            Outline teal
          </Txt>
        </Card>
        <Card outline="danger">
          <Txt v="small" w={700} strut>
            Outline merah
          </Txt>
        </Card>
        <Card row outline="primary" onPress={noop}>
          <ListIc icon={ShieldAlert} bg="primary50" color="primary" />
          <Grow>
            <Txt v="small" w={700}>
              Verifikasi identitas dulu
            </Txt>
            <Txt v="xs" color="ink2" strut>
              Verifikasi KTP + selfie untuk mulai ambil quest.
            </Txt>
          </Grow>
          <ChevronRight size={18} color={colors.muted} />
        </Card>
      </Stack>

      <SectionHead title="Badge & label" />
      <Row wrap gap={6}>
        {(['primary', 'teal', 'success', 'warning', 'danger', 'info', 'neutral'] as BadgeTone[]).map((t) => (
          <Badge key={t} tone={t}>
            {t}
          </Badge>
        ))}
        <Badge tone="solidDanger">BAD BRAND</Badge>
      </Row>
      <Row wrap gap={6} style={st.mt12}>
        {['berjalan', 'ditinjau', 'selesai', 'ditolak', 'draf', 'ditinjau_admin'].map((x) => (
          <StatusBadge key={x} status={x} />
        ))}
      </Row>
      <Row wrap gap={6} style={st.mt12}>
        {(['bronze', 'silver', 'gold', 'platinum'] as const).map((l) => (
          <Tier key={l} level={l} />
        ))}
        <Tier level="gold" short />
        <XpTag xp={40} />
      </Row>
      <View style={st.qmeta}>
        <Tag icon={MapPin}>2,1 km · Kemang</Tag>
        <Tag icon={CalendarDays}>3 hari lagi</Tag>
        <Tag icon={Clock}>±30 mnt</Tag>
      </View>
      <Stack gap={8} style={st.mt12}>
        <BrandName brand={s.verified} />
        <BrandName brand={s.bad} />
      </Stack>

      <SectionHead title="Chip & tab" />
      <Chips>
        {['Semua', ...KATEGORI.slice(0, 5).map((k) => `${k.emoji} ${k.label}`)].map((c, i) => (
          <Chip key={c} active={i === 0}>
            {c}
          </Chip>
        ))}
      </Chips>
      <SegTabs
        style={st.mt12}
        value="berjalan"
        onChange={noop}
        items={[
          { key: 'berjalan', label: 'Berjalan', count: 2 },
          { key: 'ditinjau', label: 'Ditinjau' },
          { key: 'selesai', label: 'Selesai' },
        ]}
      />

      <SectionHead title="Avatar & rating" />
      <Row>
        <Avatar name="Budi Santoso" color="#7C5CFF" size={44} />
        <Avatar name="Kopi Senja" color="#FF8A5B" size={44} square />
        <Avatars>
          {['Ani Wijaya', 'Rudi Hartono', 'Sinta Dewi', 'Tono Saputra'].map((n, i) => (
            <Avatar key={n} name={n} color={['#2EE6C5', '#FF6B6B', '#5AA9FF', '#FFC531'][i]} size={26} />
          ))}
        </Avatars>
        <Stars value={4} />
      </Row>
      <View style={st.mt12}>
        <Stars value={3} size={30} large onChange={noop} />
      </View>

      <SectionHead title="Banner" />
      <Stack gap={8}>
        <Banner tone="warning" icon={TriangleAlert}>
          Saldo escrow kurang untuk menayangkan quest ini.
        </Banner>
        <Banner tone="info" icon={Info}>
          Reward cair otomatis 48 jam setelah bukti dikirim.
        </Banner>
        <Banner tone="success" icon={CircleCheck}>
          Identitas terverifikasi.
        </Banner>
        <Banner tone="primary" icon={Zap}>
          Bonus streak aktif: +10 XP per quest.
        </Banner>
        <Banner tone="teal" icon={Info}>
          Quest pertama ditinjau admin sebelum tayang.
        </Banner>
        <Banner tone="danger" icon={TriangleAlert}>
          Bukti ditolak: foto buram.
        </Banner>
      </Stack>

      <SectionHead title="Rincian" />
      <Card>
        <Kv k="Reward" v={rupiah(150000)} />
        <Kv k="Biaya layanan" v={rupiah(15000)} />
        <Divider />
        <Kv k="Total" v={rupiah(165000)} color="primary" />
      </Card>
    </Screen>
  );
}

/* ---------------- progres ---------------- */
function Progres() {
  return (
    <Screen topBar={<Head title="Kit · Progres" />} pad bottom="nav">
      <SectionHead title="Progress bar" style={{ marginTop: 8 }} />
      <Stack>
        <ProgressBar value={60} />
        <ProgressBar value={45} variant="teal" />
        <ProgressBar value={80} variant="success" thin />
        <ProgressBar value={30} variant="danger" thin />
        <ProgressBar value={70} pixel />
        <ProgressBar value={55} variant="teal" pixel />
      </Stack>

      <SectionHead title="Ring, langkah, titik" />
      <Row style={{ justifyContent: 'space-around' }}>
        <Ring value={65} max={100}>
          <Txt v="h1" size={22}>
            65%
          </Txt>
          <Txt v="xs" w={700} color="muted">
            tercapai
          </Txt>
        </Ring>
        <Ring value={40} max={100} size={100} stroke={10} color={colors.teal}>
          <Txt v="px">40%</Txt>
        </Ring>
      </Row>
      <Steps count={4} current={1} style={st.mt20} />
      <Row between style={st.mt16}>
        <Dots count={3} index={0} />
        <Spinner still />
      </Row>

      <SectionHead title="Statistik" />
      <Grid cols={3}>
        <Stat icon={Trophy} iconBg="primary50" iconColor="primary" v="12" k="Quest selesai" />
        <Stat icon={Wallet} iconBg="teal50" iconColor="teal" v="1,2jt" k="Total reward" />
        <Stat icon={Target} iconBg="success50" iconColor="success" v="96" k="Reputasi" />
      </Grid>
      <Grid cols={2} style={st.mt12}>
        <InfoTile icon={CalendarDays} k="Mulai" v="3 Des 2026" />
        <InfoTile icon={Clock} k="Durasi" v="±30 mnt" />
      </Grid>

      <SectionHead title="Timeline & poin" />
      <Card>
        <Timeline>
          <TlItem state="done" title="Quest diambil" desc="3 Des, 09.05" />
          <TlItem state="done" title="Bukti dikirim" desc="3 Des, 11.40" />
          <TlItem state="now" title="Ditinjau brand" desc="Maks. 48 jam" />
          <TlItem state="fail" title="Ditolak" desc="Foto buram" />
        </Timeline>
      </Card>
      <Card style={st.mt12}>
        <Stack gap={8}>
          {['Datang ke lokasi', 'Foto produk dengan jelas', 'Unggah ulasan'].map((t, i) => (
            <Bullet key={t} marker={i + 1} bg="primary50" color="primary">
              {t}
            </Bullet>
          ))}
        </Stack>
      </Card>

      <SectionHead title="Daftar & cek" />
      <MenuGroup>
        {(
          [
            [Wallet, 'Dompet', 'teal50', 'teal'],
            [FileText, 'Riwayat transaksi', 'info50', 'info'],
            [Bell, 'Notifikasi', 'warning50', 'warning'],
          ] as const
        ).map(([I, t, bg, c]) => (
          <ListItem key={t} onPress={noop}>
            <ListIc icon={I} bg={bg} color={c} />
            <Grow>
              <Txt v="small" w={700}>
                {t}
              </Txt>
            </Grow>
            <ChevronRight size={18} color={colors.muted} />
          </ListItem>
        ))}
      </MenuGroup>
      <Card style={st.mt12}>
        <Divided dashed>
          {(
            [
              ['Ambil 1 quest', true, 5],
              ['Kirim bukti tepat waktu', false, 10],
            ] as const
          ).map(([t, done, xp]) => (
            <CheckRow key={t} state={done ? 'ok' : 'wait'} icon={done ? <Check size={13} strokeWidth={3} color={colors.success} /> : null} right={<XpTag xp={xp} />}>
              <Txt color={done ? 'muted' : undefined} style={done && st.strike}>
                {t}
              </Txt>
            </CheckRow>
          ))}
        </Divided>
      </Card>
      <Card style={st.mt12}>
        <AutoChecks checks={{ gps: 'lolos', waktu: 'lolos', duplikat: 'gagal' }} ai={{ score: 92, notes: ['Foto unik (tidak ada duplikat)', 'Sesuai contoh bukti'] }} />
      </Card>
      <Empty emoji="🔍" title="Quest tidak ditemukan" text="Coba ubah kata kunci atau filter." />
    </Screen>
  );
}

/* ---------------- form ---------------- */
function Form() {
  return (
    <Screen topBar={<Head title="Kit · Formulir" />} pad bottom="nav" contentStyle={{ paddingTop: 8 }}>
      <Field label="Nama lengkap">
        <Input defaultValue="Budi Santoso" />
      </Field>
      <Field label="Email">
        <Input placeholder="nama@email.com" />
      </Field>
      <Field label="Nomor HP" hint="Nomor HP belum lengkap.">
        <Input defaultValue="0812" error />
      </Field>
      <Field label="Reward per player" hint="Minimal Rp10.000.">
        <Input prefix="Rp" defaultValue="150.000" />
      </Field>
      <Field label="Radius">
        <Input suffix="meter" defaultValue="500" />
      </Field>
      <Field label="Deskripsi">
        <Input multiline placeholder="Ceritakan apa yang harus dilakukan player…" />
      </Field>
      <Search placeholder="Cari quest atau brand…" />

      <SectionHead title="Pilihan" />
      <Stepper value="10 player" onDec={noop} onInc={noop} />
      <Grid cols={2} gap={8} style={st.mt12}>
        <SelectTile active icon={<Txt size={20}>📸</Txt>}>
          Foto
        </SelectTile>
        <SelectTile icon={<Txt size={20}>🎥</Txt>}>Video</SelectTile>
      </Grid>
      <Grid cols={3} gap={8} style={st.mt8}>
        <SelectTile>Mudah</SelectTile>
        <SelectTile active>Sedang</SelectTile>
        <SelectTile disabled>Sulit</SelectTile>
      </Grid>
      <Stack style={st.mt12}>
        <Upload icon={Camera} note="Galeri dinonaktifkan · waktu & GPS tercap otomatis">
          Ambil foto dari kamera
        </Upload>
        <Upload tone="teal" icon={Video} iconSize={24}>
          Rekam video dari kamera
        </Upload>
        <FileRow
          icon={FileText}
          right={
            <Txt v="xs" w={700} color="success">
              Terunggah
            </Txt>
          }>
          akta-pendirian.pdf
        </FileRow>
      </Stack>

      <SectionHead title="Saklar & centang" />
      <MenuGroup>
        <ListItem>
          <Grow>
            <Txt v="small" w={700}>
              Notifikasi quest baru
            </Txt>
          </Grow>
          <Toggle on onChange={noop} />
        </ListItem>
        <ListItem>
          <Grow>
            <Txt v="small" w={700}>
              Pengingat deadline
            </Txt>
          </Grow>
          <Toggle on={false} onChange={noop} />
        </ListItem>
      </MenuGroup>
      <Card style={[st.mt12, { paddingVertical: 4 }]}>
        <Divided>
          <CheckItem on done onPress={noop}>
            Datang ke lokasi
          </CheckItem>
          <CheckItem on={false} onPress={noop}>
            Foto produk dengan jelas
          </CheckItem>
        </Divided>
      </Card>
      <Row gap={16} style={st.mt12}>
        <Row gap={6}>
          <Radio on />
          <Txt v="small" w={700}>
            Bank
          </Txt>
        </Row>
        <Row gap={6}>
          <Radio on={false} />
          <Txt v="small" w={700}>
            E-wallet
          </Txt>
        </Row>
      </Row>
    </Screen>
  );
}

/* ---------------- quest ---------------- */
function Quest() {
  const s = useSamples();
  const cardW = useFeatureCardWidth();
  return (
    <Screen topBar={<Head title="Kit · Quest" />} pad bottom="nav">
      <SectionHead title="Kartu quest" style={{ marginTop: 8 }} />
      <Stack>
        <QuestCard quest={s.qNormal} lockable onPress={noop} />
        <QuestCard quest={s.qOnline} status="berjalan" showSlots={false} onPress={noop} />
        <QuestCard quest={s.qLocked} lockable showSlots={false} onPress={noop} />
      </Stack>
      <SectionHead title="Di sekitarmu" />
      <HScroll snap={cardW + 12}>
        {s.nearby.map((q) => (
          <QuestFeatureCard key={q.id} quest={q} onPress={noop} />
        ))}
      </HScroll>
      <Card style={st.mt8}>
        <Row>
          <QuestCover quest={s.qNormal} size={42} />
          <QuestCover quest={s.qOnline} size={42} />
          <QuestCover quest={s.qLocked} size={42} />
        </Row>
        <SlotInfo quest={s.qNormal} />
      </Card>

      <SectionHead title="Peta & kamera" />
      <MapView
        pins={[
          { id: 'a', x: 30, y: 40, label: '50rb' },
          { id: 'b', x: 66, y: 30, label: '120rb', dim: true },
          { id: 'c', x: 72, y: 70, label: '75rb' },
        ]}
        selected="c"
        radius={{ x: 30, y: 42, size: 90 }}
        legend="● Kamu · angka = reward (rb)"
      />
      <Row style={[st.mt12, { alignItems: 'stretch' }]}>
        <Grow>
          <CameraFrame stamp="09.05 · GPS">
            <Txt size={28}>📷</Txt>
          </CameraFrame>
        </Grow>
        <Grow>
          <CameraFrame face>
            <Txt size={28}>🙂</Txt>
          </CameraFrame>
        </Grow>
      </Row>
      <View style={st.mt12}>
        <ProofThumbs
          photos={[
            { name: 'a.jpg', ts: '2026-12-03T09:05:00', gps: '-6.1944, 106.8890' },
            { name: 'b.jpg', ts: '2026-12-03T09:07:00', gps: '-6.1944, 106.8890' },
          ]}
          video="c.mp4"
        />
      </View>

      <SectionHead title="Lencana & kategori" />
      <Grid cols={4} gap={6} rowGap={14}>
        {BADGES.slice(0, 4).map((b, i) => (
          <BadgeTile key={b.id} emoji={b.emoji} label={b.name} off={i >= 2} />
        ))}
      </Grid>
      <Grid cols={4} gap={6} style={st.mt16}>
        {KATEGORI.slice(0, 4).map((k) => (
          <Cat key={k.id} emoji={k.emoji} label={k.label} bg={k.color + '22'} />
        ))}
      </Grid>
      <Row style={[st.mt24, { justifyContent: 'center' }]}>
        <SuccessIcon emoji="🎉" />
      </Row>
    </Screen>
  );
}

/* ---------------- layout pages ---------------- */
function TabPage() {
  const s = useSamples();
  const active = s.state.participations.filter((p) => p.playerId === s.state.auth.playerId && ['berjalan', 'ditolak'].includes(p.status)).length;
  return (
    <View style={st.flex}>
      <Screen pad bottom="nav">
        <Row style={{ paddingTop: 12, paddingBottom: 16 }}>
          <Avatar name={s.player.name} color={s.player.color} size={44} />
          <Grow>
            <Txt v="small" w={700} color="muted">
              Selamat pagi,
            </Txt>
            <Txt v="h3">{s.player.name.split(' ')[0]}</Txt>
          </Grow>
          <Tier xp={s.player.xp} />
          <IconButton icon={Bell} solid dot label="Notifikasi" />
        </Row>
        <Hero>
          <Txt v="small" w={700} color="ink2">
            Saldo reward
          </Txt>
          <Txt w={800} size={28} ls={-0.02} style={st.mt4}>
            {rupiah(1250000)}
          </Txt>
          <Row gap={8} style={st.mt16}>
            <Glass style={st.flex}>
              <Txt v="xs" color="ink2">
                Bulan ini
              </Txt>
              <Txt w={700}>Rp350rb</Txt>
            </Glass>
            <Glass style={st.flex}>
              <Txt v="xs" color="ink2">
                Pending
              </Txt>
              <Txt w={700}>Rp75rb</Txt>
            </Glass>
          </Row>
        </Hero>
        <SectionHead title="Sesuai Minatmu" action="Jelajah" onAction={noop} />
        <QuestCard quest={s.qNormal} lockable onPress={noop} />
      </Screen>
      <BottomNav
        items={[
          { key: 'beranda', label: 'Beranda', icon: Home, active: true, onPress: noop },
          { key: 'jelajah', label: 'Jelajah', icon: Compass, onPress: noop },
          { key: 'quest', label: 'Quest Saya', icon: Briefcase, badge: active, onPress: noop },
          { key: 'dompet', label: 'Dompet', icon: Wallet, onPress: noop },
          { key: 'profil', label: 'Profil', icon: User, onPress: noop },
        ]}
      />
      <View style={st.toast} pointerEvents="none">
        <ToastView msg="Quest berhasil diambil" />
      </View>
    </View>
  );
}

function BrandPage() {
  const pending = useBrandSubmissions().filter((p) => p.status === 'ditinjau').length;
  return (
    <View style={st.flex}>
      <Screen
        topBar={
          <TopBar
            title="Notifikasi"
            variant="surface"
            right={
              <View style={{ paddingRight: 6 }}>
                <Link onPress={noop}>Tandai dibaca</Link>
              </View>
            }
          />
        }
        pad>
        <MenuGroup style={st.mt16}>
          {['Bukti baru dari Budi', 'Quest disetujui tayang', 'Top up berhasil'].map((t) => (
            <ListItem key={t}>
              <ListIc icon={Bell} bg="teal50" color="teal" />
              <Grow>
                <Txt v="small" w={700}>
                  {t}
                </Txt>
                <Txt v="xs" color="muted" strut>
                  2 jam lalu
                </Txt>
              </Grow>
            </ListItem>
          ))}
        </MenuGroup>
      </Screen>
      <BottomNav
        fab={{ label: 'Buat Quest', onPress: noop }}
        items={[
          { key: 'beranda', label: 'Beranda', icon: Home, onPress: noop },
          { key: 'quest', label: 'Quest', icon: LayoutGrid, active: true, badge: pending, onPress: noop },
          { key: 'dompet', label: 'Dompet', icon: Wallet, onPress: noop },
          { key: 'profil', label: 'Profil', icon: User, onPress: noop },
        ]}
      />
    </View>
  );
}

function DetailPage() {
  const s = useSamples();
  const q = s.qNormal;
  const k = kategoriById(q.category);
  return (
    <Screen
      bottom="cta"
      footer={
        <CtaBar>
          <View style={{ flexShrink: 0 }}>
            <Txt v="xs" w={700} color="muted">
              Reward
            </Txt>
            <Txt w={800} size={17}>
              {rupiah(q.reward)}
            </Txt>
          </View>
          <Button title="Ambil Quest" block style={st.flex} />
        </CtaBar>
      }>
      <View style={{ backgroundImage: `linear-gradient(180deg, ${k.color}30, transparent)`, paddingBottom: 52 }}>
        <TopBar
          title=""
          variant="clear"
          right={
            <>
              <IconButton icon={Flag} size={18} solid label="Laporkan quest" />
              <IconButton icon={Share2} size={18} solid label="Bagikan" />
            </>
          }
        />
        <Txt size={64} center style={{ paddingTop: 64 }}>
          {k.emoji}
        </Txt>
      </View>
      <View style={{ paddingHorizontal: 16, marginTop: -40 }}>
        <Card style={{ boxShadow: shadows.card }}>
          <Txt v="h2">{q.title}</Txt>
          <Txt v="small" color="ink2" lh={1.5} style={st.mt8}>
            {q.description}
          </Txt>
        </Card>
        <Card style={st.mt12}>
          <SlotInfo quest={q} compact />
        </Card>
      </View>
    </Screen>
  );
}

function SheetPage() {
  return (
    <>
      <Screen topBar={<TopBar title="Kelola Quest" />} pad>
        <Card>
          <Txt v="small" w={700} strut>
            Konten di balik sheet
          </Txt>
        </Card>
      </Screen>
      <Sheet open onClose={noop} title="Tutup quest?" subtitle="Slot yang belum terisi dikembalikan ke saldo escrow kamu.">
        <Stack gap={8}>
          <Button variant="danger" title="Ya, tutup quest" block />
          <Button variant="ghost" title="Batal" block />
        </Stack>
      </Sheet>
    </>
  );
}

/** Index of pages, shown when no `p` is given. */
function Index() {
  return (
    <Screen topBar={<TopBar title="Kit komponen" backTo="/dev/data" />} pad bottom="nav">
      <Stack style={st.mt8}>
        {Object.keys(PAGES).map((p) => (
          <Card key={p} row onPress={() => router.push({ pathname: '/dev/kit', params: { p } })}>
            <Grow>
              <Txt w={700}>{p}</Txt>
            </Grow>
            <ChevronRight size={18} color={colors.muted} />
          </Card>
        ))}
      </Stack>
    </Screen>
  );
}

const PAGES = { dasar: Dasar, progres: Progres, form: Form, quest: Quest, tab: TabPage, brand: BrandPage, detail: DetailPage, sheet: SheetPage };

export default function KitGallery() {
  const { p } = useLocalSearchParams<{ p?: string }>();
  const Page = (p && PAGES[p as keyof typeof PAGES]) || Index;
  return <Page />;
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  mt4: { marginTop: 4 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt16: { marginTop: 16 },
  mt20: { marginTop: 20 },
  mt24: { marginTop: 24 },
  qmeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 10 },
  strike: { textDecorationLine: 'line-through' },
  toast: { position: 'absolute', left: 16, right: 16, top: 56 },
});
