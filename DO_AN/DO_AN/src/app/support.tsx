import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

const FAQ = [
  { question: 'Đây có phải là vé máy bay thật không?', answer: 'Không. Chuyến bay, hãng và giá vé trong ứng dụng là dữ liệu minh họa để trải nghiệm luồng đặt chỗ.' },
  { question: 'Tôi xem mã đặt chỗ ở đâu?', answer: 'Mở tab Vé của tôi. Vé khách được lưu trên thiết bị; vé của tài khoản đăng nhập được lưu trên máy chủ demo.' },
  { question: 'Thanh toán có bị trừ tiền không?', answer: 'Không. Ứng dụng chưa kết nối cổng thanh toán hoặc hãng bay nên không phát sinh giao dịch.' },
];

export default function SupportScreen() {
  const responsive = useResponsiveLayout();
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 960 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Pressable onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹  Quay lại</Text></Pressable>
        <View style={styles.hero}>
          <View style={styles.icon}><Text style={styles.iconText}>?</Text></View>
          <Text style={styles.kicker}>HUYCO TRAVEL</Text>
          <Text style={styles.title}>Trung tâm hỗ trợ</Text>
          <Text style={styles.subtitle}>Tìm câu trả lời nhanh về hành trình và tính năng đặt vé mẫu.</Text>
        </View>
        <Text style={styles.sectionTitle}>Câu hỏi thường gặp</Text>
        {FAQ.map((item, index) => (
          <Pressable key={item.question} onPress={() => setOpenIndex(openIndex === index ? null : index)} style={styles.faqCard}>
            <View style={styles.questionRow}><Text style={styles.question}>{item.question}</Text><Text style={styles.arrow}>{openIndex === index ? '−' : '+'}</Text></View>
            {openIndex === index ? <Text style={styles.answer}>{item.answer}</Text> : null}
          </Pressable>
        ))}
        <View style={styles.contactCard}>
          <Text style={styles.contactIcon}>✉</Text>
          <Text style={styles.contactTitle}>Bạn cần hỗ trợ thêm?</Text>
          <Text style={styles.contactText}>Đây là bản demo giao diện. Các kênh chăm sóc khách hàng thật sẽ được kết nối khi triển khai dịch vụ.</Text>
          <Pressable onPress={() => router.push('/home')} style={styles.button}><Text style={styles.buttonText}>Quay về tìm vé</Text></Pressable>
        </View>
        <Text style={styles.version}>Huyco Travel · Bản demo đặt vé</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 12, paddingBottom: 40 },
  back: { alignSelf: 'flex-start', paddingVertical: 6, paddingRight: 12 },
  backText: { color: '#008FD3', fontSize: 11, fontWeight: '900' },
  hero: { alignItems: 'center', paddingVertical: 20, marginBottom: 14 },
  icon: { width: 58, height: 58, borderRadius: 21, backgroundColor: '#E1F3F9', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  iconText: { color: '#008FD3', fontSize: 31, fontWeight: '900' },
  kicker: { color: '#008FD3', fontSize: 8, fontWeight: '900', letterSpacing: 1.2 },
  title: { color: '#18334A', fontSize: 24, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A0', fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 6, maxWidth: 290 },
  sectionTitle: { color: '#18334A', fontSize: 14, fontWeight: '900', marginBottom: 9 },
  faqCard: { borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 14, padding: 13, backgroundColor: '#FFFFFF', marginBottom: 8 },
  questionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  question: { color: '#29485D', fontSize: 10, fontWeight: '900', flex: 1, lineHeight: 16 },
  arrow: { color: '#008FD3', fontSize: 18, fontWeight: '700' },
  answer: { color: '#788D9B', fontSize: 9, lineHeight: 15, marginTop: 9, paddingRight: 15 },
  contactCard: { backgroundColor: '#E9F6FC', borderRadius: 17, alignItems: 'center', padding: 17, marginTop: 12 },
  contactIcon: { color: '#008FD3', fontSize: 22, marginBottom: 7 },
  contactTitle: { color: '#20465E', fontSize: 12, fontWeight: '900' },
  contactText: { color: '#6F8999', fontSize: 9, lineHeight: 15, textAlign: 'center', marginTop: 6, maxWidth: 300 },
  button: { backgroundColor: '#008FD3', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 11, marginTop: 13 },
  buttonText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  version: { color: '#A1AEB7', fontSize: 8, textAlign: 'center', marginTop: 16 },
});
