import { useState, useRef } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Platform,
  StatusBar,
  Animated,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const features = [
  { key: 'friends',      label: 'Find Friends',    description: 'Discover new people',   icon: '👥', gradient: ['rgba(255, 184, 28, 0.18)', 'rgba(255, 184, 28, 0.03)'] },
  { key: 'messages',     label: 'Messages',        description: 'Inbox & recent chats',  icon: '💬', gradient: ['rgba(255, 184, 28, 0.18)', 'rgba(255, 184, 28, 0.03)'] },
  { key: 'video',        label: 'Video Calls',     description: 'Join live calls',        icon: '📹', gradient: ['rgba(255, 184, 28, 0.18)', 'rgba(255, 184, 28, 0.03)'] },
  { key: 'audio',        label: 'Audio Calls',     description: 'Voice with friends',    icon: '🎧', gradient: ['rgba(255, 184, 28, 0.18)', 'rgba(255, 184, 28, 0.03)'] },
  { key: 'followers',    label: 'Followers',       description: 'See who follows you',   icon: '⭐', gradient: ['rgba(255, 184, 28, 0.18)', 'rgba(255, 184, 28, 0.03)'] },
  { key: 'testimonials', label: 'Testimonials',    description: 'What people say',       icon: '📝', gradient: ['rgba(255, 184, 28, 0.18)', 'rgba(255, 184, 28, 0.03)'] },
];

const suggestedUsers = [
  { id: '1', name: 'Ava Miller',   status: 'Online now',    bio: 'Music lover',      color: '#FF9A9E', emoji: 'A', dot: '#4ADE80' },
  { id: '2', name: 'Jayden Lee',   status: 'Nearby',        bio: 'Tech enthusiast',  color: '#A18CD1', emoji: 'J', dot: '#4ADE80' },
  { id: '3', name: 'Sofia Chen',   status: '5 min ago',     bio: 'Photographer',     color: '#FFC3A0', emoji: 'S', dot: '#FBBF24' },
];

function FeatureCard({
  feature,
  onPress,
}: {
  feature: (typeof features)[0];
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const handlePressIn = () =>
    Animated.spring(scale, { toValue: 0.95, useNativeDriver: true, speed: 20 }).start();
  const handlePressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }).start();

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View style={[styles.featureCard, { transform: [{ scale }] }]}>
        <LinearGradient
          colors={feature.gradient as [string, string]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.featureGradientBg}
        />
        <View style={styles.featureCardInner}>
          <View style={styles.featureIconWrap}>
            <ThemedText style={styles.featureIconText}>{feature.icon}</ThemedText>
          </View>
          <ThemedText style={styles.featureLabel}>{feature.label}</ThemedText>
          <ThemedText style={styles.featureDescription}>{feature.description}</ThemedText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavigate = (route: Parameters<typeof router.push>[0]) => {
    setMenuOpen(false);
    router.push(route);
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Full-screen gradient background */}
      <LinearGradient
        colors={['#FFFFFF', 'rgba(255, 184, 28, 0.12)']}
        style={StyleSheet.absoluteFill}
      />

      {/* Decorative glow blobs */}
      <View style={styles.glowBlob1} pointerEvents="none" />
      <View style={styles.glowBlob2} pointerEvents="none" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        {/* ── TOP BAR ── */}
        <View style={styles.topBar}>
          <View style={styles.topBarLeft}>
            <View style={styles.livePill}>
              <View style={styles.liveDot} />
              <ThemedText style={styles.liveText}>LIVE</ThemedText>
            </View>
            <ThemedText style={styles.greeting}>Good evening 👋</ThemedText>
            <ThemedText style={styles.titleBig}>Discover your{'\n'}next conversation</ThemedText>
          </View>

          <View style={styles.topBarActions}>
            <TouchableOpacity style={styles.actionBtn}>
              <ThemedText style={styles.actionBtnIcon}>🔔</ThemedText>
              <View style={styles.actionBadge} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionBtn} onPress={() => setMenuOpen((v) => !v)}>
              <ThemedText style={styles.actionBtnIcon}>⋯</ThemedText>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── DROPDOWN MENU ── */}
        {menuOpen && (
          <View style={styles.dropdown}>
            {[
              { label: 'Profile', route: '/profile' as const },
              { label: 'Settings', route: '/explore' as const },
            ].map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.dropdownItem}
                onPress={() => handleNavigate(item.route)}
              >
                <ThemedText style={styles.dropdownLabel}>{item.label}</ThemedText>
              </TouchableOpacity>
            ))}
            <View style={styles.dropdownDivider} />
            <TouchableOpacity
              style={styles.dropdownItem}
              onPress={() => { setMenuOpen(false); router.replace('/login'); }}
            >
              <ThemedText style={[styles.dropdownLabel, styles.logoutText]}>Logout</ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* ── HERO CARD ── */}
        <View style={styles.heroCard}>
          <LinearGradient
            colors={['rgba(255, 184, 28, 0.95)', 'rgba(255, 184, 28, 0.45)', '#FFFFFF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroGradient}
          />
          <View style={styles.heroContent}>
            <View style={styles.heroTopRow}>
              <View style={styles.onlineBadge}>
                <View style={styles.onlineDotGreen} />
                <ThemedText style={styles.onlineBadgeText}>1.2k online now</ThemedText>
              </View>
              <ThemedText style={styles.heroArrow}>↗</ThemedText>
            </View>

            <ThemedText style={styles.heroHeadline}>
              Global calls,{'\n'}instant matches.
            </ThemedText>
            <ThemedText style={styles.heroSub}>
              Meet someone new in seconds — video, voice, or chat.
            </ThemedText>

            <View style={styles.heroActions}>
              <TouchableOpacity
                style={styles.heroPrimaryBtn}
                onPress={() => handleNavigate('/home')}
                activeOpacity={0.85}
              >
                <ThemedText style={styles.heroPrimaryBtnText}>▶  Start Video Call</ThemedText>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.heroGhostBtn}
                onPress={() => handleNavigate('/explore')}
                activeOpacity={0.75}
              >
                <ThemedText style={styles.heroGhostBtnText}>Explore</ThemedText>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* ── STATS ROW ── */}
        {/* <View style={styles.statsRow}>
          {[
            { value: '8.4s', label: 'Avg connect' },
            { value: '245',  label: 'Matches today' },
            { value: '98%',  label: 'Satisfaction' },
          ].map((s, i) => (
            <View key={i} style={[styles.statItem, i < 2 && styles.statItemGap]}>
              <LinearGradient
                colors={['#1A1A2E', '#16213E']}
                style={styles.statCard}
              >
                <ThemedText style={styles.statValue}>{s.value}</ThemedText>
                <ThemedText style={styles.statLabel}>{s.label}</ThemedText>
              </LinearGradient>
            </View>
          ))}
        </View> */}

        {/* ── QUICK ACTIONS ── */}
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>Quick Actions</ThemedText>
          <ThemedText style={styles.sectionHint}>Tap to open</ThemedText>
        </View>

        <View style={styles.featureGrid}>
          {features.map((f) => (
            <View key={f.key} style={styles.featureGridItem}>
              <FeatureCard
                feature={f}
                onPress={() =>
                  handleNavigate(
                    f.key === 'friends'
                      ? '/find-friends'
                      : f.key === 'messages'
                      ? '/messages'
                      : '/explore',
                  )
                }
              />
            </View>
          ))}
        </View>

        {/* ── PEOPLE YOU MAY KNOW ── */}
        <View style={styles.sectionHeader}>
          <ThemedText style={styles.sectionTitle}>People You May Know</ThemedText>
          <TouchableOpacity onPress={() => handleNavigate('/find-friends')}>
            <ThemedText style={styles.seeAll}>See all →</ThemedText>
          </TouchableOpacity>
        </View>

        <View style={styles.peopleCard}>
          {suggestedUsers.map((user, idx) => (
            <View key={user.id}>
              <View style={styles.userRow}>
                <View style={[styles.avatar, { backgroundColor: user.color + '33' }]}>
                  <ThemedText style={[styles.avatarText, { color: user.color }]}>{user.emoji}</ThemedText>
                  <View style={[styles.avatarDot, { backgroundColor: user.dot }]} />
                </View>
                <View style={styles.userInfo}>
                  <ThemedText style={styles.userName}>{user.name}</ThemedText>
                  <ThemedText style={styles.userMeta}>{user.status} · {user.bio}</ThemedText>
                </View>
                <TouchableOpacity style={styles.connectBtn} onPress={() => handleNavigate('/explore')}>
                  <ThemedText style={styles.connectBtnText}>Connect</ThemedText>
                </TouchableOpacity>
              </View>
              {idx < suggestedUsers.length - 1 && <View style={styles.userDivider} />}
            </View>
          ))}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // ── Background glows ──
  glowBlob1: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 184, 28, 0.28)',
    opacity: 0.28,
  },
  glowBlob2: {
    position: 'absolute',
    top: 300,
    left: -100,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255, 184, 28, 0.18)',
    opacity: 0.18,
  },

  content: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) + 16 : 56,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },

  // ── Top bar ──
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  topBarLeft: { flex: 1, marginRight: 16 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 184, 28, 0.14)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: 'flex-start',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.28)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFB81C',
    marginRight: 6,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
    letterSpacing: 1.2,
  },
  greeting: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 6,
    fontWeight: '500',
  },
  titleBig: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 40,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 184, 28, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtnIcon: { fontSize: 18 },
  actionBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF4D4D',
    borderWidth: 1.5,
    borderColor: '#0A0A0F',
  },

  // ── Dropdown menu ──
  dropdown: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.16)',
    alignSelf: 'flex-end',
    width: 170,
    marginTop: -16,
    marginBottom: 12,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
      android: { elevation: 12 },
    }),
  },
  dropdownItem: {
    paddingVertical: 13,
    paddingHorizontal: 18,
  },
  dropdownLabel: { fontSize: 15, color: '#111827', fontWeight: '500' },
  dropdownDivider: { height: 1, backgroundColor: 'rgba(255, 184, 28, 0.12)', marginHorizontal: 12 },
  logoutText: { color: '#C2410C' },

  // ── Hero card ──
  heroCard: {
    borderRadius: 28,
    overflow: 'hidden',
    marginBottom: 16,
    ...Platform.select({
      ios: { shadowColor: '#6C63FF', shadowOpacity: 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
      android: { elevation: 12 },
    }),
  },
 heroGradient: {
  ...StyleSheet.absoluteFill,
  opacity: 1,
}, // <--- Missing comma here

  heroContent: { padding: 26 },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 184, 28, 0.16)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.24)',
  },
  onlineDotGreen: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34D399',
    marginRight: 7,
  },
  onlineBadgeText: { fontSize: 12, color: '#92400E', fontWeight: '600' },
  heroArrow: { fontSize: 24, color: '#D97706' },
  heroHeadline: {
    fontSize: 32,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 38,
    letterSpacing: -0.8,
    marginBottom: 10,
  },
  heroSub: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 22,
    marginBottom: 22,
  },
  heroActions: { flexDirection: 'row', gap: 12 },
  heroPrimaryBtn: {
    flex: 1,
    backgroundColor: '#FFB81C',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: '#FFB81C', shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
      android: { elevation: 4 },
    }),
  },
  heroPrimaryBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  heroGhostBtn: {
    paddingHorizontal: 20,
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 184, 28, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.24)',
  },
  heroGhostBtnText: { fontSize: 14, fontWeight: '600', color: '#D97706' },

  // ── Stats ──
  statsRow: {
    flexDirection: 'row',
    marginBottom: 28,
  },
  statItem: { flex: 1 },
  statItemGap: { marginRight: 10 },
  statCard: {
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.22)',
    backgroundColor: '#FFFBEB',
  },
  statValue: { fontSize: 22, fontWeight: '800', color: '#111827' },
  statLabel: { fontSize: 11, color: '#6B7280', marginTop: 4, textAlign: 'center', fontWeight: '500' },

  // ── Section headers ──
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  sectionHint: { fontSize: 13, color: '#6B7280' },
  seeAll: { fontSize: 13, color: '#D97706', fontWeight: '600' },

  // ── Feature grid ──
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
    marginBottom: 28,
  },
  featureGridItem: {
    width: '50%',
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  featureCard: {
    borderRadius: 22,
    overflow: 'hidden',
    height: 130,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.18)',
    ...Platform.select({
      ios: { shadowColor: 'rgba(255, 184, 28, 0.16)', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 8 } },
      android: { elevation: 4 },
    }),
  },
  featureGradientBg: {
    ...StyleSheet.absoluteFill,
    opacity: 0.20,
  },
  featureCardInner: {
    flex: 1,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.12)',
    borderRadius: 22,
  },
  featureIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 184, 28, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  featureIconText: { fontSize: 22, color: '#D97706' },
  featureLabel: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 2 },
  featureDescription: { fontSize: 12, color: '#6B7280', lineHeight: 16 },

  // ── People card ──
  peopleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.16)',
    marginBottom: 8,
    ...Platform.select({
      ios: { shadowColor: 'rgba(255, 184, 28, 0.14)', shadowOpacity: 0.24, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 4 },
    }),
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  userDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 184, 28, 0.12)',
    marginHorizontal: 4,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 13,
  },
  avatarText: { fontSize: 20, fontWeight: '700' },
  avatarDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#12121E',
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 15, fontWeight: '700', color: '#111827', marginBottom: 2 },
  userMeta: { fontSize: 12, color: '#6B7280' },
  connectBtn: {
    backgroundColor: 'rgba(255, 184, 28, 0.14)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 28, 0.24)',
  },
  connectBtnText: { fontSize: 13, fontWeight: '600', color: '#BB6200' },

  bottomSpacer: { height: 20 },
});