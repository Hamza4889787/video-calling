import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const BASE_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:3000'
    : 'http://localhost:3000';

export const storeToken = async (token: string) => {
  try {
    await AsyncStorage.setItem('auth_token', token);
  } catch (error) {
    console.error('Failed to store token:', error);
  }
};

export const getToken = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('auth_token');
  } catch (error) {
    console.error('Failed to retrieve token:', error);
    return null;
  }
};

export const removeToken = async () => {
  try {
    await AsyncStorage.removeItem('auth_token');
  } catch (error) {
    console.error('Failed to remove token:', error);
  }
};

async function request<T>(
  path: string,
  body?: unknown,
  method: 'POST' | 'GET' | 'PUT' = 'POST',
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.message || 'Server responded with an error');
  }

  return data as T;
}

export type UserProfile = {
  _id?: string;
  name: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  phoneNumber: string;
  dob: string;
  gender: string;
  bio: string;
  country: string;
  city: string;
  address: string;
  occupation: string;
  company: string;
  education: string;
  skills: string[];
  relationshipStatus: string;
  interests: string[];
  profilePicture: string;
  coverPhoto: string;
};

export type ConversationSummary = {
  friendId: string;
  name: string;
  profilePicture: string;
  email: string;
  lastMessage: {
    senderId: string;
    content: string;
    type: 'text' | 'image' | 'file' | 'emoji';
    attachmentUrl?: string;
    attachmentName?: string;
    createdAt: string;
    deleted?: boolean;
  } | null;
  lastActivity: string;
  online: boolean;
  unreadCount: number;
};

export type ChatMessage = {
  _id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  content: string;
  type: 'text' | 'image' | 'file' | 'emoji';
  attachmentUrl?: string;
  attachmentName?: string;
  replyTo?: string;
  editedAt?: string;
  deleted?: boolean;
  status: 'sending' | 'sent' | 'delivered' | 'seen';
  readAt?: string;
  createdAt: string;
};

export type UserListItem = {
  _id: string;
  name: string;
  bio: string;
  profilePicture: string;
  email: string;
  relationshipStatus: 'none' | 'friend' | 'requestSent' | 'requestReceived';
};

export type UsersResponse = {
  message: string;
  users: UserListItem[];
};

export type ConversationsResponse = {
  message: string;
  conversations: ConversationSummary[];
};

export type ChatResponse = {
  message: string;
  friend: {
    _id: string;
    name: string;
    profilePicture: string;
    email: string;
  };
  messages: ChatMessage[];
};

export type UserProfileResponse = {
  message: string;
  user: UserProfile;
};

export type LoginResponse = {
  token: string;
  user: {
    name: string;
    email: string;
  };
};

export type RegisterResponse = {
  message: string;
  id: string;
};

export type ProfileResponse = {
  message: string;
  user: UserProfile;
};

export type ForgotPasswordResponse = {
  message: string;
  resetToken?: string;
  resetLink?: string;
  expiresAt?: string;
};

export type ResetPasswordResponse = {
  message: string;
};

export const forgotPasswordApi = (payload: { email: string }) =>
  request<ForgotPasswordResponse>('/auth/forgot-password', payload);

export const resetPasswordApi = (payload: { token: string; password: string }) =>
  request<ResetPasswordResponse>('/auth/reset-password', payload);

export const loginApi = (payload: { email: string; password: string }) =>
  request<LoginResponse>('/auth/login', payload);

export const registerApi = (payload: { name: string; email: string; password: string }) =>
  request<RegisterResponse>('/auth/register', payload);

export const getProfileApi = () =>
  request<ProfileResponse>('/auth/profile', undefined, 'GET');

export const updateProfileApi = (payload: Partial<UserProfile>) =>
  request<ProfileResponse>('/auth/profile', payload, 'PUT');

export const getUsersApi = () =>
  request<UsersResponse>('/auth/users', undefined, 'GET');

export const getConversationsApi = () =>
  request<ConversationsResponse>('/chat/conversations', undefined, 'GET');

export const getMessagesApi = (friendId: string) =>
  request<ChatResponse>(`/chat/conversations/${friendId}/messages`, undefined, 'GET');

export const sendMessageApi = (friendId: string, content: string) =>
  request<{ message: string; messageData: ChatMessage }>(
    `/chat/conversations/${friendId}/messages`,
    { content },
    'POST',
  );

export const markMessagesAsSeenApi = (friendId: string) =>
  request<{ message: string }>(`/chat/conversations/${friendId}/read`, undefined, 'PUT');

export const editMessageApi = (messageId: string, content: string) =>
  request<{ message: string; messageData: ChatMessage }>(`/chat/messages/${messageId}/edit`, { content }, 'PUT');

export const deleteMessageApi = (messageId: string) =>
  request<{ message: string; messageData: ChatMessage }>(`/chat/messages/${messageId}`, undefined, 'DELETE');

export const uploadFileApi = async (fileUri: string, fileName: string, fileType: string) => {
  const token = await getToken();
  const formData = new FormData();

  formData.append('file', {
    uri: fileUri,
    name: fileName,
    type: fileType,
  } as any);

  const headers: Record<string, string> = {};

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}/chat/upload`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'File upload failed');
  }

  return data as { message: string; url: string; name: string; type: string };
};

export const sendFriendRequestApi = (targetId: string) =>
  request<{ message: string }>(`/auth/friends/request/${targetId}`, undefined, 'PUT');

export const acceptFriendRequestApi = (requesterId: string) =>
  request<{ message: string }>(`/auth/friends/accept/${requesterId}`, undefined, 'PUT');

export const removeFriendApi = (targetId: string) =>
  request<{ message: string }>(`/auth/friends/remove/${targetId}`, undefined, 'PUT');

export const getUserByIdApi = (id: string) =>
  request<{ message: string; user: UserProfile }>(`/auth/users/${id}`, undefined, 'GET');
