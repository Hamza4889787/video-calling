import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getUserByIdApi, UserProfile } from '@/utils/api';

export default function UserProfileScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const id = params.id as string;
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const background = useThemeColor({}, 'background');
  const cardBg = useThemeColor({}, 'backgroundElement');
  const tint = useThemeColor({}, 'tint');

  useEffect(() => {
    let mounted = true;

    if (!id) {
      router.back();
      return;
    }

    getUserByIdApi(id)
      .then((result) => {
        if (mounted) {
          setUser(result.user);
        }
      })
      .catch(() => {
        router.back();
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [id, router]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: background }]}> 
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.header, { backgroundColor: cardBg }]}> 
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ThemedText style={[styles.backText, { paddingRight: 6 }]}>←</ThemedText>
            <ThemedText style={styles.backText}>Back</ThemedText>
          </TouchableOpacity>
          <ThemedText type="title" style={styles.title}>User Profile</ThemedText>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={tint} />
          </View>
        ) : user ? (
          <View style={[styles.profileCard, { backgroundColor: cardBg }]}> 
            {user.coverPhoto ? (
              <Image source={{ uri: user.coverPhoto }} style={styles.coverPhoto} />
            ) : (
              <View style={[styles.coverPlaceholder, { backgroundColor: '#1F2937' }]}>
                <ThemedText style={styles.coverText}>Cover photo</ThemedText>
              </View>
            )}
            <View style={styles.topRow}>
              {user.profilePicture ? (
                <Image source={{ uri: user.profilePicture }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatar, styles.avatarPlaceholder]}>
                  <ThemedText style={styles.avatarText}>{user.name?.[0] ?? 'U'}</ThemedText>
                </View>
              )}
              <View style={styles.nameBlock}>
                <ThemedText style={styles.userName}>{user.name}</ThemedText>
                <ThemedText style={styles.userEmail}>{user.email}</ThemedText>
              </View>
            </View>

            <View style={styles.detailRow}>
              <ThemedText style={styles.sectionTitle}>About</ThemedText>
              <ThemedText style={styles.sectionText}>{user.bio || 'No bio available.'}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.sectionTitle}>Location</ThemedText>
              <ThemedText style={styles.sectionText}>{`${user.city || 'Unknown'}, ${user.country || 'Unknown'}`}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.sectionTitle}>Work</ThemedText>
              <ThemedText style={styles.sectionText}>{user.occupation ? `${user.occupation} at ${user.company || 'N/A'}` : 'No work info'}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.sectionTitle}>Education</ThemedText>
              <ThemedText style={styles.sectionText}>{user.education || 'Not specified'}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.sectionTitle}>Skills</ThemedText>
              <ThemedText style={styles.sectionText}>{user.skills?.length ? user.skills.join(', ') : 'None listed'}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.sectionTitle}>Interests</ThemedText>
              <ThemedText style={styles.sectionText}>{user.interests?.length ? user.interests.join(', ') : 'None listed'}</ThemedText>
            </View>
          </View>
        ) : (
          <View style={styles.loadingContainer}>
            <ThemedText>Unable to load user profile.</ThemedText>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  header: {
    borderRadius: 24,
    padding: 18,
    gap: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backText: {
    fontSize: 16,
    fontWeight: '700',
  },
  title: {
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    minHeight: 280,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileCard: {
    borderRadius: 24,
    padding: 18,
    gap: 18,
  },
  coverPhoto: {
    width: '100%',
    height: 150,
    borderRadius: 18,
  },
  coverPlaceholder: {
    width: '100%',
    height: 150,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverText: {
    color: '#9CA3AF',
    fontWeight: '600',
  },
  topRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: '#374151',
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#E5E7EB',
    fontSize: 24,
    fontWeight: '700',
  },
  nameBlock: {
    flex: 1,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  detailRow: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionText: {
    fontSize: 15,
    color: '#D1D5DB',
  },
});
