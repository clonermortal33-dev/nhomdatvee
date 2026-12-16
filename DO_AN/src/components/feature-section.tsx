import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const COLORS = { ink: '#28221F', muted: '#837A73', white: '#FFFFFF', orange: '#F15A38', pale: '#FCE9DD', border: '#F0E5DC' };

export function FeatureSection({
  icon,
  title,
  summary,
  expanded,
  onPress,
  children,
}: {
  icon: string;
  title: string;
  summary: string;
  expanded: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Pressable onPress={onPress} style={styles.header} accessibilityRole="button" accessibilityState={{ expanded }}>
        <View style={styles.iconWrap}><Text style={styles.icon}>{icon}</Text></View>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text numberOfLines={1} style={styles.summary}>{summary}</Text>
        </View>
        <Text style={styles.chevron}>{expanded ? '−' : '+'}</Text>
      </Pressable>
      {expanded && <View style={styles.content}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.white, borderRadius: 17, borderWidth: 1, borderColor: COLORS.border, marginBottom: 10, overflow: 'hidden' },
  header: { minHeight: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9 },
  iconWrap: { width: 40, height: 40, borderRadius: 13, backgroundColor: COLORS.pale, alignItems: 'center', justifyContent: 'center', marginRight: 11 },
  icon: { fontSize: 18 },
  copy: { flex: 1 },
  title: { color: COLORS.ink, fontSize: 14, fontWeight: '800' },
  summary: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  chevron: { color: COLORS.orange, fontSize: 22, fontWeight: '700', paddingHorizontal: 7 },
  content: { borderTopWidth: 1, borderTopColor: COLORS.border, padding: 12 },
});
