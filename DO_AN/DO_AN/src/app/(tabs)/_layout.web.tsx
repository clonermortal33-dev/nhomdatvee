import { Tabs, TabList, TabTrigger, TabSlot, TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentRef, Ref } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useResponsiveLayout } from '@/lib/use-responsive-layout';

export default function AppTabs() {
  const { isDesktop } = useResponsiveLayout();

  return (
    <Tabs>
      <TabSlot style={StyleSheet.flatten([styles.tabSlot, isDesktop && styles.tabSlotDesktop])} />
      <TabList asChild>
        <View style={StyleSheet.flatten([styles.tabBar, isDesktop && styles.tabBarDesktop])}>
          <TabTrigger name="home" href="/home" asChild><TabButton icon="⌂" isDesktop={isDesktop}>Khám phá</TabButton></TabTrigger>
          <TabTrigger name="deals" href="/deals" asChild><TabButton icon="✦" isDesktop={isDesktop}>Ưu đãi</TabButton></TabTrigger>
          <TabTrigger name="bookings" href="/bookings" asChild><TabButton icon="▣" isDesktop={isDesktop}>Đặt chỗ</TabButton></TabTrigger>
          <TabTrigger name="saved" href="/saved" asChild><TabButton icon="▧" isDesktop={isDesktop}>Đã lưu</TabButton></TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild><TabButton icon="◉" isDesktop={isDesktop}>Tài khoản</TabButton></TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, icon, isFocused, isDesktop, ...props }: TabTriggerSlotProps & { icon: string; isDesktop: boolean }) {
  const { ref, ...triggerProps } = props;

  return (
    <Pressable {...triggerProps} ref={ref as unknown as Ref<ComponentRef<typeof Pressable>>} style={({ pressed }) => [styles.tabButton, isDesktop && styles.tabButtonDesktop, pressed && styles.pressed]}>
      <Text style={[styles.tabIcon, isDesktop && styles.tabIconDesktop, isFocused && styles.tabActive]}>{icon}</Text>
      <Text style={[styles.tabLabel, isDesktop && styles.tabLabelDesktop, isFocused && styles.tabActive]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabSlot: { height: '100%' },
  tabSlotDesktop: { paddingLeft: 232 },
  tabBar: { position: 'absolute', bottom: 0, width: '100%', paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E7EEF4' },
  tabBarDesktop: { left: 0, top: 0, bottom: 0, width: 232, paddingHorizontal: 16, paddingVertical: 24, flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', gap: 8, borderTopWidth: 0, borderRightWidth: 1, borderRightColor: '#E7EEF4' },
  tabButton: { minWidth: 68, flex: 1, maxWidth: 150, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 46 },
  tabButtonDesktop: { minWidth: 0, width: '100%', maxWidth: '100%', flex: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 14, minHeight: 54, paddingHorizontal: 16, borderRadius: 12 },
  tabIcon: { color: '#8193A3', fontSize: 20, fontWeight: '700' },
  tabIconDesktop: { fontSize: 21 },
  tabLabel: { color: '#8193A3', fontSize: 10, fontWeight: '700' },
  tabLabelDesktop: { fontSize: 13 },
  tabActive: { color: '#008FD3' },
  pressed: { opacity: 0.68 },
});
