import { useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { formatVnd } from '@/lib/travel-data';

const BANK_BIN = '970407'; // Techcombank
const ACCOUNT_NUMBER = '19077806874012';
const ACCOUNT_DISPLAY = '1907 7806 8740 12';
const ACCOUNT_NAME = 'NGO NGUYEN XUAN Y';

function qrImageUrl(amount: number) {
  const query = `amount=${Math.round(amount)}&addInfo=${encodeURIComponent('HUYCOTRAVEL')}&accountName=${encodeURIComponent(ACCOUNT_NAME)}`;
  return `https://img.vietqr.io/image/${BANK_BIN}-${ACCOUNT_NUMBER}-compact2.png?${query}`;
}

export function BankTransferQr({ amount }: { amount: number }) {
  const [qrLoadError, setQrLoadError] = useState(false);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Quét mã chuyển khoản</Text>
      <Text style={styles.subtitle}>Techcombank · {ACCOUNT_DISPLAY}</Text>
      {qrLoadError
        ? <Text style={styles.loadError}>Chưa tải được mã QR. Bạn có thể dùng thông tin tài khoản bên dưới.</Text>
        : <Image
            source={{ uri: qrImageUrl(amount) }}
            contentFit="contain"
            accessibilityLabel="Mã QR chuyển khoản Techcombank"
            onError={() => setQrLoadError(true)}
            style={styles.qr}
          />}
      <View style={styles.details}>
        <Text style={styles.detailLabel}>NGƯỜI NHẬN</Text>
        <Text style={styles.detailValue}>{ACCOUNT_NAME}</Text>
        <Text style={styles.detailLabel}>SỐ TIỀN HIỂN THỊ TRÊN MÃ</Text>
        <Text style={styles.amount}>{formatVnd(amount)}</Text>
        <Text style={styles.detailLabel}>NỘI DUNG</Text>
        <Text style={styles.detailValue}>HUYCOTRAVEL</Text>
      </View>
      <Text style={styles.note}>Mã QR được tạo qua VietQR. Đây là bản demo; ứng dụng không kiểm tra giao dịch và chưa xác nhận thanh toán.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4EBF1', borderRadius: 15, padding: 14, marginTop: 12, alignItems: 'center' },
  title: { color: '#18334A', fontSize: 13, fontWeight: '900' },
  subtitle: { color: '#718595', fontSize: 9, marginTop: 5 },
  qr: { width: 240, height: 284, maxWidth: '100%', marginTop: 8 },
  loadError: { color: '#A87521', fontSize: 9, lineHeight: 14, textAlign: 'center', marginVertical: 14 },
  details: { width: '100%', borderTopWidth: 1, borderTopColor: '#ECF1F4', paddingTop: 11 },
  detailLabel: { color: '#8A9AA5', fontSize: 7, letterSpacing: 0.5, fontWeight: '900', marginTop: 8 },
  detailValue: { color: '#315166', fontSize: 10, fontWeight: '800', marginTop: 3 },
  amount: { color: '#E26C35', fontSize: 13, fontWeight: '900', marginTop: 3 },
  note: { color: '#7A919F', fontSize: 8, lineHeight: 13, textAlign: 'center', marginTop: 12 },
});
