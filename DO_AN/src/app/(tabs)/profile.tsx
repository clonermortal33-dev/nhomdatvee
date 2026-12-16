import { useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';

import { apiRequest, resolveApiAssetUrl, type AppSession, setSession, useAppSession, useSessionReady } from '@/lib/auth';
import { uploadAccountAvatar } from '@/lib/image-upload';
import { cleanVietnamesePhoneInput, isVietnamesePhoneNumber } from '@/lib/phone';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

type AuthMode = 'login' | 'register';

export default function AccountScreen() {
  const responsive = useResponsiveLayout();
  const { reauth } = useLocalSearchParams<{ reauth?: string }>();
  const isReauth = reauth === '1';
  const session = useAppSession();
  const sessionReady = useSessionReady();
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [notice, setNotice] = useState('');
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const showError = (message: string) => {
    setNotice(message);
    setNoticeIsError(true);
  };

  const submitAuth = async () => {
    if (busy) return;
    const registering = mode === 'register';
    if (registering && name.trim().length < 2) { showError('Nhập họ tên gồm ít nhất 2 ký tự.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { showError('Nhập địa chỉ email hợp lệ.'); return; }
    if (password.length < 8) { showError('Mật khẩu cần có ít nhất 8 ký tự.'); return; }
    if (registering && phone && !isVietnamesePhoneNumber(phone)) { showError('Số điện thoại cần có 10 chữ số và bắt đầu bằng 0, ví dụ 0937881148.'); return; }
    setBusy(true);
    setNotice('');
    setNoticeIsError(false);
    try {
      const result = await apiRequest<AppSession>(registering ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        body: registering ? { name: name.trim(), email: email.trim(), password, phone } : { email: email.trim(), password },
      });
      await setSession(result);
      setPassword('');
      setNotice(registering ? 'Tài khoản đã được tạo.' : 'Bạn đã đăng nhập.');
      setNoticeIsError(false);
      if (isReauth) router.replace('/profile');
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Không thể đăng nhập lúc này.');
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); } catch { /* The session can expire while the app is closed. */ }
    await setSession(null);
    setNotice('Bạn đã đăng xuất.');
    setNoticeIsError(false);
  };

  const chooseAvatar = async () => {
    if (!session || avatarUploading) return;
    setNotice('');
    setNoticeIsError(false);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showError('Hãy cấp quyền truy cập album ảnh để chọn ảnh đại diện.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) {
        showError('Không đọc được ảnh đã chọn. Vui lòng thử lại.');
        return;
      }
      if (asset.fileSize != null && asset.fileSize > 10 * 1024 * 1024) {
        showError('Ảnh đại diện không được vượt quá 10 MB.');
        return;
      }

      setAvatarUploading(true);
      const avatarUrl = await uploadAccountAvatar(asset);
      await setSession({ ...session, user: { ...session.user, avatarUrl } });
      setNotice('Đã cập nhật ảnh đại diện.');
    } catch (error) {
      showError(error instanceof Error ? error.message : 'Không thể cập nhật ảnh đại diện.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const openMemberTool = (tool: string) => router.push({ pathname: '/member-tools', params: { tool } });
  const menuItems = (items: { icon: string; title: string; sub: string; tool: string; tone?: string }[]) => items.map((item) => (
    <Pressable key={item.tool} onPress={() => openMemberTool(item.tool)} style={styles.menuCard} accessibilityRole="button">
      <View style={[styles.menuIcon, { backgroundColor: item.tone || '#EAF7FC' }]}><Text style={styles.menuGlyph}>{item.icon}</Text></View>
      <View style={styles.menuCopy}><Text style={styles.menuTitle}>{item.title}</Text><Text style={styles.menuSub}>{item.sub}</Text></View>
      <Text style={styles.menuArrow}>›</Text>
    </Pressable>
  ));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 960 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.profileOrb}><Text style={styles.profileGlyph}>◉</Text></View>
            <Text style={styles.kicker}>HUYCO TRAVEL</Text>
            <Text style={styles.title}>Tài khoản</Text>
            <Text style={styles.subtitle}>Quản lý thông tin và những chuyến đi của bạn.</Text>
          </View>

          {notice ? <Text style={[styles.notice, noticeIsError && styles.errorNotice]} accessibilityRole={noticeIsError ? 'alert' : 'text'}>{notice}</Text> : null}
          {!session && !sessionReady && !isReauth ? (
            <View style={styles.loading}><ActivityIndicator color="#008FD3" /><Text style={styles.muted}>Đang khôi phục phiên đăng nhập…</Text></View>
          ) : !session || isReauth ? (
            <View style={[styles.authCard, responsive.isTablet && styles.authCardCentered]}>
              <View style={styles.segment}>
                {(['login', 'register'] as const).map((item) => <Pressable key={item} onPress={() => { setMode(item); setNotice(''); setNoticeIsError(false); }} style={[styles.segmentButton, mode === item && styles.segmentButtonActive]} accessibilityRole="button"><Text style={[styles.segmentText, mode === item && styles.segmentTextActive]}>{item === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</Text></Pressable>)}
              </View>
              <Text style={styles.cardTitle}>{mode === 'login' ? 'Chào mừng bạn trở lại' : 'Tạo tài khoản Huyco Travel'}</Text>
              {mode === 'register' && <><Text style={styles.inputLabel}>HỌ VÀ TÊN</Text><TextInput value={name} onChangeText={setName} autoCapitalize="words" placeholder="Tên của bạn" placeholderTextColor="#93A3AE" style={styles.input} /></>}
              <Text style={styles.inputLabel}>EMAIL</Text><TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="ban@email.com" placeholderTextColor="#93A3AE" style={styles.input} />
              {mode === 'register' && <><Text style={styles.inputLabel}>SỐ ĐIỆN THOẠI (KHÔNG BẮT BUỘC)</Text><TextInput value={phone} onChangeText={(value) => setPhone(cleanVietnamesePhoneInput(value))} keyboardType="phone-pad" maxLength={10} placeholder="0937881148" placeholderTextColor="#93A3AE" style={styles.input} /></>}
              <Text style={styles.inputLabel}>MẬT KHẨU</Text><TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Ít nhất 8 ký tự" placeholderTextColor="#93A3AE" style={styles.input} />
              <Pressable disabled={busy} onPress={() => { void submitAuth(); }} style={[styles.primaryButton, busy && styles.disabled]} accessibilityRole="button" accessibilityLabel={mode === 'login' ? 'Đăng nhập' : 'Đăng ký'} hitSlop={6}>
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}</Text>}
              </Pressable>
              <Text style={styles.formHint}>Đăng nhập là tùy chọn; vé khách lưu trên thiết bị, vé tài khoản lưu trên máy chủ demo.</Text>
            </View>
          ) : (
            <>
              <View style={styles.profileCard}>
                <Pressable disabled={avatarUploading} onPress={() => { void chooseAvatar(); }} style={styles.avatar} accessibilityRole="button" accessibilityLabel="Đổi ảnh đại diện">
                  {session.user.avatarUrl
                    ? <Image source={{ uri: resolveApiAssetUrl(session.user.avatarUrl) }} style={styles.avatarImage} />
                    : <Text style={styles.avatarText}>{session.user.name.slice(0, 1).toUpperCase()}</Text>}
                  <View style={styles.avatarEditBadge}>{avatarUploading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.avatarEditGlyph}>✎</Text>}</View>
                </Pressable>
                <View style={styles.profileCopy}><Text style={styles.profileName}>{session.user.name}</Text><Text style={styles.profileEmail}>{session.user.email}</Text><Text style={styles.profileAvatarHint}>Nhấn ảnh để đổi avatar</Text></View>
                <View style={styles.memberBadge}><Text style={styles.memberBadgeText}>{session.user.role === 'admin' ? 'ADMIN' : 'THÀNH VIÊN'}</Text></View>
              </View>
              <Pressable onPress={() => router.push({ pathname: '/profile', params: { reauth: '1' } })} style={styles.switchAccount} accessibilityRole="button">
                <Text style={styles.switchAccountText}>Đăng nhập lại hoặc dùng tài khoản khác</Text>
              </Pressable>
              <View style={styles.memberCard}>
                <View style={styles.memberTop}><View><Text style={styles.memberEyebrow}>HUYCO TRAVEL PRIORITY</Text><Text style={styles.memberTitle}>Bronze Member</Text></View><Text style={styles.memberMedal}>★</Text></View>
                <View style={styles.memberBottom}><Text style={styles.memberPoints}>0 Xu demo</Text><Pressable onPress={() => openMemberTool('rewards')} style={styles.memberLink}><Text style={styles.memberLinkText}>Quyền lợi ›</Text></Pressable></View>
                <Text style={styles.memberHint}>Điểm và hạng thành viên chỉ là minh họa, chưa có quy đổi thật.</Text>
              </View>
            </>
          )}

          <Text style={styles.menuHeading}>Thanh toán & Hoàn tiền</Text>
          <Pressable onPress={() => router.push('/bookings')} style={styles.menuCard} accessibilityRole="button">
            <View style={[styles.menuIcon, { backgroundColor: '#EAF7FC' }]}><Text style={styles.menuGlyph}>▣</Text></View>
            <View style={styles.menuCopy}><Text style={styles.menuTitle}>Tất cả giao dịch</Text><Text style={styles.menuSub}>Vé máy bay, khách sạn và dịch vụ đã lưu</Text></View>
            <Text style={styles.menuArrow}>›</Text>
          </Pressable>
          {menuItems([
            { icon: '↺', title: 'Số dư & trạng thái hoàn tiền', sub: 'Theo dõi yêu cầu hoàn tiền', tool: 'refunds' },
            { icon: '▤', title: 'Thanh toán', sub: 'Phương thức thanh toán đã lưu', tool: 'payments' },
          ])}

          <Text style={styles.menuHeading}>Phần thưởng của tôi</Text>
          {menuItems([
            { icon: '▱', title: 'Mã giảm giá của tôi', sub: 'Xem ưu đãi và mã đã lưu', tool: 'vouchers', tone: '#FFF3E2' },
            { icon: '％', title: 'Reward Zone', sub: 'Xem tiến độ và quyền lợi thành viên', tool: 'rewards', tone: '#F3EAFE' },
            { icon: '↗', title: 'Travel Affiliate', sub: 'Chia sẻ ý tưởng du lịch với bạn bè', tool: 'affiliate' },
            { icon: '◉', title: '0 Xu', sub: 'Điểm thưởng demo', tool: 'points', tone: '#FFF8DC' },
            { icon: '⚑', title: 'Nhiệm vụ của tôi', sub: 'Theo dõi hoạt động du lịch', tool: 'tasks' },
          ])}

          <Text style={styles.menuHeading}>Tính năng thành viên</Text>
          <Pressable onPress={() => router.push('/saved')} style={styles.menuCard} accessibilityRole="button">
            <View style={[styles.menuIcon, { backgroundColor: '#F3EAFE' }]}><Text style={styles.menuGlyph}>▧</Text></View>
            <View style={styles.menuCopy}><Text style={styles.menuTitle}>Bộ sưu tập đã lưu</Text><Text style={styles.menuSub}>Sắp xếp khách sạn và điểm đến yêu thích</Text></View>
            <Text style={styles.menuArrow}>›</Text>
          </Pressable>
          {menuItems([
            { icon: '☷', title: 'Thông tin hành khách', sub: 'Lưu thông tin liên hệ trên thiết bị', tool: 'passengers' },
            { icon: '⚙', title: 'Cài đặt', sub: 'Tùy chỉnh thông báo và lựa chọn', tool: 'settings' },
          ])}

          <Text style={styles.menuHeading}>Hỗ trợ</Text>
          {menuItems([
            { icon: '?', title: 'Trung tâm hỗ trợ', sub: 'Câu hỏi thường gặp và trợ giúp', tool: 'support' },
            { icon: '☏', title: 'Liên hệ chúng tôi', sub: 'Thông tin liên hệ hỗ trợ khách hàng', tool: 'contact' },
          ])}

          {session?.user.role === 'admin' ? <Pressable onPress={() => router.push('/admin')} style={styles.menuCard}><View style={[styles.menuIcon, { backgroundColor: '#EAF7FC' }]}><Text style={styles.menuGlyph}>⚙</Text></View><View style={styles.menuCopy}><Text style={styles.menuTitle}>Quản trị Huyco Travel</Text><Text style={styles.menuSub}>Quản lý chuyến bay, đặt chỗ và voucher</Text></View><Text style={styles.menuArrow}>›</Text></Pressable> : null}

          {session ? <Pressable onPress={() => { void logout(); }} style={styles.logoutButton}><Text style={styles.logoutText}>Đăng xuất</Text></Pressable> : null}
          <Text style={styles.version}>Huyco Travel · Bản demo đặt vé 1.0</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 17, paddingBottom: 45 },
  header: { alignItems: 'center', marginBottom: 17 },
  profileOrb: { width: 67, height: 67, borderRadius: 24, backgroundColor: '#DFF3FA', alignItems: 'center', justifyContent: 'center', marginBottom: 11 },
  profileGlyph: { color: '#008FD3', fontSize: 38, fontWeight: '700' },
  kicker: { color: '#008FD3', fontSize: 8, letterSpacing: 1.4, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 25, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8294A1', fontSize: 10, marginTop: 5, textAlign: 'center' },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', padding: 10, borderRadius: 11, fontSize: 10, lineHeight: 15, marginBottom: 11 },
  errorNotice: { color: '#A33F37', backgroundColor: '#FFF0EE' },
  loading: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: 9 },
  muted: { color: '#8294A1', fontSize: 10 },
  authCard: { backgroundColor: '#FFFFFF', borderRadius: 19, borderWidth: 1, borderColor: '#E4ECF1', padding: 15 },
  authCardCentered: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: '#F0F5F8', marginBottom: 16 },
  segmentButton: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  segmentButtonActive: { backgroundColor: '#FFFFFF', shadowColor: '#18334A', shadowOpacity: 0.07, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segmentText: { color: '#7C8E9B', fontSize: 10, fontWeight: '800' },
  segmentTextActive: { color: '#0087C7', fontWeight: '900' },
  cardTitle: { color: '#18334A', fontSize: 15, fontWeight: '900', marginBottom: 13 },
  inputLabel: { color: '#738A99', fontSize: 8, letterSpacing: 0.6, fontWeight: '900', marginBottom: 6 },
  input: { minHeight: 43, borderWidth: 1, borderColor: '#E0E8ED', borderRadius: 11, backgroundColor: '#FBFDFE', paddingHorizontal: 11, color: '#18334A', fontSize: 11, marginBottom: 11 },
  primaryButton: { minHeight: 45, borderRadius: 12, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  disabled: { opacity: 0.62 },
  formHint: { color: '#92A0AA', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 9 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5EDF2' },
  avatar: { width: 45, height: 45, borderRadius: 16, backgroundColor: '#DFF3FA', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 16 },
  avatarEditBadge: { position: 'absolute', right: -3, bottom: -3, width: 18, height: 18, borderRadius: 7, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFFFFF' },
  avatarEditGlyph: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  avatarText: { color: '#0087C7', fontSize: 19, fontWeight: '900' },
  profileCopy: { flex: 1 },
  profileName: { color: '#18334A', fontSize: 13, fontWeight: '900' },
  profileEmail: { color: '#8495A1', fontSize: 9, marginTop: 4 },
  profileAvatarHint: { color: '#0087C7', fontSize: 8, marginTop: 4 },
  memberCard: { backgroundColor: '#AD7B4A', borderRadius: 16, padding: 13, marginTop: 11 },
  memberTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  memberEyebrow: { color: '#F7E5D2', fontSize: 7, letterSpacing: 0.6, fontWeight: '900' },
  memberTitle: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', marginTop: 4 },
  memberMedal: { color: '#FFE5A8', fontSize: 24 },
  memberBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  memberPoints: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  memberLink: { backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9 },
  memberLinkText: { color: '#946438', fontSize: 8, fontWeight: '900' },
  memberHint: { color: '#F7E5D2', fontSize: 7, lineHeight: 11, marginTop: 7 },
  switchAccount: { alignSelf: 'flex-end', paddingVertical: 10, paddingHorizontal: 4 },
  switchAccountText: { color: '#0087C7', fontSize: 9, fontWeight: '800' },
  memberBadge: { backgroundColor: '#EAF7FC', paddingHorizontal: 7, paddingVertical: 5, borderRadius: 7 },
  memberBadgeText: { color: '#1688BB', fontSize: 6, fontWeight: '900', letterSpacing: 0.3 },
  menuHeading: { color: '#18334A', fontSize: 13, fontWeight: '900', marginTop: 21, marginBottom: 9 },
  menuCard: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6EDF2', borderRadius: 15, paddingHorizontal: 11, marginBottom: 8 },
  menuIcon: { width: 37, height: 37, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  menuGlyph: { color: '#008FD3', fontSize: 21, fontWeight: '800' },
  menuCopy: { flex: 1 },
  menuTitle: { color: '#28465B', fontSize: 10, fontWeight: '900' },
  menuSub: { color: '#8697A3', fontSize: 8, marginTop: 4 },
  menuArrow: { color: '#92A1AA', fontSize: 23 },
  logoutButton: { minHeight: 43, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: '#E1E9EE', backgroundColor: '#FFFFFF', marginTop: 8 },
  logoutText: { color: '#BB6154', fontSize: 10, fontWeight: '900' },
  version: { color: '#A1AEB7', fontSize: 8, textAlign: 'center', marginTop: 18 },
});
