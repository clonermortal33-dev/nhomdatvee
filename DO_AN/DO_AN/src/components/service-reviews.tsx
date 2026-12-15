import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { useAppSession } from '@/lib/auth';
import {
  createServiceReview,
  deleteServiceReview,
  getMyServiceReview,
  listServiceReviews,
  updateServiceReview,
  type ReviewServiceType,
  type ServiceReview,
  type ServiceReviewInput,
} from '@/lib/reviews-api';

type Props = { serviceId: string; serviceType: ReviewServiceType };
type LoadedReviews = Awaited<ReturnType<typeof listServiceReviews>>;

function stars(value: number) {
  return `${'★'.repeat(value)}${'☆'.repeat(5 - value)}`;
}

function reviewDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('vi-VN');
}

export function ServiceReviews({ serviceId, serviceType }: Props) {
  const session = useAppSession();
  const sessionId = session?.user.id;
  const identity = `${serviceId}:${sessionId || 'guest'}`;
  const [reviews, setReviews] = useState<ServiceReview[]>([]);
  const [summary, setSummary] = useState({ count: 0, average: 0 });
  const [myReview, setMyReview] = useState<ServiceReview | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [loadedIdentity, setLoadedIdentity] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const isLoaded = loadedIdentity === identity;

  const fetchReviews = useCallback(async () => {
    const [publicReviews, ownReview] = await Promise.all([
      listServiceReviews(serviceId),
      sessionId ? getMyServiceReview(serviceId) : Promise.resolve(null),
    ]);
    return { publicReviews, ownReview };
  }, [serviceId, sessionId]);

  const applyReviews = (data: { publicReviews: LoadedReviews; ownReview: ServiceReview | null }) => {
    setReviews(data.publicReviews.reviews);
    setSummary(data.publicReviews.summary);
    setMyReview(data.ownReview);
    setRating(data.ownReview?.rating || 5);
    setComment(data.ownReview?.comment || '');
    setAnonymous(data.ownReview?.anonymous || false);
  };

  useEffect(() => {
    let active = true;
    void fetchReviews()
      .then((data) => {
        if (active) {
          setError('');
          applyReviews(data);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setReviews([]);
          setSummary({ count: 0, average: 0 });
          setMyReview(null);
          setError(cause instanceof Error ? cause.message : 'Không thể tải đánh giá.');
        }
      })
      .finally(() => {
        if (active) setLoadedIdentity(identity);
      });
    return () => { active = false; };
  }, [fetchReviews, identity, refreshVersion]);

  const saveReview = async () => {
    if (!session) {
      router.push('/profile');
      return;
    }
    const cleanComment = comment.trim();
    if (cleanComment.length < 3 || cleanComment.length > 1200) {
      setError('Bình luận cần có từ 3 đến 1.200 ký tự.');
      return;
    }
    const input: ServiceReviewInput = { rating, comment: cleanComment, anonymous };
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (myReview) await updateServiceReview(myReview.id, input);
      else await createServiceReview(serviceId, serviceType, input);
      const data = await fetchReviews();
      applyReviews(data);
      setNotice(myReview ? 'Đã cập nhật đánh giá của bạn.' : 'Đã gửi đánh giá của bạn.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể lưu đánh giá.');
    } finally {
      setSaving(false);
    }
  };

  const removeReview = async () => {
    if (!myReview || saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await deleteServiceReview(myReview.id);
      setMyReview(null);
      setRating(5);
      setComment('');
      setNotice('Đã xóa đánh giá của bạn.');
      setRefreshVersion((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể xóa đánh giá.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={styles.title}>Đánh giá & bình luận</Text>
      {isLoaded ? (
        <View style={styles.summary}>
          <Text style={styles.average}>{summary.count ? summary.average.toFixed(1) : '—'}</Text>
          <View>
            <Text style={styles.summaryStars}>{summary.count ? stars(Math.round(summary.average)) : '☆☆☆☆☆'}</Text>
            <Text style={styles.meta}>{summary.count} đánh giá</Text>
          </View>
        </View>
      ) : <ActivityIndicator color="#008FD3" />}

      {session ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>{myReview ? 'Chỉnh sửa đánh giá của bạn' : 'Chia sẻ trải nghiệm'}</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable key={value} onPress={() => setRating(value)} disabled={saving || !isLoaded} accessibilityRole="button" accessibilityLabel={`Đánh giá ${value} sao`}>
                <Text style={[styles.star, value <= rating && styles.starSelected]}>{value <= rating ? '★' : '☆'}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable
            onPress={() => setAnonymous((value) => !value)}
            disabled={saving || !isLoaded}
            style={styles.anonymousToggle}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: anonymous, disabled: saving || !isLoaded }}
          >
            <Text style={[styles.checkbox, anonymous && styles.checkboxSelected]}>{anonymous ? '✓' : ''}</Text>
            <View style={styles.anonymousCopy}>
              <Text style={styles.anonymousLabel}>Đăng bình luận ẩn danh</Text>
              <Text style={styles.anonymousHint}>Tên tài khoản sẽ không hiển thị công khai.</Text>
            </View>
          </Pressable>
          <TextInput
            value={comment}
            onChangeText={setComment}
            editable={!saving && isLoaded}
            multiline
            maxLength={1200}
            placeholder="Viết bình luận của bạn (3–1.200 ký tự)"
            placeholderTextColor="#91A0AA"
            style={styles.input}
            accessibilityLabel="Bình luận đánh giá"
          />
          <Text style={styles.counter}>{comment.length}/1200</Text>
          <View style={styles.actions}>
            <Pressable disabled={saving || !isLoaded} onPress={() => { void saveReview(); }} style={[styles.saveButton, (saving || !isLoaded) && styles.disabled]}>
              {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>{myReview ? 'Cập nhật' : 'Gửi đánh giá'}</Text>}
            </Pressable>
            {myReview ? <Pressable disabled={saving || !isLoaded} onPress={() => { void removeReview(); }}><Text style={styles.deleteText}>Xóa đánh giá</Text></Pressable> : null}
          </View>
        </View>
      ) : (
        <Pressable onPress={() => router.push('/profile')} style={styles.loginButton} accessibilityRole="button">
          <Text style={styles.loginText}>Đăng nhập để đánh giá (có thể chọn ẩn danh)</Text>
        </Pressable>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {isLoaded && reviews.length ? (
        <View style={styles.reviewList}>
          {reviews.map((review) => (
            <View key={review.id} style={styles.review}>
              <View style={styles.reviewHeader}>
                <View style={styles.avatar}><Text style={styles.avatarText}>{review.customerName.trim().charAt(0).toUpperCase() || '?'}</Text></View>
                <View style={styles.author}>
                  <Text style={styles.authorName}>{review.customerName}</Text>
                  <Text style={styles.reviewDate}>{reviewDate(review.updatedAt || review.createdAt)}</Text>
                </View>
                <Text style={styles.reviewStars}>{stars(review.rating)}</Text>
              </View>
              <Text style={styles.reviewComment}>{review.comment}</Text>
            </View>
          ))}
        </View>
      ) : isLoaded ? (
        <Text style={styles.empty}>Chưa có đánh giá nào. Hãy chia sẻ trải nghiệm đầu tiên.</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#E5EDF2', padding: 14, marginTop: 10 },
  title: { color: '#18334A', fontSize: 13, fontWeight: '900', marginBottom: 10 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  average: { color: '#18334A', fontSize: 25, fontWeight: '900' },
  summaryStars: { color: '#E59B27', fontSize: 14, letterSpacing: 1 },
  meta: { color: '#8193A3', fontSize: 8, marginTop: 2 },
  form: { borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 10, paddingTop: 11 },
  formTitle: { color: '#314F63', fontSize: 10, fontWeight: '900' },
  stars: { flexDirection: 'row', gap: 5, marginTop: 5 },
  star: { color: '#C8D2D9', fontSize: 27 },
  starSelected: { color: '#E59B27' },
  anonymousToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  checkbox: { width: 18, height: 18, borderWidth: 1, borderColor: '#B9C9D3', borderRadius: 5, color: '#FFFFFF', backgroundColor: '#FFFFFF', textAlign: 'center', textAlignVertical: 'center', overflow: 'hidden', fontSize: 12, fontWeight: '900' },
  checkboxSelected: { borderColor: '#008FD3', backgroundColor: '#008FD3' },
  anonymousCopy: { flex: 1 },
  anonymousLabel: { color: '#314F63', fontSize: 9, fontWeight: '800' },
  anonymousHint: { color: '#91A0AA', fontSize: 8, marginTop: 2 },
  input: { minHeight: 82, borderWidth: 1, borderColor: '#DEE7ED', borderRadius: 11, padding: 10, color: '#18334A', marginTop: 8, textAlignVertical: 'top', fontSize: 10 },
  counter: { color: '#91A0AA', fontSize: 8, textAlign: 'right', marginTop: 3 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  saveButton: { minHeight: 37, borderRadius: 10, backgroundColor: '#008FD3', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  saveText: { color: '#FFFFFF', fontSize: 9, fontWeight: '900' },
  deleteText: { color: '#C34444', fontSize: 9, fontWeight: '800' },
  disabled: { opacity: 0.6 },
  loginButton: { minHeight: 40, backgroundColor: '#EAF6FC', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 8, paddingHorizontal: 10 },
  loginText: { color: '#008FD3', fontSize: 9, fontWeight: '800' },
  error: { color: '#A83232', backgroundColor: '#FCEBEC', borderRadius: 8, padding: 8, fontSize: 9, marginTop: 8 },
  notice: { color: '#276D50', backgroundColor: '#E9F7EF', borderRadius: 8, padding: 8, fontSize: 9, marginTop: 8 },
  reviewList: { borderTopWidth: 1, borderTopColor: '#EDF1F4', marginTop: 10 },
  review: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#EDF1F4' },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#EAF6FC', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#008FD3', fontSize: 11, fontWeight: '900' },
  author: { flex: 1 },
  authorName: { color: '#314F63', fontSize: 9, fontWeight: '900' },
  reviewDate: { color: '#91A0AA', fontSize: 8, marginTop: 2 },
  reviewStars: { color: '#E59B27', fontSize: 10 },
  reviewComment: { color: '#637B8A', fontSize: 9, lineHeight: 15, marginTop: 7 },
  empty: { color: '#8193A3', fontSize: 9, lineHeight: 14, marginTop: 8 },
});
