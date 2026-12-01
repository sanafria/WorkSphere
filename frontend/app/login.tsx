import React, { useState } from 'react';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useAuth } from '@/src/auth';
import { Button, Field } from '@/src/components/ui';
import { colors, fonts, radius, spacing } from '@/src/theme';

const BG = 'https://images.unsplash.com/photo-1731349219592-60ca16964631?crop=entropy&cs=srgb&fm=jpg&q=70&w=1200';

export default function Login() {
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!identifier.trim() || !password) { setError('Enter your User ID / USN and password.'); return; }
    setError(''); setLoading(true);
    try {
      const u = await login(identifier.trim(), password);
      router.replace(`/${u.role}` as any);
    } catch (e: any) {
      setError(e.message);
    } finally { setLoading(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <Image source={{ uri: BG }} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={['rgba(115,0,10,0.55)', 'rgba(251,248,242,0.92)', colors.surface]} locations={[0, 0.45, 0.7]} style={StyleSheet.absoluteFill} />
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: spacing.xl, paddingTop: insets.top + spacing.xxxl, paddingBottom: insets.bottom + spacing.xl }} keyboardShouldPersistTaps="handled">
        <View style={styles.crest}><Ionicons name="school" size={28} color={colors.onBrand} /></View>
        <Text style={styles.brand}>WorkSphere</Text>
        <Text style={styles.tag}>SDMCET · Information Science & Engineering</Text>
        <View style={styles.card}>
          <Text style={styles.h}>Sign in</Text>
          <Text style={styles.sub}>Students, Faculty, HOD and Admin use the same portal credentials.</Text>
          <Field label="User ID / USN / Email" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoCorrect={false} placeholder="e.g. 2SD24IS041 or ISDT09" testID="login-identifier-input" returnKeyType="next" />
          <View>
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry={!show} placeholder="Your password" testID="login-password-input" onSubmitEditing={submit} returnKeyType="go" />
            <Text onPress={() => setShow(!show)} style={styles.show} testID="login-toggle-password">{show ? 'Hide' : 'Show'}</Text>
          </View>
          {!!error && <Text style={styles.err} testID="login-error-text">{error}</Text>}
          <Button title={loading ? 'Authenticating…' : 'Sign in'} onPress={submit} loading={loading} testID="login-submit-button" />
          <Text style={styles.note}>First request may take up to a minute while the server wakes up.</Text>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  crest: { width: 56, height: 56, borderRadius: radius.md, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  brand: { fontFamily: fonts.display, fontSize: 40, color: colors.onSurface },
  tag: { fontFamily: fonts.text, fontSize: 13, color: colors.muted, marginBottom: spacing.xl },
  card: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.lg, borderWidth: 1, borderColor: colors.border },
  h: { fontFamily: fonts.display, fontSize: 24, color: colors.onSurface },
  sub: { fontFamily: fonts.text, fontSize: 13, color: colors.muted, marginTop: -spacing.sm },
  show: { position: 'absolute', right: spacing.md, bottom: 14, fontFamily: fonts.text, fontWeight: '700', color: colors.brand, fontSize: 13 },
  err: { fontFamily: fonts.text, color: colors.error, fontSize: 13 },
  note: { fontFamily: fonts.text, fontSize: 11, color: colors.muted, textAlign: 'center' },
});
