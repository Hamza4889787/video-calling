import { StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

interface SocialLoginButtonsProps {
  onGooglePress: () => void;
  onFacebookPress: () => void;
  onApplePress: () => void;
  style?: ViewStyle;
}

interface SocialButtonProps {
  icon: string;
  label: string;
  onPress: () => void;
  backgroundColor: string;
}

const SocialButton = ({ icon, label, onPress, backgroundColor }: SocialButtonProps) => {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <ThemedText style={styles.icon}>{icon}</ThemedText>
    </TouchableOpacity>
  );
};

export const SocialLoginButtons = ({
  onGooglePress,
  onFacebookPress,
  onApplePress,
  style,
}: SocialLoginButtonsProps) => {
  const handleGooglePress = () => {
    console.log('🔵 Google Login Pressed');
    onGooglePress();
  };

  const handleFacebookPress = () => {
    console.log('🔷 Facebook Login Pressed');
    onFacebookPress();
  };

  const handleApplePress = () => {
    console.log('⬛ Apple Login Pressed');
    onApplePress();
  };

  return (
    <ThemedView style={[styles.container, style]}>
      <SocialButton
        icon="G"
        label="Google"
        onPress={handleGooglePress}
        backgroundColor="#fff"
      />
      <SocialButton
        icon="f"
        label="Facebook"
        onPress={handleFacebookPress}
        backgroundColor="#fff"
      />
      <SocialButton
        icon="A"
        label="Apple"
        onPress={handleApplePress}
        backgroundColor="#fff"
      />
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 10,
    backgroundColor: 'transparent',
  },
  button: {
    width: 50,
    height: 50,
    borderRadius: "50%",
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  
  },
  icon: {
    
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000',
  },
});
