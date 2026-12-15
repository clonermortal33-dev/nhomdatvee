import { useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ImageCredit } from '@/components/image-credit';
import { addSavedItemToCollection, createTravelCollection, removeTravelCollection, toggleSavedTravelItem, useSavedTravelItems, useTravelCollections } from '@/lib/travel-extras';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

export default function SavedScreen() {
  const responsive = useResponsiveLayout();
  const items = useSavedTravelItems();
  const collections = useTravelCollections();
  const [name, setName] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');
  const [notice, setNotice] = useState('');
  const activeCollection = collections.find((collection) => collection.id === selectedCollection);
  const collectionItems = activeCollection ? items.filter((item) => activeCollection.itemIds.includes(item.id)) : [];

  const makeCollection = async () => {
    try {
      const collection = await createTravelCollection(name);
      setName('');
      setSelectedCollection(collection.id);
      setNotice(`Đã tạo bộ sưu tập “${collection.name}”.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể tạo bộ sưu tập.');
    }
  };

  const addToCollection = async (itemId: string) => {
    if (!selectedCollection) {
      setNotice('Tạo hoặc chọn một bộ sưu tập trước nhé.');
      return;
    }
    try {
      await addSavedItemToCollection(selectedCollection, itemId);
      setNotice('Đã thêm vào bộ sưu tập.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể thêm mục này.');
    }
  };

  const removeSaved = async (item: (typeof items)[number]) => {
    try {
      await toggleSavedTravelItem(item);
      setNotice('Đã xóa khỏi mục Đã lưu.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Không thể xóa mục đã lưu.');
    }
  };

  const confirmRemoveCollection = () => {
    if (!activeCollection) return;
    const remove = () => {
      void removeTravelCollection(activeCollection.id).then(() => {
        setSelectedCollection('');
        setNotice(`Đã xóa bộ sưu tập “${activeCollection.name}”.`);
      }).catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Không thể xóa bộ sưu tập.'));
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Xóa bộ sưu tập “${activeCollection.name}”? Các mục đã lưu vẫn được giữ lại.`)) remove();
      return;
    }
    Alert.alert('Xóa bộ sưu tập', `Các mục đã lưu sẽ được giữ lại. Xóa “${activeCollection.name}”?`, [
      { text: 'Giữ lại', style: 'cancel' },
      { text: 'Xóa', style: 'destructive', onPress: remove },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.page, { maxWidth: responsive.isDesktop ? 1040 : responsive.pageMaxWidth, paddingHorizontal: responsive.pagePadding }]}>
        <Text style={styles.kicker}>HUYCO TRAVEL</Text>
        <Text style={styles.title}>Đã lưu</Text>
        <Text style={styles.subtitle}>Giữ lại khách sạn, điểm đến và trải nghiệm bạn muốn xem sau.</Text>

        <Pressable onPress={() => router.push('/catalog?service=all')} style={styles.savedShortcut} accessibilityRole="button">
          <View style={styles.shortcutCopy}><Text style={styles.shortcutTitle}>Khám phá dịch vụ</Text><Text style={styles.shortcutText}>Tìm ý tưởng cho chuyến đi tiếp theo</Text></View>
          <Text style={styles.shortcutArrow}>›</Text>
        </Pressable>

        <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Bộ sưu tập</Text><Text style={styles.count}>{collections.length} bộ sưu tập</Text></View>
        <View style={styles.collectionForm}>
          <Text style={styles.formTitle}>Tạo danh sách yêu thích</Text>
          <Text style={styles.formText}>Ví dụ: “Đà Nẵng mùa hè”, “Khách sạn cần xem”.</Text>
          <View style={styles.createRow}>
            <TextInput value={name} onChangeText={setName} placeholder="Tên bộ sưu tập mới" style={styles.input} maxLength={40} accessibilityLabel="Tên bộ sưu tập mới" />
            <Pressable onPress={() => { void makeCollection(); }} style={styles.createButton} accessibilityRole="button"><Text style={styles.createText}>Tạo</Text></Pressable>
          </View>
          {collections.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.collectionChips}>
              {collections.map((collection) => (
                <Pressable key={collection.id} onPress={() => setSelectedCollection(collection.id)} style={[styles.collectionChip, selectedCollection === collection.id && styles.collectionChipActive]}>
                  <Text style={[styles.collectionChipText, selectedCollection === collection.id && styles.collectionChipTextActive]}>{collection.name} · {collection.itemIds.length}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          {activeCollection ? (
            <View style={styles.activeCollection}>
              <View style={styles.activeCollectionHeading}><Text style={styles.activeCollectionTitle}>{activeCollection.name}</Text><Pressable onPress={confirmRemoveCollection}><Text style={styles.removeCollection}>Xóa bộ sưu tập</Text></Pressable></View>
              <Text style={styles.activeCollectionMeta}>{collectionItems.length} mục trong danh sách</Text>
              {collectionItems.length ? collectionItems.map((item) => (
                <View key={item.id} style={styles.collectionItemRow}>
                  {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.collectionItemPhoto} /> : item.type !== 'destination' ? <Text style={styles.collectionItemEmoji}>{item.emoji}</Text> : null}
                  <Text numberOfLines={1} style={styles.collectionItem}>{item.name}</Text>
                </View>
              )) : <Text style={styles.collectionEmpty}>Chưa có mục nào. Chọn “Thêm vào bộ sưu tập” ở sản phẩm đã lưu.</Text>}
            </View>
          ) : null}
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Sản phẩm đã lưu</Text><Text style={styles.count}>{items.length} mục</Text></View>
        {items.length ? items.map((item) => {
          const inCollection = collections.some((collection) => collection.itemIds.includes(item.id));
          return (
            <View key={item.id} style={styles.itemCard}>
              <Pressable onPress={() => router.push(item.route as never)} style={styles.itemMain} accessibilityRole="button">
                <View style={styles.itemArtwork}>
                  {item.imageUrl ? <Image source={{ uri: item.imageUrl }} style={styles.itemPhoto} resizeMode="cover" /> : item.type === 'destination' ? <Text style={styles.itemPhotoMissing}>Chưa có ảnh</Text> : <Text style={styles.itemEmoji}>{item.emoji}</Text>}
                </View>
                <View style={styles.itemCopy}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemDetail}>{item.detail}</Text>
                  {item.priceVnd > 0 ? <Text style={styles.itemPrice}>{new Intl.NumberFormat('vi-VN').format(item.priceVnd)} ₫</Text> : null}
                  <ImageCredit attribution={item.imageAttribution} sourceUrl={item.imageSourceUrl} />
                </View>
              </Pressable>
              <View style={styles.itemActions}>
                <Pressable onPress={() => { void addToCollection(item.id); }} style={styles.collectionAction} accessibilityRole="button"><Text style={styles.collectionActionText}>{inCollection ? 'Đã thêm vào bộ sưu tập' : '＋ Thêm vào bộ sưu tập'}</Text></Pressable>
                <Pressable onPress={() => { void removeSaved(item); }} accessibilityRole="button" accessibilityLabel={`Bỏ lưu ${item.name}`}><Text style={styles.removeText}>Bỏ lưu</Text></Pressable>
              </View>
            </View>
          );
        }) : (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}><Text style={styles.emptyEmoji}>♡</Text></View>
            <Text style={styles.emptyTitle}>Hãy lưu những nơi bạn yêu thích</Text>
            <Text style={styles.emptyText}>Chạm biểu tượng trái tim ở khách sạn hoặc hoạt động để chúng xuất hiện tại đây.</Text>
            <Pressable onPress={() => router.push('/hotels')} style={styles.primaryButton}><Text style={styles.primaryText}>Khám phá khách sạn</Text></Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F8FC' },
  page: { width: '100%', alignSelf: 'center', paddingTop: 16, paddingBottom: 42 },
  kicker: { color: '#008FD3', fontSize: 8, letterSpacing: 1, fontWeight: '900' },
  title: { color: '#18334A', fontSize: 25, fontWeight: '900', marginTop: 4 },
  subtitle: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 5, marginBottom: 14 },
  savedShortcut: { minHeight: 77, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, paddingHorizontal: 14, marginBottom: 19 },
  shortcutCopy: { flex: 1 },
  shortcutTitle: { color: '#008FD3', fontSize: 12, fontWeight: '900' },
  shortcutText: { color: '#8193A3', fontSize: 8, marginTop: 4 },
  shortcutArrow: { color: '#008FD3', fontSize: 24 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 9 },
  sectionTitle: { color: '#18334A', fontSize: 14, fontWeight: '900' },
  count: { color: '#8797A3', fontSize: 8 },
  collectionForm: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 16, padding: 13, marginBottom: 11 },
  formTitle: { color: '#18334A', fontSize: 11, fontWeight: '900' },
  formText: { color: '#8193A3', fontSize: 8, marginTop: 4 },
  createRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  input: { flex: 1, minHeight: 40, borderWidth: 1, borderColor: '#DDE7ED', borderRadius: 10, paddingHorizontal: 10, color: '#18334A', fontSize: 9 },
  createButton: { minWidth: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#008FD3' },
  createText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  collectionChips: { gap: 7, paddingTop: 10 },
  collectionChip: { borderWidth: 1, borderColor: '#E1E9EE', borderRadius: 15, paddingHorizontal: 10, paddingVertical: 7 },
  collectionChipActive: { backgroundColor: '#E8F6FC', borderColor: '#B9E6F6' },
  collectionChipText: { color: '#758A98', fontSize: 8, fontWeight: '800' },
  collectionChipTextActive: { color: '#008FD3' },
  activeCollection: { borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 10, paddingTop: 10 },
  activeCollectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  activeCollectionTitle: { color: '#28465B', fontSize: 9, fontWeight: '900' },
  removeCollection: { color: '#B6443C', fontSize: 8, fontWeight: '800' },
  activeCollectionMeta: { color: '#8797A3', fontSize: 7, marginTop: 3 },
  collectionItem: { color: '#526B7D', fontSize: 8, marginTop: 6, flex: 1 },
  collectionItemRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  collectionItemPhoto: { width: 20, height: 20, borderRadius: 5 },
  collectionItemEmoji: { fontSize: 12 },
  collectionEmpty: { color: '#8797A3', fontSize: 8, lineHeight: 12, marginTop: 6 },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 10, padding: 9, fontSize: 8, lineHeight: 13, marginBottom: 11 },
  itemCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 15, padding: 10, marginBottom: 9 },
  itemMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemArtwork: { width: 58, height: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E8F6FC', borderRadius: 13 },
  itemPhoto: { width: '100%', height: '100%', borderRadius: 13 },
  itemPhotoMissing: { color: '#8094A4', fontSize: 7, fontWeight: '700', textAlign: 'center' },
  itemEmoji: { fontSize: 29 },
  itemCopy: { flex: 1 },
  itemName: { color: '#18334A', fontSize: 10, fontWeight: '900' },
  itemDetail: { color: '#8193A3', fontSize: 8, marginTop: 4 },
  itemPrice: { color: '#E26C35', fontSize: 9, fontWeight: '900', marginTop: 5 },
  itemActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 9, paddingTop: 8 },
  collectionAction: { paddingVertical: 3 },
  collectionActionText: { color: '#008FD3', fontSize: 8, fontWeight: '800' },
  removeText: { color: '#B6443C', fontSize: 8, fontWeight: '800', paddingVertical: 3 },
  empty: { alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E4ECF1', borderRadius: 17, padding: 20 },
  emptyIcon: { width: 65, height: 65, borderRadius: 24, backgroundColor: '#EEF7FB', alignItems: 'center', justifyContent: 'center' },
  emptyEmoji: { color: '#008FD3', fontSize: 37, fontWeight: '700' },
  emptyTitle: { color: '#18334A', fontSize: 12, fontWeight: '900', textAlign: 'center', marginTop: 12 },
  emptyText: { color: '#8193A3', fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 5 },
  primaryButton: { minHeight: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#008FD3', borderRadius: 10, paddingHorizontal: 14, marginTop: 13 },
  primaryText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
});
