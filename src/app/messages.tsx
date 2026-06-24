import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { getConversationsApi, type ConversationSummary } from '@/utils/api';

export default function MessagesScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'backgroundElement');

  useEffect(() => {
    fetchConversations();
  }, []);

  async function fetchConversations() {
    try {
      const response = await getConversationsApi();
      setConversations(response.conversations ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load conversations');
    } finally {
      setLoading(false);
    }
  }

  function renderConversation({ item }: { item: ConversationSummary }) {
    const lastMessage = item.lastMessage;
    const subtitle = lastMessage
      ? `${lastMessage.senderId === item.friendId ? 'You: ' : ''}${lastMessage.content}`
      : 'Tap to start a conversation';

    return (
      <Pressable
        style={[styles.chatCard, { backgroundColor: cardColor }]}
        onPress={() => router.push(`/messages/${item.friendId}`)}
      >
        <View style={styles.avatarWrapper}>
          {item.profilePicture ? (
            <Image source={{ uri: item.profilePicture }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <ThemedText style={styles.avatarInitial}>{item.name.charAt(0)}</ThemedText>
            </View>
          )}
        </View>

        <View style={styles.chatMeta}>
          <View style={styles.chatHeader}>
            <ThemedText style={styles.chatName}>{item.name}</ThemedText>
            <ThemedText style={styles.chatTime}>{item.lastActivity ?? ''}</ThemedText>
          </View>
          <ThemedText style={styles.chatSubtitle}>{subtitle}</ThemedText>
        </View>

        {item.unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <ThemedText style={styles.unreadText}>{item.unreadCount}</ThemedText>
          </View>
        )}
      </Pressable>
    );
  }

  return (
    <ThemedView style={[styles.container, { backgroundColor }]}> 
      <View style={styles.header}>
        <ThemedText style={styles.title}>Messages</ThemedText>
        <ThemedText style={styles.subtitle}>Your friends and active chats</ThemedText>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6C63FF" />
        </View>
      ) : error ? (
        <View style={styles.emptyState}>
          <ThemedText style={styles.errorText}>{error}</ThemedText>
          <Pressable style={styles.reloadButton} onPress={fetchConversations}>
            <ThemedText style={styles.reloadText}>Try again</ThemedText>
          </Pressable>
        </View>
      ) : conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <ThemedText style={styles.emptyTitle}>No conversations yet</ThemedText>
          <ThemedText style={styles.emptySubtitle}>Send a friend request and start chatting.</ThemedText>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.friendId}
          renderItem={renderConversation}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    marginBottom: 18,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#A6A6B8',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    paddingBottom: 20,
  },
  chatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF12',
    marginBottom: 14,
  },
  avatarWrapper: {
    marginRight: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    width: 54,
    height: 54,
    borderRadius: 28,
    backgroundColor: '#6C63FF33',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 20,
    fontWeight: '700',
  },
  chatMeta: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  chatName: {
    fontSize: 17,
    fontWeight: '700',
  },
  chatTime: {
    fontSize: 12,
    color: '#8B8BA7',
  },
  chatSubtitle: {
    fontSize: 14,
    color: '#8B8BA7',
    lineHeight: 20,
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#5A5CE9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  unreadText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 36,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#A6A6B8',
    textAlign: 'center',
    lineHeight: 22,
  },
  errorText: {
    fontSize: 16,
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 14,
  },
  reloadButton: {
    paddingVertical: 12,
    paddingHorizontal: 26,
    borderRadius: 16,
    backgroundColor: '#6C63FF',
  },
  reloadText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
