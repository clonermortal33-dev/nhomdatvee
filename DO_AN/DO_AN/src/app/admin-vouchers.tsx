import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';

import { createAdminVoucher, listAdminVouchers, updateAdminVoucher, type Voucher, type VoucherInput } from '@/lib/admin-api';
import { formatVnd } from '@/lib/travel-data';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const BLUE = '#008FD3';
const INK = '#18334A';

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function defaultVoucher(): VoucherInput {
  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + 30);
  return {
    code: '',
    discountType: 'percent',
    discountValue: 10,
    minOrderVnd: 0,
    maxDiscountVnd: 0,
    usageLimit: 0,
    validFrom: localDate(today),
    validUntil: localDate(end),
    active: true,
  };
}

function discountLabel(voucher: Voucher) {
  return voucher.discountType === 'percent'
    ? `Giảm ${voucher.discountValue}%${voucher.maxDiscountVnd > 0 ? ` · tối đa ${formatVnd(voucher.maxDiscountVnd)}` : ''}`
    : `Giảm ${formatVnd(voucher.discountValue)}`;
}

export default function AdminVouchersScreen() {
  const responsive = useResponsiveLayout();
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [form, setForm] = useState<VoucherInput>(defaultVoucher);
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadVouchers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setVouchers(await listAdminVouchers());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải voucher.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadVouchers();
  }, [loadVouchers]));

  const setField = <K extends keyof VoucherInput>(key: K, value: VoucherInput[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const resetForm = () => {
    setEditingId('');
    setForm(defaultVoucher());
    setError('');
    setNotice('');
  };

  const saveVoucher = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const input = { ...form, code: form.code.trim().toUpperCase() };
      const saved = editingId
        ? await updateAdminVoucher(editingId, input)
        : await createAdminVoucher(input);
      setVouchers((current) => editingId
        ? current.map((voucher) => voucher.id === saved.id ? saved : voucher)
        : [saved, ...current]);
      setNotice(editingId ? `Đã cập nhật voucher ${saved.code}.` : `Đã tạo voucher ${saved.code}.`);
      setEditingId('');
      setForm(defaultVoucher());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể lưu voucher.');
    } finally {
      setSaving(false);
    }
  };

  const editVoucher = (voucher: Voucher) => {
    setEditingId(voucher.id);
    setForm({
      code: voucher.code,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      minOrderVnd: voucher.minOrderVnd,
      maxDiscountVnd: voucher.maxDiscountVnd,
      usageLimit: voucher.usageLimit,
      validFrom: voucher.validFrom,
      validUntil: voucher.validUntil,
      active: voucher.active,
    });
    setError('');
    setNotice('');
  };

  const toggleVoucher = async (voucher: Voucher) => {
    setUpdatingId(voucher.id);
    setError('');
    try {
      const updated = await updateAdminVoucher(voucher.id, { ...voucher, active: !voucher.active });
      setVouchers((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật trạng thái voucher.');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1120 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <View style={styles.header}>
          <View>
            <Pressable onPress={() => router.replace('/admin')} accessibilityRole="button"><Text style={styles.back}>‹  Bảng quản trị</Text></Pressable>
            <Text style={styles.eyebrow}>HUYCO TRAVEL · ADMIN</Text>
            <Text style={styles.title}>Voucher & ưu đãi</Text>
            <Text style={styles.subtitle}>Tạo mã giảm giá, đặt thời hạn và theo dõi lượt sử dụng.</Text>
          </View>
          <Pressable onPress={() => { void loadVouchers(); }} style={styles.refreshButton} accessibilityRole="button"><Text style={styles.refreshText}>Làm mới</Text></Pressable>
        </View>

        <View style={[styles.contentGrid, responsive.isDesktop && styles.contentGridDesktop]}>
          <View style={[styles.formCard, responsive.isDesktop && styles.formCardDesktop]}>
            <Text style={styles.formTitle}>{editingId ? 'Chỉnh sửa voucher' : 'Tạo voucher mới'}</Text>
            <Text style={styles.fieldLabel}>MÃ VOUCHER</Text>
            <TextInput value={form.code} onChangeText={(value) => setField('code', value.toUpperCase())} autoCapitalize="characters" placeholder="Ví dụ: HUYCOTRAVEL10" placeholderTextColor="#93A3AE" style={styles.input} maxLength={24} accessibilityLabel="Mã voucher" />

            <Text style={styles.fieldLabel}>KIỂU GIẢM GIÁ</Text>
            <View style={styles.typeRow}>
              <Pressable onPress={() => setField('discountType', 'percent')} style={[styles.typeButton, form.discountType === 'percent' && styles.typeButtonActive]} accessibilityRole="button"><Text style={[styles.typeText, form.discountType === 'percent' && styles.typeTextActive]}>Phần trăm</Text></Pressable>
              <Pressable onPress={() => setField('discountType', 'fixed')} style={[styles.typeButton, form.discountType === 'fixed' && styles.typeButtonActive]} accessibilityRole="button"><Text style={[styles.typeText, form.discountType === 'fixed' && styles.typeTextActive]}>Số tiền cố định</Text></Pressable>
            </View>

            <Text style={styles.fieldLabel}>{form.discountType === 'percent' ? 'PHẦN TRĂM GIẢM (1–100)' : 'SỐ TIỀN GIẢM (VND)'}</Text>
            <TextInput value={String(form.discountValue)} onChangeText={(value) => setField('discountValue', Number(value.replace(/\D/g, '')))} keyboardType="number-pad" style={styles.input} accessibilityLabel="Mức giảm voucher" />
            <Text style={styles.fieldLabel}>ĐƠN TỐI THIỂU (VND)</Text>
            <TextInput value={String(form.minOrderVnd)} onChangeText={(value) => setField('minOrderVnd', Number(value.replace(/\D/g, '')))} keyboardType="number-pad" style={styles.input} accessibilityLabel="Đơn tối thiểu" />
            {form.discountType === 'percent' ? <>
              <Text style={styles.fieldLabel}>GIẢM TỐI ĐA (VND, 0 = KHÔNG GIỚI HẠN)</Text>
              <TextInput value={String(form.maxDiscountVnd)} onChangeText={(value) => setField('maxDiscountVnd', Number(value.replace(/\D/g, '')))} keyboardType="number-pad" style={styles.input} accessibilityLabel="Mức giảm tối đa" />
            </> : null}
            <Text style={styles.fieldLabel}>SỐ LƯỢT DÙNG TỐI ĐA (0 = KHÔNG GIỚI HẠN)</Text>
            <TextInput value={String(form.usageLimit)} onChangeText={(value) => setField('usageLimit', Number(value.replace(/\D/g, '')))} keyboardType="number-pad" style={styles.input} accessibilityLabel="Giới hạn lượt dùng" />

            <View style={styles.dateRow}>
              <View style={styles.dateField}><Text style={styles.fieldLabel}>HIỆU LỰC TỪ</Text><TextInput value={form.validFrom} onChangeText={(value) => setField('validFrom', value)} placeholder="YYYY-MM-DD" style={styles.input} accessibilityLabel="Ngày bắt đầu voucher" /></View>
              <View style={styles.dateField}><Text style={styles.fieldLabel}>ĐẾN NGÀY</Text><TextInput value={form.validUntil} onChangeText={(value) => setField('validUntil', value)} placeholder="YYYY-MM-DD" style={styles.input} accessibilityLabel="Ngày kết thúc voucher" /></View>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            <View style={styles.formActions}>
              <Pressable disabled={saving} onPress={() => { void saveVoucher(); }} style={[styles.saveButton, saving && styles.disabled]} accessibilityRole="button">
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>{editingId ? 'Lưu thay đổi' : 'Tạo voucher'}</Text>}
              </Pressable>
              {editingId ? <Pressable onPress={resetForm} style={styles.cancelButton} accessibilityRole="button"><Text style={styles.cancelText}>Hủy sửa</Text></Pressable> : null}
            </View>
          </View>

          <View style={[styles.listSection, responsive.isDesktop && styles.listSectionDesktop]}>
            <View style={styles.listHeading}><View><Text style={styles.listTitle}>Danh sách voucher</Text><Text style={styles.listSubtitle}>{vouchers.length} mã trong hệ thống</Text></View></View>
            {loading ? (
              <View style={styles.state}><ActivityIndicator color={BLUE} /><Text style={styles.muted}>Đang tải voucher…</Text></View>
            ) : vouchers.length ? vouchers.map((voucher) => (
              <View key={voucher.id} style={styles.voucherCard}>
                <View style={styles.voucherHeader}>
                  <View style={styles.voucherHeadingCopy}><Text style={styles.voucherCode}>{voucher.code}</Text><Text style={styles.voucherDiscount}>{discountLabel(voucher)}</Text></View>
                  <View style={[styles.activeBadge, !voucher.active && styles.inactiveBadge]}><Text style={[styles.activeText, !voucher.active && styles.inactiveText]}>{voucher.active ? 'ĐANG BẬT' : 'ĐÃ TẮT'}</Text></View>
                </View>
                <Text style={styles.voucherMeta}>Đơn tối thiểu: {formatVnd(voucher.minOrderVnd)}</Text>
                <Text style={styles.voucherMeta}>Lượt dùng: {voucher.usedCount}/{voucher.usageLimit || '∞'}</Text>
                <Text style={styles.voucherMeta}>Thời hạn: {voucher.validFrom} → {voucher.validUntil}</Text>
                <View style={styles.voucherActions}>
                  <Pressable onPress={() => editVoucher(voucher)} style={styles.editButton} accessibilityRole="button"><Text style={styles.editText}>Sửa</Text></Pressable>
                  <Pressable disabled={updatingId === voucher.id} onPress={() => { void toggleVoucher(voucher); }} style={[styles.toggleButton, updatingId === voucher.id && styles.disabled]} accessibilityRole="button">
                    <Text style={styles.toggleText}>{updatingId === voucher.id ? 'Đang lưu…' : voucher.active ? 'Tắt mã' : 'Bật mã'}</Text>
                  </Pressable>
                </View>
              </View>
            )) : (
              <View style={styles.state}><Text style={styles.emptyTitle}>Chưa có voucher</Text><Text style={styles.muted}>Tạo mã ở biểu mẫu bên cạnh để khách có thể áp dụng tại bước đặt vé.</Text></View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  back: { color: BLUE, fontSize: 10, fontWeight: '800', paddingVertical: 6 },
  eyebrow: { color: BLUE, fontSize: 8, letterSpacing: 0.9, fontWeight: '900', marginTop: 8 },
  title: { color: INK, fontSize: 23, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 4 },
  refreshButton: { backgroundColor: '#E8F6FC', paddingHorizontal: 11, paddingVertical: 9, borderRadius: 10 },
  refreshText: { color: BLUE, fontSize: 9, fontWeight: '900' },
  contentGrid: { gap: 13 },
  contentGridDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  formCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 14 },
  formCardDesktop: { width: 360 },
  formTitle: { color: INK, fontSize: 13, fontWeight: '900', marginBottom: 13 },
  fieldLabel: { color: '#647D8E', fontSize: 7, letterSpacing: 0.5, fontWeight: '900', marginBottom: 5, marginTop: 7 },
  input: { minHeight: 39, borderWidth: 1, borderColor: '#DFE8EE', borderRadius: 9, paddingHorizontal: 10, color: INK, fontSize: 10, backgroundColor: '#FBFDFE' },
  typeRow: { flexDirection: 'row', gap: 7, marginBottom: 3 },
  typeButton: { flex: 1, minHeight: 35, alignItems: 'center', justifyContent: 'center', borderRadius: 9, borderWidth: 1, borderColor: '#E1E9EE', backgroundColor: '#FFFFFF' },
  typeButtonActive: { backgroundColor: '#EAF7FC', borderColor: '#B9E6F6' },
  typeText: { color: '#788A98', fontSize: 8, fontWeight: '800' },
  typeTextActive: { color: BLUE },
  dateRow: { flexDirection: 'row', gap: 8 },
  dateField: { flex: 1 },
  error: { color: '#A33F37', backgroundColor: '#FFF0EE', borderRadius: 9, padding: 9, fontSize: 8, lineHeight: 13, marginTop: 9 },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 9, padding: 9, fontSize: 8, marginTop: 9 },
  formActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  saveButton: { minHeight: 41, flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: BLUE, borderRadius: 10 },
  saveText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  cancelButton: { minHeight: 41, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#DFE8EE', borderRadius: 10, paddingHorizontal: 12 },
  cancelText: { color: '#647D8E', fontSize: 8, fontWeight: '800' },
  listSection: { gap: 9 },
  listSectionDesktop: { flex: 1 },
  listHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 1 },
  listTitle: { color: INK, fontSize: 13, fontWeight: '900' },
  listSubtitle: { color: '#8797A3', fontSize: 8, marginTop: 3 },
  voucherCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 14, padding: 12 },
  voucherHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 8 },
  voucherHeadingCopy: { flex: 1 },
  voucherCode: { color: INK, fontSize: 12, letterSpacing: 0.4, fontWeight: '900' },
  voucherDiscount: { color: '#27835C', fontSize: 9, fontWeight: '800', marginTop: 3 },
  activeBadge: { backgroundColor: '#E8F7EF', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 5 },
  inactiveBadge: { backgroundColor: '#EEF1F4' },
  activeText: { color: '#27835C', fontSize: 7, fontWeight: '900' },
  inactiveText: { color: '#748898' },
  voucherMeta: { color: '#718595', fontSize: 8, marginTop: 3 },
  voucherActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 10 },
  editButton: { borderWidth: 1, borderColor: '#CFE7F2', borderRadius: 8, paddingHorizontal: 11, paddingVertical: 6 },
  editText: { color: BLUE, fontSize: 8, fontWeight: '900' },
  toggleButton: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 8, paddingHorizontal: 11, paddingVertical: 6 },
  toggleText: { color: '#536E80', fontSize: 8, fontWeight: '900' },
  state: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: 7, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 13, padding: 16 },
  emptyTitle: { color: INK, fontSize: 11, fontWeight: '900' },
  muted: { color: '#8193A3', fontSize: 8, lineHeight: 13, textAlign: 'center' },
  disabled: { opacity: 0.55 },
});
