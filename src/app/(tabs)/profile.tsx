import { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useThemeColor } from '@/hooks/use-theme-color';
import { UserProfile, getProfileApi, updateProfileApi } from '@/utils/api';

const defaultProfile: UserProfile = {
  name: '',
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  phoneNumber: '',
  dob: '',
  gender: 'Prefer not to say',
  bio: '',
  country: '',
  city: '',
  address: '',
  occupation: '',
  company: '',
  education: '',
  skills: [],
  relationshipStatus: 'none',
  interests: [],
  profilePicture: '',
  coverPhoto: '',
};

export default function ProfileScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [skillsText, setSkillsText] = useState('');
  const [interestsText, setInterestsText] = useState('');

  const tintColor = useThemeColor({}, 'tint');
  const elementBg = useThemeColor({}, 'backgroundElement');
  const background = useThemeColor({}, 'background');


  useEffect(() => {
    let mounted = true;

    getProfileApi()
      .then((result) => {
        if (!mounted) return;
        setProfile({
          ...defaultProfile,
          ...result.user,
          dob: result.user.dob ? String(result.user.dob).slice(0, 10) : '',
        
        });
      })
      .catch((error) => {
        Alert.alert('Profile load failed', String(error.message || error));
        router.replace('/(auth)/login');
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [router]);

  const onChange = (key: keyof UserProfile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);

    const payload: Partial<UserProfile> = {
      firstName: profile.firstName,
      lastName: profile.lastName,
      username: profile.username,
      phoneNumber: profile.phoneNumber,
      dob: profile.dob,
      gender: profile.gender,
      bio: profile.bio,
      country: profile.country,
      city: profile.city,
      profilePicture: profile.profilePicture,
      coverPhoto: profile.coverPhoto,
    
    };

    try {
      const result = await updateProfileApi(payload);
      setProfile({
        ...defaultProfile,
        ...result.user,
        dob: result.user.dob ? String(result.user.dob).slice(0, 10) : '',
      });
  
      Alert.alert('Profile saved', 'Your profile info was updated successfully.');
    } catch (error: unknown) {
      Alert.alert('Save failed', String(error instanceof Error ? error.message : error));
    } finally {
      setSaving(false);
    }
  };

  const renderField = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    readOnly = false,
    placeholder = '',
  ) => (
    <View style={styles.fieldGroup}>
      <ThemedText style={styles.fieldLabel}>{label}</ThemedText>
      <TextInput
        style={[styles.textInput, { backgroundColor: elementBg }]}
        value={value}
        onChangeText={onChangeText}
        editable={!readOnly}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
      />
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: background }]}> 
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={tintColor} />
          <ThemedText style={styles.loadingText}>Loading profile...</ThemedText>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: background }]}> 
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ThemedText type="title" style={styles.pageTitle}>Profile</ThemedText>
        <ThemedText style={styles.pageSubtitle}>Update your personal and professional details.</ThemedText>

        <View style={[styles.card, { backgroundColor: elementBg }]}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Media</ThemedText>
          {profile.coverPhoto ? (
            <Image source={{ uri: profile.coverPhoto }} style={styles.coverPhoto} />
          ) : (
            <View style={[styles.placeholderBox, { backgroundColor: '#1F2937' }]}> 
              <ThemedText style={styles.placeholderText}>Cover Photo URL</ThemedText>
            </View>
          )}
          {renderField('Cover Photo URL', profile.coverPhoto, (text) => onChange('coverPhoto', text), false, 'Paste image URL')}
          {profile.profilePicture ? (
            <Image source={{ uri: profile.profilePicture }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: '#1F2937' }]}> 
              <ThemedText style={styles.avatarPlaceholderText}>Profile</ThemedText>
            </View>
          )}
          {renderField('Profile Picture URL', profile.profilePicture, (text) => onChange('profilePicture', text), false, 'Paste image URL')}
        </View>

        <View style={[styles.card, { backgroundColor: elementBg }]}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Personal Information</ThemedText>
          {renderField('First Name', profile.firstName, (text) => onChange('firstName', text), false, 'First Name')}
          {renderField('Last Name', profile.lastName, (text) => onChange('lastName', text), false, 'Last Name')}
          {renderField('Username', profile.username, (text) => onChange('username', text), false, 'Username')}
          {renderField('Email', profile.email, () => {}, true, 'Read-only')}
          {renderField('Phone Number', profile.phoneNumber, (text) => onChange('phoneNumber', text), false, 'Phone Number')}
          {renderField('Date of Birth', profile.dob, (text) => onChange('dob', text), false, 'YYYY-MM-DD')}
          {renderField('Gender', profile.gender, (text) => onChange('gender', text), false, 'Gender')}
          {renderField('Bio / About Me', profile.bio, (text) => onChange('bio', text), false, 'Write a short bio')}
          {renderField('Country', profile.country, (text) => onChange('country', text), false, 'Country')}
          {renderField('City', profile.city, (text) => onChange('city', text), false, 'City')}
                 </View>

       

     

        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: tintColor }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <ThemedText style={styles.saveButtonText}>Save Profile</ThemedText>
          )}
        </TouchableOpacity>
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
    paddingBottom: 40,
    gap: 20,
  },
  pageTitle: {
    marginBottom: 4,
  },
  pageSubtitle: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 24,
    padding: 18,
    gap: 14,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontWeight: '700',
  },
  textInput: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#38434F',
    padding: Platform.select({ ios: 16, android: 12, default: 14 }),
    color: '#FFFFFF',
  },
  coverPhoto: {
    width: '100%',
    height: 140,
    borderRadius: 18,
    marginBottom: 12,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 48,
    marginBottom: 12,
    alignSelf: 'center',
  },
  avatarPlaceholder: {
    width: 92,
    height: 92,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    alignSelf: 'center',
  },
  avatarPlaceholderText: {
    color: '#E5E7EB',
    fontWeight: '700',
  },
  placeholderBox: {
    width: '100%',
    height: 120,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  placeholderText: {
    color: '#9CA3AF',
  },
  saveButton: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 14,
  },
});
