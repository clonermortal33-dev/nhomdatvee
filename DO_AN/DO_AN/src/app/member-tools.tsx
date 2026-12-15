import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

import { useAppSession } from '@/lib/auth';
import { isVietnamesePhoneNumber, cleanVietnamesePhoneInput } from '@/lib/phone';
import { readLocalPreference, useLocalTravelBookings, useSavedTravelItems, writeLocalPreference } from '@/lib/travel-extras';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

type Traveller = { id: string; name: string; email: string; phone: string };
type Preferences = { bookingUpdates: boolean; promotions: boolean; language: 'vi' | 'en' };

const DEFAULT_PREFERENCES: Preferences = { bookingUpdates: true, promotions: false, language: 'vi' };
const TITLES: Record<string, string> = {
  passengers: 'Thông tin hành khách',
  settings: 'Cài đặt',
  rewards: 'Reward Zone',
  vouchers: 'Mã giảm giá của tôi',
  refunds: 'Số dư & hoàn tiền',
  payments: 'Thanh toán',
  affiliate: 'Travel Affiliate',
  tasks: 'Nhiệm vụ của tôi',
  points: 'Xu của tôi',
  support: 'Trung tâm hỗ trợ',
};

export default function MemberToolsScreen() {
  const responsive = useResponsiveLayout();
  const session = useAppSession();
  const params = useLocalSearchParams<{ tool?: string }>();
  const tool = Array.isArray(params.tool) ? params.tool[0] : params.tool || 'rewards';
  const title = TITLES[tool] || TITLES.rewards;
  const localBookings = useLocalTravelBookings();
  const savedItems = useSavedTravelItems();
  const [travellers, setTravellers] = useState<Traveller[]>([]);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [ready, setReady] = useState(false);
  const [loadedSessionId, setLoadedSessionId] = useState<string | null>();
  const [notice, setNotice] = useState('');
  const isDataReady = ready && loadedSessionId === (session?.user.id || null);

  useEffect(() => {
    let active = true;
    const accountId = session?.user.id || null;
    const load = async () => {
      try {
        const [savedTravellers, savedPreferences] = await Promise.all([
          readLocalPreference<Traveller[]>('travellers', []),
          readLocalPreference<Preferences>('settings', DEFAULT_PREFERENCES),
        ]);
        if (active) {
          setTravellers(savedTravellers);
          setPreferences(savedPreferences);
        }
      } catch (error) {
        if (active) setNotice(error instanceof Error ? error.message : 'Không thể tải dữ liệu được lưu.');
      } finally {
        if (active) {
          setLoadedSessionId(accountId);
          setReady(true);
        }
      }
    };
    void load();
    return () => { active = false; };
  }, [session?.user.id]);

  const saveTraveller = async () => {
    if (name.trim().length < 2) { setNotice('Tên hành khách cần có ít nhất 2 ký tự.'); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setNotice('Email chưa đúng định dạng.'); return; }
    if (phone && !isVietnamesePhoneNumber(phone)) { setNotice('Số điện thoại cần có 10 chữ số và bắt đầu bằng 0.'); return; }
    const next = [{ id: `${Date.now()}`, name: name.trim(), email: email.trim(), phone }, ...travellers];
    try {
      await writeLocalPreference('travellers', next);
      setTravellers(next);
      setName('');
      setEmail('');
      setPhone('');
      setNotice(session ? 'Đã lưu hành khách vào tài khoản của bạn.' : 'Đã lưu hành khách trên thiết bị này. Đăng nhập để đồng bộ lên tài khoản.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể lưu hành khách.');
    }
  };

  const removeTraveller = async (id: string) => {
    const next = travellers.filter((traveller) => traveller.id !== id);
    try {
      await writeLocalPreference('travellers', next);
      setTravellers(next);
      setNotice('Đã xóa thông tin hành khách.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể xóa hành khách.');
    }
  };

  const togglePreference = async (key: 'bookingUpdates' | 'promotions') => {
    const next = { ...preferences, [key]: !preferences[key] };
    try {
      await writeLocalPreference('settings', next);
      setPreferences(next);
      setNotice(session ? 'Đã lưu cài đặt vào tài khoản của bạn.' : 'Đã lưu cài đặt trên thiết bị này. Đăng nhập để đồng bộ lên tài khoản.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể lưu cài đặt.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 900 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button"><Text style={styles.back}>‹  Tài khoản</Text></Pressable>
        <Text style={styles.eyebrow}>HUYCO TRAVEL · THÀNH VIÊN</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{session ? `Xin chào ${session.user.name}.` : 'Một số tính năng thành viên có thể dùng trong bản demo.'}</Text>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {!isDataReady ? <View style={styles.loading}><ActivityIndicator color="#008FD3" /><Text style={styles.muted}>Đang tải…</Text></View> : null}

        {isDataReady && tool === 'passengers' ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Thêm hành khách</Text>
              <Text style={styles.cardHint}>{session ? 'Thông tin này được lưu trong hồ sơ tài khoản MongoDB và đồng bộ khi đăng nhập trên thiết bị khác.' : 'Thông tin hiện lưu trên thiết bị. Đăng nhập để đồng bộ hành khách lên tài khoản MongoDB.'}</Text>
              <Text style={styles.label}>HỌ VÀ TÊN</Text><TextInput value={name} onChangeText={setName} placeholder="Tên như trên giấy tờ" style={styles.input} />
              <Text style={styles.label}>EMAIL (TÙY CHỌN)</Text><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ban@email.com" style={styles.input} />
              <Text style={styles.label}>SỐ ĐIỆN THOẠI (TÙY CHỌN)</Text><TextInput value={phone} onChangeText={(value) => setPhone(cleanVietnamesePhoneInput(value))} keyboardType="phone-pad" maxLength={10} placeholder="0900000000" style={styles.input} />
              <Pressable onPress={() => { void saveTraveller(); }} style={styles.primaryButton}><Text style={styles.primaryText}>Lưu hành khách</Text></Pressable>
            </View>
            <Text style={styles.sectionTitle}>Danh sách đã lưu · {travellers.length}</Text>
            {travellers.map((traveller) => (
              <View key={traveller.id} style={styles.rowCard}>
                <View style={styles.rowCopy}><Text style={styles.rowTitle}>{traveller.name}</Text><Text style={styles.rowSubtitle}>{[traveller.email, traveller.phone].filter(Boolean).join(' · ') || 'Chưa có thông tin liên hệ'}</Text></View>
                <Pressable onPress={() => { void removeTraveller(traveller.id); }}><Text style={styles.remove}>Xóa</Text></Pressable>
              </View>
            ))}
            {!travellers.length ? <Text style={styles.emptyText}>Chưa có hành khách nào được lưu.</Text> : null}
          </>
        ) : null}

        {isDataReady && tool === 'settings' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Thông báo & tùy chọn</Text>
            <PreferenceRow title="Cập nhật đặt chỗ" detail={session ? 'Đồng bộ tùy chọn trong tài khoản' : 'Đăng nhập để đồng bộ tùy chọn'} value={preferences.bookingUpdates} onPress={() => { void togglePreference('bookingUpdates'); }} />
            <PreferenceRow title="Ưu đãi du lịch" detail={session ? 'Đồng bộ tùy chọn trong tài khoản' : 'Đăng nhập để đồng bộ tùy chọn'} value={preferences.promotions} onPress={() => { void togglePreference('promotions'); }} />
            <View style={styles.languageRow}><View><Text style={styles.rowTitle}>Ngôn ngữ</Text><Text style={styles.rowSubtitle}>Ngôn ngữ giao diện mẫu</Text></View><Pressable onPress={async () => {
              const next = { ...preferences, language: preferences.language === 'vi' ? 'en' as const : 'vi' as const };
              try { await writeLocalPreference('settings', next); setPreferences(next); setNotice('Đã lưu lựa chọn ngôn ngữ. Nội dung demo hiện vẫn hiển thị tiếng Việt.'); }
              catch (error) { setNotice(error instanceof Error ? error.message : 'Không thể lưu cài đặt.'); }
            }} style={styles.languageButton}><Text style={styles.languageText}>{preferences.language.toUpperCase()}</Text></Pressable></View>
          </View>
        ) : null}

        {isDataReady && ['rewards', 'points', 'tasks'].includes(tool) ? (
          <>
            <View style={styles.rewardCard}>
              <Text style={styles.rewardLabel}>HUYCO TRAVEL · PRIORITY</Text>
              <Text style={styles.rewardTitle}>Bronze Member</Text>
              <View style={styles.pointsRow}><Text style={styles.pointsNumber}>0</Text><Text style={styles.pointsUnit}>Xu demo</Text></View>
              <Text style={styles.rewardHint}>Điểm thưởng chưa được phát hành trong bản demo.</Text>
              <View style={styles.progressTrack}><View style={styles.progressFill} /></View>
              <Text style={styles.rewardHint}>Hoàn tất đặt chỗ thật để tham gia chương trình thành viên.</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{tool === 'tasks' ? 'Nhiệm vụ du lịch' : 'Khám phá quyền lợi'}</Text>
              <ActionRow icon="♡" title="Lưu điểm đến yêu thích" detail={`${savedItems.length} mục đang lưu`} onPress={() => router.push('/saved')} />
              <ActionRow icon="✈" title="Lên kế hoạch chuyến đi" detail={`${localBookings.length} yêu cầu demo đã tạo`} onPress={() => router.push('/bookings')} />
              <ActionRow icon="✦" title="Xem ưu đãi du lịch" detail="Các ưu đãi minh họa trong ứng dụng" onPress={() => router.push('/deals')} />
            </View>
          </>
        ) : null}

        {isDataReady && tool === 'vouchers' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Mã giảm giá</Text>
            <Text style={styles.cardHint}>Voucher được tạo bởi quản trị viên sẽ được kiểm tra tại bước thanh toán sau khi đăng nhập. Ưu đãi demo đã lưu có thể xem ở mục Đã lưu.</Text>
            <Pressable onPress={() => router.push('/saved')} style={styles.primaryButton}><Text style={styles.primaryText}>Mở ưu đãi đã lưu</Text></Pressable>
            <Pressable onPress={() => router.push('/deals')} style={styles.secondaryButton}><Text style={styles.secondaryText}>Khám phá ưu đãi</Text></Pressable>
          </View>
        ) : null}

        {isDataReady && ['refunds', 'payments'].includes(tool) ? (
          <View style={styles.card}>
            <View style={styles.infoIcon}><Text style={styles.infoGlyph}>{tool === 'refunds' ? '↺' : '▤'}</Text></View>
            <Text style={styles.cardTitle}>{tool === 'refunds' ? 'Theo dõi hoàn tiền' : 'Phương thức thanh toán'}</Text>
            <Text style={styles.cardHint}>{tool === 'refunds' ? 'Ứng dụng hiện chưa xử lý thanh toán thật nên chưa có số dư hoặc yêu cầu hoàn tiền.' : 'Các phương thức thanh toán hiện chỉ dùng để xem luồng demo. Không lưu thẻ và không thu tiền.'}</Text>
            <Pressable onPress={() => router.push('/bookings')} style={styles.primaryButton}><Text style={styles.primaryText}>Xem đặt chỗ</Text></Pressable>
          </View>
        ) : null}

        {isDataReady && tool === 'affiliate' ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Chia sẻ hành trình</Text>
            <Text style={styles.cardHint}>Chương trình giới thiệu và thưởng Xu chưa được kết nối. Bạn vẫn có thể chia sẻ ý tưởng du lịch đã lưu với bạn bè.</Text>
            <Pressable onPress={() => router.push('/saved')} style={styles.primaryButton}><Text style={styles.primaryText}>Mở bộ sưu tập</Text></Pressable>
          </View>
        ) : null}

        {isDataReady && ['support', 'contact'].includes(tool) ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Chúng tôi sẵn sàng hỗ trợ</Text>
            <Text style={styles.cardHint}>Xem câu hỏi thường gặp và kênh liên hệ hỗ trợ của Huyco Travel.</Text>
            <Pressable onPress={() => router.push('/support')} style={styles.primaryButton}><Text style={styles.primaryText}>Mở trung tâm hỗ trợ</Text></Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function PreferenceRow({ title, detail, value, onPress }: { title: string; detail: string; value: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.preferenceRow} accessibilityRole="switch" accessibilityState={{ checked: value }}>
      <View style={styles.rowCopy}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowSubtitle}>{detail}</Text></View>
      <View style={[styles.switchTrack, value && styles.switchTrackActive]}><View style={[styles.switchThumb, value && styles.switchThumbActive]} /></View>
    </Pressable>
  );
}

function ActionRow({ icon, title, detail, onPress }: { icon: string; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.actionRow} accessibilityRole="button">
      <View style={styles.actionIcon}><Text style={styles.actionGlyph}>{icon}</Text></View>
      <View style={styles.rowCopy}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.rowSubtitle}>{detail}</Text></View>
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 13, paddingBottom: 42 },
  back: { color: '#008FD3', fontSize: 10, fontWeight: '800', marginBottom: 12 },
  eyebrow: { color: '#008FD3', fontSize: 8, letterSpacing: 0.9, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 24, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, marginTop: 5, marginBottom: 13 },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 10, padding: 9, fontSize: 8, lineHeight: 13, marginBottom: 10 },
  loading: { minHeight: 80, alignItems: 'center', justifyContent: 'center', gap: 8 },
  muted: { color: '#8193A3', fontSize: 9 },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 13, marginBottom: 12 },
  cardTitle: { color: '#18334A', fontSize: 12, fontWeight: '900' },
  cardHint: { color: '#8193A3', fontSize: 9, lineHeight: 15, marginTop: 6, marginBottom: 8 },
  label: { color: '#677F90', fontSize: 7, letterSpacing: 0.5, fontWeight: '900', marginTop: 9, marginBottom: 5 },
  input: { minHeight: 41, borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 10, paddingHorizontal: 10, color: '#18334A', fontSize: 9, backgroundColor: '#FBFDFE' },
  primaryButton: { minHeight: 41, alignItems: 'center', justifyContent: 'center', backgroundColor: '#008FD3', borderRadius: 10, paddingHorizontal: 14, marginTop: 10 },
  primaryText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  secondaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#D5E5ED', borderRadius: 10, marginTop: 8 },
  secondaryText: { color: '#008FD3', fontSize: 9, fontWeight: '800' },
  sectionTitle: { color: '#18334A', fontSize: 13, fontWeight: '900', marginVertical: 8 },
  rowCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 13, padding: 11, marginBottom: 8 },
  rowCopy: { flex: 1 },
  rowTitle: { color: '#28465B', fontSize: 10, fontWeight: '900' },
  rowSubtitle: { color: '#8697A3', fontSize: 8, lineHeight: 13, marginTop: 3 },
  remove: { color: '#B6443C', fontSize: 8, fontWeight: '800', padding: 6 },
  emptyText: { color: '#8193A3', fontSize: 9, backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12 },
  preferenceRow: { minHeight: 59, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 8, paddingTop: 8 },
  switchTrack: { width: 43, height: 25, borderRadius: 13, backgroundColor: '#DCE5EA', padding: 3, justifyContent: 'center' },
  switchTrackActive: { backgroundColor: '#B9E6F6' },
  switchThumb: { width: 19, height: 19, borderRadius: 10, backgroundColor: '#FFFFFF' },
  switchThumbActive: { alignSelf: 'flex-end', backgroundColor: '#008FD3' },
  languageRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 8, paddingTop: 8 },
  languageButton: { backgroundColor: '#E8F6FC', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9 },
  languageText: { color: '#008FD3', fontSize: 8, fontWeight: '900' },
  rewardCard: { backgroundColor: '#AD7B4A', borderRadius: 17, padding: 16, marginBottom: 12 },
  rewardLabel: { color: '#F7E5D2', fontSize: 7, letterSpacing: 0.8, fontWeight: '900' },
  rewardTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', marginTop: 5 },
  pointsRow: { flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 7 },
  pointsNumber: { color: '#FFFFFF', fontSize: 27, fontWeight: '900' },
  pointsUnit: { color: '#F7E5D2', fontSize: 9, fontWeight: '800' },
  rewardHint: { color: '#F7E5D2', fontSize: 8, lineHeight: 13, marginTop: 5 },
  progressTrack: { height: 6, borderRadius: 4, backgroundColor: '#93663E', marginTop: 12 },
  progressFill: { width: '3%', height: 6, borderRadius: 4, backgroundColor: '#FFFFFF' },
  actionRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 8, paddingTop: 8 },
  actionIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF6FC' },
  actionGlyph: { color: '#008FD3', fontSize: 18, fontWeight: '900' },
  arrow: { color: '#008FD3', fontSize: 22 },
  infoIcon: { width: 43, height: 43, borderRadius: 14, backgroundColor: '#EAF6FC', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  infoGlyph: { color: '#008FD3', fontSize: 22, fontWeight: '900' },
});
