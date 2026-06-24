import { useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Audio } from 'expo-av';
import { io, type Socket } from 'socket.io-client';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import {
  getMessagesApi,
  sendMessageApi,
  getProfileApi,
  getToken,
  type ChatMessage,
  type UserProfile,
} from '@/utils/api';
import { BASE_URL } from '@/utils/api';
import {
  generateCallId,
  formatCallDuration,
  CALL_TIMEOUT_MS,
  type AudioOutput,
  type CallRole,
  type CallStatus,
} from '@/utils/call';

const ORANGE = '#F97316';
const BLACK = '#000000';
const DARK_GREY = '#121212';
const LIGHT_GREY = '#D1D5DB';

export default function ChatThreadScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const friendId = typeof params.friendId === 'string' ? params.friendId : null;
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [friendName, setFriendName] = useState('Friend');
  const [friendProfilePicture, setFriendProfilePicture] = useState('');
  const [currentUser, setCurrentUser] = useState<Pick<UserProfile, '_id' | 'name' | 'profilePicture'> | null>(null);
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const callStatusRef = useRef<CallStatus>('idle');
  const [callRole, setCallRole] = useState<CallRole>('none');
  const callRoleRef = useRef<CallRole>('none');
  const [callId, setCallId] = useState('');
  const callIdRef = useRef('');
  const [callReason, setCallReason] = useState('');
  const [callStatusLabel, setCallStatusLabel] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const [muteEnabled, setMuteEnabled] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [audioOutput, setAudioOutput] = useState<AudioOutput>('speaker');
  const [incomingCallData, setIncomingCallData] = useState<null | {
    callerId: string;
    callerName: string;
    callerPicture: string;
    conversationId: string;
    callType: 'audio';
  }>(null);
  const incomingCallDataRef = useRef<typeof incomingCallData>(null);
  const socketRef = useRef<Socket | null>(null);
  const [peerConnection, setPeerConnection] = useState<RTCPeerConnection | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const remoteAudioRef = useRef<any>(null);
  const ringtoneRef = useRef<any>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const callTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backgroundColor = useThemeColor({}, 'background');
  const bubbleColor = useThemeColor({}, 'backgroundElement');

  useEffect(() => {
    if (!friendId) {
      setError('Invalid conversation.');
      setLoading(false);
      return;
    }

    fetchMessages();
  }, [friendId]);

  async function fetchMessages() {
    if (!friendId) {
      return;
    }

    try {
      const response = await getMessagesApi(friendId);
      setMessages(response.messages ?? []);
      setFriendName(response.friend?.name ?? 'Friend');
      setFriendProfilePicture(response.friend?.profilePicture ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load messages');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
    initializeSocket();

    return () => {
      cleanupCallSession();
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
      }
      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
      }
    };
  }, []);

  async function loadProfile() {
    try {
      const response = await getProfileApi();
      setCurrentUser({
        _id: response.user._id ?? '',
        name: response.user.name,
        profilePicture: response.user.profilePicture ?? '',
      });
    } catch (error) {
      console.warn('Unable to load profile for call setup', error);
    }
  }

  async function initializeSocket() {
    try {
      const token = await getToken();
      if (!token) {
        return;
      }

      const socketInstance = io(BASE_URL, {
        auth: { token },
        transports: ['websocket'],
        upgrade: false,
      });

      socketInstance.on('incomingCall', handleIncomingCall);
      socketInstance.on('callAccepted', handleCallAccepted);
      socketInstance.on('callRejected', handleCallRejected);
      socketInstance.on('callCancelled', handleCallCancelled);
      socketInstance.on('callMissed', handleCallMissed);
      socketInstance.on('callEnded', handleCallEnded);
      socketInstance.on('callOffer', handleCallOffer);
      socketInstance.on('callAnswer', handleCallAnswer);
      socketInstance.on('iceCandidate', handleSocketIceCandidate);

      socketRef.current = socketInstance;
    } catch (error) {
      console.warn('Failed to connect call socket', error);
    }
  }

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const audioEl = document.createElement('audio');
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', '');
      audioEl.muted = false;
      audioEl.style.display = 'none';
      document.body.appendChild(audioEl);
      remoteAudioRef.current = audioEl;

      return () => {
        audioEl.pause();
        audioEl.srcObject = null;
        if (document.body.contains(audioEl)) {
          document.body.removeChild(audioEl);
        }
      };
    }
    return undefined;
  }, []);

  function stopRingtone() {
    if (ringtoneRef.current) {
      if (typeof ringtoneRef.current.stopAsync === 'function') {
        ringtoneRef.current.stopAsync().catch(() => null);
        ringtoneRef.current.unloadAsync?.().catch(() => null);
      } else {
        ringtoneRef.current.pause?.();
      }
      ringtoneRef.current = null;
    }
  }

  async function playRingtone() {
    try {
      if (!ringtoneRef.current) {
        const { sound } = await Audio.Sound.createAsync(
          {
            uri: 'https://actions.google.com/sounds/v1/alarms/phone_alerts_and_rings.ogg',
          },
          { shouldPlay: true, isLooping: true, volume: 1.0 },
        );
        ringtoneRef.current = sound;
      } else {
        await ringtoneRef.current.playAsync();
      }
    } catch (error) {
      console.warn('Could not play ringtone', error);
    }
  }

  function startCallTimer() {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
    }
    setCallDuration(0);
    callTimerRef.current = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
  }

  function stopCallTimer() {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }
  }

  function scheduleMissedCallTimeout() {
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
    }
    callTimeoutRef.current = setTimeout(() => {
      const activeCallId = callIdRef.current;
      const activeCallStatus = callStatusRef.current;
      const activeSocket = socketRef.current;
      if (activeCallStatus === 'calling' && activeCallId && activeSocket) {
        activeSocket.emit('callTimeout', { callId: activeCallId });
        setCallOverlay('missed', 'Missed call');
        stopRingtone();
        cleanupCallSession();
      }
    }, CALL_TIMEOUT_MS);
  }

  function cleanupCallSession() {
    stopCallTimer();
    stopRingtone();
    if (peerConnection) {
      peerConnection.close();
      setPeerConnection(null);
      peerConnectionRef.current = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
      setLocalStream(null);
    }
    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => track.stop());
      setRemoteStream(null);
    }
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }
    pendingOfferRef.current = null;
    setCallId('');
    callIdRef.current = '';
    setCallRole('none');
    callRoleRef.current = 'none';
    setIncomingCallData(null);
    incomingCallDataRef.current = null;
  }

  function setCallOverlay(status: CallStatus, label: string, reason = '') {
    setCallStatus(status);
    setCallStatusLabel(label);
    setCallReason(reason);
    callStatusRef.current = status;
  }

  async function requestLocalAudioStream() {
    if (localStream) {
      return localStream;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Audio capture is not supported in this environment.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    setLocalStream(stream);
    return stream;
  }

  async function createPeerConnection() {
    const currentSocket = socketRef.current;
    if (!currentSocket) {
      throw new Error('Socket is not connected.');
    }

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });

    const stream = await requestLocalAudioStream();
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.onicecandidate = (event) => {
      const activeCallId = callIdRef.current;
      const activeSocket = socketRef.current;
      if (event.candidate && activeCallId && activeSocket) {
        activeSocket.emit('iceCandidate', { callId: activeCallId, candidate: event.candidate.toJSON() });
      }
    };

    pc.ontrack = (event) => {
      const [streamTrack] = event.streams;
      if (streamTrack) {
        setRemoteStream(streamTrack);
        if (remoteAudioRef.current && 'srcObject' in remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = streamTrack;
          remoteAudioRef.current.play?.().catch(() => null);
        }
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCallOverlay('connected', 'Connected');
        startCallTimer();
      }
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        endActiveCall('Connection lost');
      }
    };

    setPeerConnection(pc);
    peerConnectionRef.current = pc;
    return pc;
  }

  async function handleIncomingCall(payload: any) {
    const currentStatus = callStatusRef.current;
    const currentSocket = socketRef.current;
    if (!payload?.callId || currentStatus !== 'idle') {
      currentSocket?.emit('rejectCall', { callId: payload?.callId, reason: 'busy' });
      return;
    }

    setIncomingCallData(payload);
    incomingCallDataRef.current = payload;
    setCallId(payload.callId);
    callIdRef.current = payload.callId;
    setCallRole('receiver');
    callRoleRef.current = 'receiver';
    setCallOverlay('ringing', 'Incoming Voice Call...');
    await playRingtone();
  }

  async function handleCallAccepted(payload: any) {
    if (payload?.callId !== callIdRef.current) {
      return;
    }

    setCallOverlay('connecting', 'Ringing...');
    stopRingtone();
  }

  async function handleCallRejected(payload: any) {
    if (payload?.callId !== callIdRef.current) {
      return;
    }

    setCallOverlay('rejected', 'Call rejected', payload.reason || 'Rejected');
    stopRingtone();
    cleanupCallSession();
  }

  async function handleCallCancelled(payload: any) {
    if (payload?.callId !== callIdRef.current) {
      return;
    }

    setCallOverlay('cancelled', 'Call cancelled', payload.reason || 'Cancelled');
    stopRingtone();
    cleanupCallSession();
  }

  async function handleCallMissed(payload: any) {
    if (payload?.callId !== callIdRef.current) {
      return;
    }

    setCallOverlay('missed', 'Missed call', payload.reason || 'Missed call');
    stopRingtone();
    cleanupCallSession();
    setCallId('');
    callIdRef.current = '';
    setCallRole('none');
    callRoleRef.current = 'none';
  }

  async function handleCallEnded(payload: any) {
    if (payload?.callId !== callIdRef.current) {
      return;
    }

    setCallOverlay('ended', payload.reason || 'Call ended');
    stopRingtone();
    cleanupCallSession();
  }

  async function handleCallOffer(payload: any) {
    if (payload?.callId !== callIdRef.current) {
      return;
    }

    pendingOfferRef.current = payload.offer;

    if (callRoleRef.current === 'receiver' && callStatusRef.current === 'connecting') {
      await finalizeIncomingCallOffer(payload.offer);
    }
  }

  async function handleCallAnswer(payload: any) {
    if (payload?.callId !== callIdRef.current || !peerConnectionRef.current) {
      return;
    }

    await peerConnectionRef.current.setRemoteDescription(
      new RTCSessionDescription(payload.answer),
    );
  }

  async function handleSocketIceCandidate(payload: any) {
    if (payload?.callId !== callIdRef.current || !peerConnectionRef.current) {
      return;
    }

    try {
      await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate));
    } catch (error) {
      console.warn('Failed to add remote ICE candidate', error);
    }
  }

  async function finalizeIncomingCallOffer(offer: RTCSessionDescriptionInit) {
    const currentSocket = socketRef.current;
    const currentCallId = callIdRef.current;
    if (!currentSocket || !incomingCallData || !currentCallId) {
      return;
    }

    const pc = await createPeerConnection();
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    currentSocket.emit('callAnswer', { callId: currentCallId, answer });
  }

  async function startOutgoingCall() {
    const currentSocket = socketRef.current;
    if (!currentSocket || !friendId || !currentUser || callStatus !== 'idle') {
      return;
    }

    const newCallId = generateCallId();
    setCallId(newCallId);
    callIdRef.current = newCallId;
    setCallRole('caller');
    callRoleRef.current = 'caller';
    setCallOverlay('calling', 'Calling...');
    await playRingtone();

    currentSocket.emit('initiateCall', {
      friendId,
      callType: 'audio',
      callId: newCallId,
      callerName: currentUser.name,
      callerPicture: currentUser.profilePicture ?? '',
    });

    scheduleMissedCallTimeout();

    try {
      const pc = await createPeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      currentSocket.emit('callOffer', { callId: newCallId, offer });
    } catch (error) {
      console.warn('Outgoing audio call failed', error);
      setCallOverlay('ended', 'Unable to start call');
      setCallId('');
      callIdRef.current = '';
      setCallRole('none');
      callRoleRef.current = 'none';
      stopRingtone();
      cleanupCallSession();
    }
  }

  async function acceptIncomingCall() {
    const currentSocket = socketRef.current;
    const currentCallId = callIdRef.current;
    if (!currentSocket || !incomingCallData || callStatus !== 'ringing' || !currentCallId) {
      return;
    }

    setCallOverlay('connecting', 'Connecting...');
    stopRingtone();

    currentSocket.emit('acceptCall', { callId: currentCallId });

    if (pendingOfferRef.current) {
      await finalizeIncomingCallOffer(pendingOfferRef.current);
    }
  }

  function declineIncomingCall() {
    const currentSocket = socketRef.current;
    const currentCallId = callIdRef.current;
    if (!currentSocket || !currentCallId) {
      return;
    }

    currentSocket.emit('rejectCall', { callId: currentCallId });
    setCallOverlay('rejected', 'Call declined');
    stopRingtone();
    cleanupCallSession();
    setCallId('');
    callIdRef.current = '';
    setCallRole('none');
    callRoleRef.current = 'none';
  }

  function cancelOutgoingCall() {
    const currentSocket = socketRef.current;
    const currentCallId = callIdRef.current;
    if (!currentSocket || !currentCallId) {
      return;
    }

    currentSocket.emit('cancelCall', { callId: currentCallId });
    setCallOverlay('cancelled', 'Call cancelled');
    stopRingtone();
    cleanupCallSession();
    setCallId('');
    callIdRef.current = '';
    setCallRole('none');
    callRoleRef.current = 'none';
  }

  function endActiveCall(reason = 'Call ended') {
    const currentSocket = socketRef.current;
    const currentCallId = callIdRef.current;
    if (currentSocket && currentCallId) {
      currentSocket.emit('endCall', { callId: currentCallId, reason });
    }
    setCallOverlay('ended', reason);
    cleanupCallSession();
  }

  function toggleMute() {
    setMuteEnabled((current) => {
      if (localStream) {
        localStream.getAudioTracks().forEach((track) => {
          track.enabled = !current;
        });
      }
      return !current;
    });
  }

  function toggleSpeaker() {
    setSpeakerEnabled((current) => !current);
  }

  function cycleAudioOutput() {
    const next: AudioOutput = audioOutput === 'speaker' ? 'earpiece' : audioOutput === 'earpiece' ? 'bluetooth' : 'speaker';
    setAudioOutput(next);
  }

  async function handleSend() {
    if (!friendId || !inputText.trim()) {
      return;
    }

    setSending(true);
    const content = inputText.trim();

    try {
      const response = await sendMessageApi(friendId, content);
      setMessages((prev) => [...prev, response.messageData]);
      setInputText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message');
    } finally {
      setSending(false);
    }
  }

  return (
    <ThemedView style={[styles.container, { backgroundColor }]}> 
      <View style={styles.navBar}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ThemedText style={styles.backText}>← Back</ThemedText>
        </Pressable>
        <View style={styles.titleBlock}>
          <ThemedText style={styles.chatTitle}>{friendName}</ThemedText>
          <ThemedText style={styles.chatSubtitle}>Friend chat</ThemedText>
        </View>
        <Pressable
          style={styles.callButton}
          onPress={startOutgoingCall}
          disabled={callStatus !== 'idle'}
        >
          <ThemedText style={styles.callButtonIcon}>📞</ThemedText>
        </Pressable>
      </View>

      {callStatus !== 'idle' && (
        <View style={styles.callOverlay}>
          <View style={styles.callInfo}>
            <View style={styles.callAvatar}>
              <ThemedText style={styles.callAvatarText}>
                {((callRole === 'receiver' ? incomingCallData?.callerName : friendName) || 'F')[0]}
              </ThemedText>
            </View>
            <ThemedText style={styles.callFriendName}>
              {callRole === 'receiver' ? incomingCallData?.callerName : friendName}
            </ThemedText>
            <ThemedText style={styles.callStatusText}>
              {callStatusLabel || 'Calling...'}
            </ThemedText>
            {callStatus === 'connected' && (
              <ThemedText style={styles.callDurationText}>
                {formatCallDuration(callDuration)}
              </ThemedText>
            )}
          </View>

          {callStatus === 'ringing' ? (
            <View style={styles.callActions}>
              <Pressable style={[styles.controlButton, styles.acceptButton]} onPress={acceptIncomingCall}>
                <ThemedText style={styles.controlText}>📞</ThemedText>
                <ThemedText style={styles.controlLabel}>Accept</ThemedText>
              </Pressable>
              <Pressable style={[styles.controlButton, styles.declineButton]} onPress={declineIncomingCall}>
                <ThemedText style={styles.controlText}>📵</ThemedText>
                <ThemedText style={styles.controlLabel}>Decline</ThemedText>
              </Pressable>
            </View>
          ) : callStatus === 'calling' || callStatus === 'connecting' || callStatus === 'connected' ? (
            <View style={styles.callActions}>
              {(callStatus === 'calling' || callStatus === 'connecting') && (
                <Pressable style={[styles.controlButton, styles.endButton]} onPress={cancelOutgoingCall}>
                  <ThemedText style={styles.controlText}>📵</ThemedText>
                  <ThemedText style={styles.controlLabel}>Cancel</ThemedText>
                </Pressable>
              )}
              {callStatus === 'connected' && (
                <>
                  <Pressable style={[styles.controlButton, styles.endButton]} onPress={() => endActiveCall('Call ended')}>
                    <ThemedText style={styles.controlText}>📵</ThemedText>
                    <ThemedText style={styles.controlLabel}>End Call</ThemedText>
                  </Pressable>
                  <Pressable style={[styles.controlButton, styles.secondaryButton]} onPress={toggleMute}>
                    <ThemedText style={styles.controlText}>{muteEnabled ? '🔇' : '🎙️'}</ThemedText>
                    <ThemedText style={styles.controlLabel}>{muteEnabled ? 'Unmute' : 'Mute'}</ThemedText>
                  </Pressable>
                  <Pressable style={[styles.controlButton, styles.secondaryButton]} onPress={toggleSpeaker}>
                    <ThemedText style={styles.controlText}>{speakerEnabled ? '🔊' : '🔈'}</ThemedText>
                    <ThemedText style={styles.controlLabel}>{speakerEnabled ? 'Speaker' : 'Earpiece'}</ThemedText>
                  </Pressable>
                  <Pressable style={[styles.controlButton, styles.secondaryButton]} onPress={cycleAudioOutput}>
                    <ThemedText style={styles.controlText}>🔁</ThemedText>
                    <ThemedText style={styles.controlLabel}>{audioOutput}</ThemedText>
                  </Pressable>
                </>
              )}
            </View>
          ) : (
            <View style={styles.callActions}>
              <Pressable
                style={[styles.controlButton, styles.endButton]}
                onPress={() => {
                  cleanupCallSession();
                  setCallOverlay('idle', '');
                }}
              >
                <ThemedText style={styles.controlText}>✅</ThemedText>
                <ThemedText style={styles.controlLabel}>Close</ThemedText>
              </Pressable>
            </View>
          )}
        </View>
      )}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6C63FF" />
        </View>
      ) : error ? (
        <View style={styles.emptyState}>
          <ThemedText style={styles.errorText}>{error}</ThemedText>
          <Link href="/messages">
            <ThemedText style={styles.linkText}>Back to Messages</ThemedText>
          </Link>
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.messageList}
          renderItem={({ item }) => {
            const isMyMessage = item.senderId !== friendId;
            const timestamp = item.createdAt
              ? new Date(item.createdAt).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            const tickText = item.status === 'seen' ? '✓✓' : '✓';
            const tickColor = item.status === 'seen' ? '#F97316' : '#8B8BA7';

            return (
              <View
                style={[
                  styles.messageRow,
                  isMyMessage ? styles.messageRowRight : styles.messageRowLeft,
                ]}
              >
                <View
                  style={[
                    styles.messageBubble,
                    isMyMessage ? styles.myBubble : styles.friendBubble,
                    { backgroundColor: isMyMessage ? '#6C63FF' : bubbleColor },
                  ]}
                >
                  <ThemedText style={styles.messageText}>{item.content}</ThemedText>
                  <View style={styles.messageMeta}>
                    <ThemedText style={styles.metaTime}>{timestamp}</ThemedText>
                    {isMyMessage && (
                      <ThemedText style={[styles.metaStatus, { color: tickColor }]}> 
                        {tickText}
                      </ThemedText>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <ThemedText style={styles.emptyTitle}>No messages yet</ThemedText>
              <ThemedText style={styles.emptySubtitle}>Send the first message to start your chat.</ThemedText>
            </View>
          }
        />
      )}

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.inputRow}> 
        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="Write a message..."
          placeholderTextColor="#8B8BA7"
          style={styles.textInput}
          editable={!sending}
        />
        <Pressable
          style={[styles.sendButton, sending && styles.sendButtonDisabled]}
          disabled={!inputText.trim() || sending}
          onPress={handleSend}
        >
          <ThemedText style={styles.sendText}>{sending ? 'Sending' : 'Send'}</ThemedText>
        </Pressable>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BLACK,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  backButtonPlaceholder: {
    width: 60,
  },
  titleBlock: {
    flex: 1,
    alignItems: 'center',
  },
  backText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  chatTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  chatSubtitle: {
    fontSize: 12,
    color: LIGHT_GREY,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageList: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 6,
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 6,
  },
  messageRowLeft: {
    justifyContent: 'flex-start',
  },
  messageRowRight: {
    justifyContent: 'flex-end',
  },
  messageBubble: {
    maxWidth: '78%',
    padding: 14,
    borderRadius: 20,
  },
  myBubble: {
    borderTopRightRadius: 4,
  },
  friendBubble: {
    borderTopLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  messageMeta: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  metaTime: {
    fontSize: 11,
    color: LIGHT_GREY,
  },
  metaStatus: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 6,
  },
  inputRow: {
    borderTopWidth: 1,
    borderTopColor: '#222222',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textInput: {
    flex: 1,
    minHeight: 44,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#333333',
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  sendButton: {
    backgroundColor: ORANGE,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendText: {
    color: '#000000',
    fontWeight: '700',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
    color: '#FFFFFF',
  },
  emptySubtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: LIGHT_GREY,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: ORANGE,
    textAlign: 'center',
    marginBottom: 12,
    fontWeight: '600',
  },
  linkText: {
    fontSize: 15,
    color: ORANGE,
    fontWeight: '600',
  },
  callButton: {
    backgroundColor: ORANGE,
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callButtonIcon: {
    color: '#FFFFFF',
    fontSize: 20,
  },
  callOverlay: {
    position: 'absolute',
    top: 72,
    left: 16,
    right: 16,
    zIndex: 20,
    backgroundColor: DARK_GREY,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: ORANGE,
    shadowColor: BLACK,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 14,
  },
  callInfo: {
    alignItems: 'center',
    marginBottom: 20,
  },
  callAvatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: ORANGE,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  callAvatarText: {
    color: BLACK,
    fontSize: 34,
    fontWeight: '700',
  },
  callFriendName: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
    color: '#FFFFFF',
  },
  callStatusText: {
    fontSize: 14,
    color: LIGHT_GREY,
    marginBottom: 8,
  },
  callDurationText: {
    fontSize: 13,
    color: LIGHT_GREY,
  },
  callActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  controlButton: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#222222',
    paddingVertical: 14,
    paddingHorizontal: 18,
    minWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DARK_GREY,
  },
  acceptButton: {
    backgroundColor: ORANGE,
  },
  declineButton: {
    backgroundColor: ORANGE,
  },
  endButton: {
    backgroundColor: ORANGE,
  },
  secondaryButton: {
    backgroundColor: '#1A1A1A',
  },
  controlText: {
    color: '#FFFFFF',
    fontSize: 18,
    marginBottom: 4,
    fontWeight: '600',
  },
  controlLabel: {
    color: LIGHT_GREY,
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
});
