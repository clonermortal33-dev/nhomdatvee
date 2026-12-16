import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { apiRequest, setSession, useAppSession, useSessionReady, type AppSession } from '@/lib/auth';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';
import { BackButton } from '@/components/back-button';

const BLUE = '#008FD3';
const INK = '#18334A';

export default function AdminScreen() {
  const session = useAppSession();
  const sessionReady = useSessionReady();
  const responsive = useResponsiveLayout();
  const isAdmin = session?.user.role === 'admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const flightsHref = {
    pathname: '/results' as const,
    params: { from: 'Hà Nội', to: 'TP. Hồ Chí Minh' },
  };

  const loginAsAdmin = async () => {
    if (loggingIn) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 8) {
      setLoginError('Nhập email hợp lệ và mật khẩu có ít nhất 8 ký tự.');
      return;
    }

    setLoggingIn(true);
    setLoginError('');
    try {
      const result = await apiRequest<AppSession>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      if (result.user.role !== 'admin') {
        setLoginError('Tài khoản này chưa được cấp quyền admin.');
        return;
      }
      await setSession(result);
      setPassword('');
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Không thể đăng nhập lúc này.');
    } finally {
      setLoggingIn(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={[styles.shell, responsive.isDesktop && styles.shellDesktop]}>
        <View style={[styles.sidebar, responsive.isDesktop && styles.sidebarDesktop]}>
          <View style={styles.brand}>
            <View style={styles.brandMark}><Text style={styles.brandGlyph}>✈</Text></View>
            <View>
              <Text style={styles.brandName}>Huyco Travel</Text>
              <Text style={styles.brandCaption}>KHU VỰC QUẢN TRỊ</Text>
            </View>
          </View>

          {isAdmin ? (
            <View style={[styles.menu, responsive.isDesktop && styles.menuDesktop]}>
              <View style={styles.activeMenuItem}><Text style={styles.activeMenuIcon}>▦</Text><Text style={styles.activeMenuText}>Tổng quan</Text></View>
              <Pressable onPress={() => router.push(flightsHref)} style={styles.menuItem} accessibilityRole="button"><Text style={styles.menuIcon}>✈</Text><Text style={styles.menuText}>Chuyến bay</Text></Pressable>
              <Pressable onPress={() => router.push('/tours')} style={styles.menuItem} accessibilityRole="button"><Text style={styles.menuIcon}>⌖</Text><Text style={styles.menuText}>Tour du lịch</Text></Pressable>
              <Pressable onPress={() => router.push('/admin-bookings')} style={styles.menuItem} accessibilityRole="button"><Text style={styles.menuIcon}>▣</Text><Text style={styles.menuText}>Đặt vé</Text></Pressable>
              <Pressable onPress={() => router.push('/tour-bookings')} style={styles.menuItem} accessibilityRole="button"><Text style={styles.menuIcon}>✓</Text><Text style={styles.menuText}>Đơn tour</Text></Pressable>
              <Pressable onPress={() => router.push('/admin-vouchers')} style={styles.menuItem} accessibilityRole="button"><Text style={styles.menuIcon}>%</Text><Text style={styles.menuText}>Voucher</Text></Pressable>
            </View>
          ) : null}

          <Pressable onPress={() => router.replace('/home')} style={styles.customerLink} accessibilityRole="button">
            <Text style={styles.customerLinkText}>←  Mở trang khách hàng</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { maxWidth: responsive.isDesktop ? 1160 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
          <BackButton fallback="/home" label="Quay lại trang trước" />
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>HUYCO TRAVEL · ADMIN</Text>
              <Text style={styles.title}>Không gian quản trị</Text>
              <Text style={styles.subtitle}>Quản lý nội dung hiển thị trên trang khách hàng.</Text>
            </View>
            {isAdmin ? <View style={styles.accountBadge}><Text style={styles.accountInitial}>{session.user.name.slice(0, 1).toUpperCase()}</Text><Text numberOfLines={1} style={styles.accountName}>{session.user.name}</Text></View> : null}
          </View>

          {!sessionReady ? (
            <View style={styles.stateCard}><ActivityIndicator color={BLUE} /><Text style={styles.stateText}>Đang kiểm tra quyền quản trị…</Text></View>
          ) : isAdmin ? (
            <>
              <View style={styles.welcomeCard}>
                <View style={styles.welcomeCopy}>
                  <Text style={styles.welcomeEyebrow}>BẢNG ĐIỀU KHIỂN</Text>
                  <Text style={styles.welcomeTitle}>Xin chào, {session.user.name}</Text>
                  <Text style={styles.welcomeText}>Chọn khu vực bạn muốn quản lý. Các thay đổi sẽ được dùng cho nội dung demo của Huyco Travel.</Text>
                </View>
                <Text style={styles.welcomePlane}>✈</Text>
              </View>

              <Text style={styles.sectionTitle}>Quản lý nội dung</Text>
              <View style={[styles.cardGrid, responsive.isDesktop && styles.cardGridDesktop]}>
                <Pressable onPress={() => router.push(flightsHref)} style={[styles.managementCard, responsive.isDesktop && styles.managementCardDesktop]} accessibilityRole="button">
                  <View style={[styles.cardIcon, styles.flightIcon]}><Text style={styles.cardGlyph}>✈</Text></View>
                  <Text style={styles.cardTitle}>Chuyến bay</Text>
                  <Text style={styles.cardDescription}>Xem danh sách chuyến bay mẫu, thêm mới, chỉnh sửa hoặc xóa.</Text>
                  <Text style={styles.cardAction}>Mở quản lý chuyến bay  ›</Text>
                </Pressable>
                <Pressable onPress={() => router.push('/tours')} style={[styles.managementCard, responsive.isDesktop && styles.managementCardDesktop]} accessibilityRole="button">
                  <View style={[styles.cardIcon, styles.tourIcon]}><Text style={[styles.cardGlyph, styles.tourGlyph]}>⌖</Text></View>
                  <Text style={styles.cardTitle}>Tour du lịch</Text>
                  <Text style={styles.cardDescription}>Thêm, sửa, xóa tour trong nước và nước ngoài; cập nhật lịch trình, hình ảnh và giá.</Text>
                  <Text style={styles.cardAction}>Mở quản lý tour  ›</Text>
                </Pressable>
                <Pressable onPress={() => router.push('/admin-content')} style={[styles.managementCard, responsive.isDesktop && styles.managementCardDesktop]} accessibilityRole="button">
                  <View style={[styles.cardIcon, styles.flightIcon]}><Text style={styles.cardGlyph}>▤</Text></View>
                  <Text style={styles.cardTitle}>Dịch vụ & nội dung</Text>
                  <Text style={styles.cardDescription}>Thêm, sửa, bật/tắt hoặc xóa khách sạn, hoạt động, phương tiện, combo, điểm đến, ưu đãi và banner.</Text>
                  <Text style={styles.cardAction}>Mở trình quản lý nội dung  ›</Text>
                </Pressable>
                <Pressable onPress={() => router.push('/admin-bookings')} style={[styles.managementCard, responsive.isDesktop && styles.managementCardDesktop]} accessibilityRole="button">
                  <View style={[styles.cardIcon, styles.bookingIcon]}><Text style={[styles.cardGlyph, styles.bookingGlyph]}>▣</Text></View>
                  <Text style={styles.cardTitle}>Đặt vé</Text>
                  <Text style={styles.cardDescription}>Xem thông tin đặt chỗ tài khoản và cập nhật trạng thái hủy.</Text>
                  <Text style={styles.cardAction}>Mở quản lý đặt vé  ›</Text>
                </Pressable>
                <Pressable onPress={() => router.push('/tour-bookings')} style={[styles.managementCard, responsive.isDesktop && styles.managementCardDesktop]} accessibilityRole="button">
                  <View style={[styles.cardIcon, styles.tourIcon]}><Text style={[styles.cardGlyph, styles.tourGlyph]}>✓</Text></View>
                  <Text style={styles.cardTitle}>Đơn đặt tour</Text>
                  <Text style={styles.cardDescription}>Xem thông tin khách và duyệt hoặc hủy yêu cầu đặt tour.</Text>
                  <Text style={styles.cardAction}>Mở quản lý đơn tour  ›</Text>
                </Pressable>
                <Pressable onPress={() => router.push('/admin-vouchers')} style={[styles.managementCard, responsive.isDesktop && styles.managementCardDesktop]} accessibilityRole="button">
                  <View style={[styles.cardIcon, styles.voucherIcon]}><Text style={[styles.cardGlyph, styles.voucherGlyph]}>%</Text></View>
                  <Text style={styles.cardTitle}>Voucher & ưu đãi</Text>
                  <Text style={styles.cardDescription}>Tạo mã giảm giá, thiết lập thời hạn và giới hạn lượt sử dụng.</Text>
                  <Text style={styles.cardAction}>Mở quản lý voucher  ›</Text>
                </Pressable>
              </View>

              <View style={styles.demoNotice}>
                <Text style={styles.noticeGlyph}>ⓘ</Text>
                <Text style={styles.noticeText}>Các thay đổi về chuyến bay, tour, dịch vụ, ưu đãi và banner được lưu trên máy chủ. Đặt chỗ vẫn là dữ liệu mô phỏng, không có giao dịch đặt vé hoặc thu tiền thật.</Text>
              </View>
            </>
          ) : (
            <View style={styles.accessCard}>
              <View style={styles.accessIcon}><Text style={styles.accessGlyph}>⌑</Text></View>
              <Text style={styles.accessTitle}>{session ? 'Tài khoản chưa có quyền quản trị' : 'Đăng nhập quản trị'}</Text>
              <Text style={styles.accessText}>{session ? 'Tài khoản hiện tại chưa có quyền admin. Hãy cấp quyền bằng lệnh npm run admin:grant trong thư mục BACKEND hoặc đăng nhập bằng một tài khoản admin khác.' : 'Đăng nhập trực tiếp tại đây bằng tài khoản đã được cấp quyền admin.'}</Text>
              <View style={styles.loginForm}>
                <Text style={styles.loginLabel}>EMAIL</Text>
                <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" placeholder="admin@email.com" placeholderTextColor="#93A3AE" style={styles.loginInput} accessibilityLabel="Email admin" />
                <Text style={styles.loginLabel}>MẬT KHẨU</Text>
                <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Ít nhất 8 ký tự" placeholderTextColor="#93A3AE" style={styles.loginInput} accessibilityLabel="Mật khẩu admin" />
                {loginError ? <Text style={styles.loginError} accessibilityRole="alert">{loginError}</Text> : null}
                <Pressable disabled={loggingIn} onPress={() => { void loginAsAdmin(); }} style={[styles.primaryButton, loggingIn && styles.disabled]} accessibilityRole="button">
                  {loggingIn ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Đăng nhập quản trị</Text>}
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  shell: { flex: 1 },
  shellDesktop: { flexDirection: 'row' },
  sidebar: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E4ECF1', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sidebarDesktop: { width: 238, borderBottomWidth: 0, borderRightWidth: 1, borderRightColor: '#E4ECF1', paddingHorizontal: 16, paddingVertical: 22, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 38, height: 38, borderRadius: 13, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  brandGlyph: { color: '#FFFFFF', fontSize: 20 },
  brandName: { color: INK, fontSize: 14, fontWeight: '900' },
  brandCaption: { color: '#8294A1', fontSize: 7, letterSpacing: 0.8, fontWeight: '900', marginTop: 3 },
  menu: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  menuDesktop: { flexDirection: 'column', alignItems: 'stretch', marginTop: 29, gap: 7 },
  menuItem: { minHeight: 39, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, borderRadius: 10 },
  menuIcon: { color: '#71899A', fontSize: 15, width: 20, textAlign: 'center' },
  menuText: { color: '#657D8E', fontSize: 10, fontWeight: '800' },
  activeMenuItem: { minHeight: 39, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 8, borderRadius: 10, backgroundColor: '#EAF7FC' },
  activeMenuIcon: { color: BLUE, fontSize: 15, width: 20, textAlign: 'center' },
  activeMenuText: { color: BLUE, fontSize: 10, fontWeight: '900' },
  customerLink: { paddingHorizontal: 8, paddingVertical: 10 },
  customerLinkText: { color: '#688091', fontSize: 9, fontWeight: '800' },
  content: { width: '100%', alignSelf: 'center', paddingTop: 22, paddingBottom: 40, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 20 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  title: { color: INK, fontSize: 24, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#8193A3', fontSize: 10, lineHeight: 15, marginTop: 5 },
  accountBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 12, borderWidth: 1, borderColor: '#E4ECF1', backgroundColor: '#FFFFFF', padding: 6, maxWidth: 170 },
  accountInitial: { width: 27, height: 27, borderRadius: 9, backgroundColor: '#DFF3FA', color: BLUE, textAlign: 'center', textAlignVertical: 'center', fontSize: 12, fontWeight: '900', overflow: 'hidden' },
  accountName: { flexShrink: 1, color: '#536E80', fontSize: 9, fontWeight: '800' },
  welcomeCard: { minHeight: 145, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden', backgroundColor: '#087EB6', borderRadius: 20, padding: 20, marginBottom: 23 },
  welcomeCopy: { flex: 1, maxWidth: 570 },
  welcomeEyebrow: { color: '#C8F2FE', fontSize: 8, letterSpacing: 0.9, fontWeight: '900' },
  welcomeTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900', marginTop: 7 },
  welcomeText: { color: '#D8F4FE', fontSize: 9, lineHeight: 15, marginTop: 6 },
  welcomePlane: { color: '#FFFFFF', opacity: 0.8, fontSize: 43, transform: [{ rotate: '-12deg' }], paddingHorizontal: 10 },
  sectionTitle: { color: INK, fontSize: 14, fontWeight: '900', marginBottom: 10 },
  cardGrid: { gap: 10 },
  cardGridDesktop: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch' },
  managementCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 15 },
  managementCardDesktop: { width: '48%', flexGrow: 1 },
  cardIcon: { width: 37, height: 37, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 11 },
  flightIcon: { backgroundColor: '#E8F6FC' },
  tourIcon: { backgroundColor: '#FFF3E2' },
  bookingIcon: { backgroundColor: '#E9F6EE' },
  voucherIcon: { backgroundColor: '#F3EAFE' },
  cardGlyph: { color: BLUE, fontSize: 19, fontWeight: '900' },
  tourGlyph: { color: '#D28A25' },
  bookingGlyph: { color: '#3A9367' },
  voucherGlyph: { color: '#8153B2' },
  cardTitle: { color: INK, fontSize: 13, fontWeight: '900' },
  cardDescription: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 5 },
  cardAction: { color: BLUE, fontSize: 9, fontWeight: '900', marginTop: 14 },
  demoNotice: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#EAF6FC', borderRadius: 12, padding: 11, marginTop: 15 },
  noticeGlyph: { color: '#52849D', fontSize: 11 },
  noticeText: { color: '#638193', flex: 1, fontSize: 8, lineHeight: 13 },
  stateCard: { minHeight: 120, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18 },
  stateText: { color: '#8193A3', fontSize: 11, lineHeight: 17, textAlign: 'center' },
  accessCard: { alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 19, padding: 20, marginTop: 12 },
  accessIcon: { width: 54, height: 54, borderRadius: 19, backgroundColor: '#EAF7FC', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  accessGlyph: { color: BLUE, fontSize: 29, fontWeight: '800' },
  accessTitle: { color: INK, fontSize: 15, fontWeight: '900', textAlign: 'center' },
  accessText: { color: '#8193A3', fontSize: 10, lineHeight: 16, textAlign: 'center', maxWidth: 430, marginTop: 7 },
  loginForm: { width: '100%', maxWidth: 430, marginTop: 15 },
  loginLabel: { color: '#526B7D', fontSize: 8, letterSpacing: 0.6, fontWeight: '900', marginBottom: 6 },
  loginInput: { minHeight: 43, borderWidth: 1, borderColor: '#DFE8EE', borderRadius: 11, paddingHorizontal: 11, color: INK, fontSize: 11, backgroundColor: '#FBFDFE', marginBottom: 11 },
  loginError: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 10, padding: 9, fontSize: 9, lineHeight: 14, marginBottom: 8 },
  primaryButton: { minHeight: 43, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 11, paddingHorizontal: 17, marginTop: 15 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  disabled: { opacity: 0.62 },
});
