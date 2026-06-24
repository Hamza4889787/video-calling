import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { useAppSelector } from '@/hooks/useAppSelector';
import {
  getUsersApi,
  removeFriendApi,
  sendFriendRequestApi,
  acceptFriendRequestApi,
  UserListItem,
} from '@/utils/api';

const statusLabel: Record<
  UserListItem['relationshipStatus'],
  string
> = {
  none: 'Add as friend',
  friend: 'Friends',
  requestSent: 'Request sent',
  requestReceived: 'Incoming request',
};

export default function FindFriendsScreen() {
  const router = useRouter();
  const currentEmail = useAppSelector((state) => state.auth.user?.email);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState('');

  const background = useThemeColor({}, 'background');
  const cardBg = useThemeColor({}, 'backgroundElement');
  const tint = useThemeColor({}, 'tint');

  const incomingRequestsCount = useMemo(
    () => users.filter((user) => user.relationshipStatus === 'requestReceived').length,
    [users],
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(''), 2400);
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getUsersApi();
      setUsers(result.users);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (
        message.toLowerCase().includes('unauthorized') ||
        message.toLowerCase().includes('authorization') ||
        message.toLowerCase().includes('token')
      ) {
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Loading failed', message);
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const onFriendAction = async (userId: string, status: UserListItem['relationshipStatus']) => {
    setActionLoading((prev) => ({ ...prev, [userId]: true }));

    try {
      if (status === 'requestReceived') {
        await acceptFriendRequestApi(userId);
        setUsers((current) =>
          current.map((user) =>
            user._id === userId
              ? {
                  ...user,
                  relationshipStatus: 'friend',
                }
              : user,
          ),
        );
        showToast('Friend request accepted');
      } else {
        await sendFriendRequestApi(userId);
        setUsers((current) =>
          current.map((user) =>
            user._id === userId
              ? {
                  ...user,
                  relationshipStatus: 'requestSent',
                }
              : user,
          ),
        );
        showToast('Friend request sent');
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert('Request failed', message);
    } finally {
      setActionLoading((prev) => ({ ...prev, [userId]: false }));
    }
  };

  const onRemoveFriend = (userId: string) => {
    const target = users.find((user) => user._id === userId);
    if (!target) {
      return;
    }

    Alert.alert(
      'Remove Friend',
      `Remove ${target.name} from your friends or cancel the request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setActionLoading((prev) => ({ ...prev, [userId]: true }));
            try {
              await removeFriendApi(userId);
              setUsers((current) =>
                current.map((user) =>
                  user._id === userId
                    ? {
                        ...user,
                        relationshipStatus: 'none',
                      }
                    : user,
                ),
              );
              showToast('Friend removed successfully');
            } catch (error: unknown) {
              const message = error instanceof Error ? error.message : String(error);
              Alert.alert('Removal failed', message);
            } finally {
              setActionLoading((prev) => ({ ...prev, [userId]: false }));
            }
          },
        },
      ],
    );
  };

  const onViewProfile = (userId: string) => {
    router.push(`/user/${userId}`);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: background }]}> 
      <View style={[styles.header, { backgroundColor: cardBg }]}> 
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBack}>
          <ThemedText style={[styles.headerBackText, { paddingRight: 6 }]}>←</ThemedText>
          <ThemedText style={styles.headerBackText}>Back</ThemedText>
        </TouchableOpacity>
        <ThemedText type="title" style={styles.pageTitle}>Find Friends</ThemedText>
        <ThemedText style={styles.headerSubtitle}>Browse people away from your own profile.</ThemedText>
      </View>

      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {incomingRequestsCount > 0 ? (
        <View style={[styles.notificationCard, { backgroundColor: cardBg }]}> 
          <ThemedText style={styles.notificationTitle}>Friend requests</ThemedText>
          <ThemedText style={styles.notificationText}>
            You have {incomingRequestsCount} incoming friend request{incomingRequestsCount > 1 ? 's' : ''}.
          </ThemedText>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={tint} />
          <ThemedText style={styles.loadingText}>Fetching people...</ThemedText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {users.map((user) => (
            <View key={user._id} style={[styles.card, { backgroundColor: cardBg }]}> 
              <View style={styles.userRow}>
                <View style={styles.userInfoRow}>
                  {user.profilePicture ? (
                    <Image source={{ uri: user.profilePicture }} style={styles.avatar} />
                  ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                      <ThemedText style={styles.avatarPlaceholderText}>{user.name?.[0] ?? 'U'}</ThemedText>
                    </View>
                  )}
                  <View style={styles.userDetails}>
                    <ThemedText style={styles.userName}>{user.name}</ThemedText>
                    <ThemedText style={styles.userBio} numberOfLines={2}>{user.bio || 'No bio provided yet.'}</ThemedText>
                    <ThemedText style={styles.statusText}>{statusLabel[user.relationshipStatus]}</ThemedText>
                  </View>
                </View>

                <View style={styles.actionsColumn}>
                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      user.relationshipStatus === 'friend' && styles.actionButtonActive,
                      user.relationshipStatus === 'requestSent' && styles.actionButtonPending,
                    ]}
                    onPress={() => onFriendAction(user._id, user.relationshipStatus)}
                    disabled={
                      actionLoading[user._id] ||
                      user.relationshipStatus === 'friend' ||
                      user.relationshipStatus === 'requestSent'
                    }
                  >
                    {actionLoading[user._id] ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <Text style={styles.actionIcon}>
                        {user.relationshipStatus === 'requestReceived' ? '✓' : '+'}
                      </Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, user.relationshipStatus === 'none' && styles.actionButtonDisabled]}
                    onPress={() => onRemoveFriend(user._id)}
                    disabled={user.relationshipStatus === 'none' || actionLoading[user._id]}
                  >
                    <Text style={styles.actionIcon}>−</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.viewButton, { borderColor: tint }]}
                    onPress={() => onViewProfile(user._id)}
                  >
                    <Text style={[styles.viewButtonText, { color: tint, marginRight: 6 }]}>👁</Text>
                    <ThemedText style={[styles.viewButtonText, { color: tint }]}>View</ThemedText>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    padding: 20,
    gap: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 12,
  },
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  headerBackText: {
    fontSize: 16,
    fontWeight: '700',
  },
  pageTitle: {
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#A1A1AA',
  },
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 70 : 54,
    left: 20,
    right: 20,
    backgroundColor: '#111827',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    zIndex: 10,
  },
  toastText: {
    color: '#F9FAFB',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 16,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    gap: 14,
  },
  card: {
    borderRadius: 22,
    padding: 16,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  userInfoRow: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#374151',
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholderText: {
    color: '#E5E7EB',
    fontSize: 20,
    fontWeight: '700',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  userBio: {
    fontSize: 13,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 12,
    color: '#60A5FA',
    fontWeight: '600',
  },
  actionsColumn: {
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionIcon: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  actionButtonActive: {
    backgroundColor: '#10B981',
  },
  actionButtonPending: {
    backgroundColor: '#6B7280',
  },
  actionButtonDisabled: {
    opacity: 0.35,
  },
  notificationCard: {
    borderRadius: 18,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 14,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  notificationText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
  },
  viewButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
