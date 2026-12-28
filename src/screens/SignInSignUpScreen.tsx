import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CurvedArch } from '../components/CurvedArch';
import { SphereLogo } from '../components/SphereLogo';
import { TurnstileModal } from '../components/TurnstileModal';
import { useAuth } from '../contexts/AuthContext';
import { colors, fontSizes, radii, shadows, spacing } from '../theme/tokens';
import type { RootStackParamList } from '../types';

WebBrowser.maybeCompleteAuthSession();

type Props = NativeStackScreenProps<RootStackParamList, 'SignInSignUp'>;

const c = colors.light;
const AEGIS_ISSUER = 'https://iam.unrollloop.com';
const AEGIS_CLIENT_ID = 'client_blog2decode_app';
const aegisDiscovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: `${AEGIS_ISSUER}/oauth/authorize`,
  tokenEndpoint: `${AEGIS_ISSUER}/oauth/token`,
};

export function SignInSignUpScreen({ navigation, route }: Props) {
  const { user, signIn, signUp, signInWithAegis, completeAegisSignup, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'signin' | 'signup'>(route.params?.initialMode || 'signin');
  const [trackWidth, setTrackWidth] = useState(0);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ssoLoading, setSsoLoading] = useState(false);

  // Turnstile modal state
  const [turnstileVisible, setTurnstileVisible] = useState(false);

  // Aegis new-user role selection state
  const [pendingTempToken, setPendingTempToken] = useState<string | null>(null);
  const [roleModalEmail, setRoleModalEmail] = useState<string>('');

  const slideAnim = useRef(new Animated.Value(mode === 'signin' ? 0 : 1)).current;

  const redirectUri = AuthSession.makeRedirectUri({
    scheme: 'cybersphere',
    path: 'auth/callback',
  });

  const [request, response, promptAsync] = AuthSession.useAuthRequest(
    {
      clientId: AEGIS_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
    },
    aegisDiscovery
  );

  // Handle OAuth redirect callback from Aegis IAM
  useEffect(() => {
    if (!response) return;

    if (response.type === 'success' && response.params.code && request?.codeVerifier) {
      setSsoLoading(true);
      signInWithAegis({
        code: response.params.code,
        codeVerifier: request.codeVerifier,
        redirectUri,
      })
        .then((res) => {
          if (res.requiresRoleSelection && res.tempToken) {
            setPendingTempToken(res.tempToken);
            setRoleModalEmail(res.userinfo?.email || '');
          } else {
            navigation.navigate('AllFeeds');
          }
        })
        .catch((err: any) => {
          Alert.alert('Aegis SSO failed', err?.message || 'Unable to complete sign-in.');
        })
        .finally(() => setSsoLoading(false));
    } else if (response.type === 'error') {
      Alert.alert(
        'Aegis SSO error',
        response.error?.description || response.error?.message || 'Authorization failed.'
      );
    }
  }, [response, request, redirectUri, signInWithAegis, navigation]);

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next);
    Animated.timing(slideAnim, {
      toValue: next === 'signin' ? 0 : 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  };

  const thumbTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(0, (trackWidth - 8) / 2)],
  });

  // Step 1: validate form and open Turnstile modal
  const handleFormPress = () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && (!name.trim() || password.length < 8)) {
      Alert.alert(
        'Check your details',
        'Please enter your full name and a password with at least 8 characters.'
      );
      return;
    }
    setTurnstileVisible(true);
  };

  // Step 2: once Turnstile yields a token, call the backend
  const handleTurnstileVerified = useCallback(
    async (turnstileToken: string) => {
      setTurnstileVisible(false);
      setSubmitting(true);
      try {
        if (mode === 'signin') {
          await signIn(email, password, turnstileToken);
        } else {
          await signUp(name, email, password, 'author', turnstileToken);
        }
        navigation.navigate('AllFeeds');
      } catch (err: any) {
        Alert.alert('Authentication failed', err?.message || 'Unable to sign in right now.');
      } finally {
        setSubmitting(false);
      }
    },
    [mode, email, password, name, signIn, signUp, navigation]
  );

  const handleTurnstileError = useCallback((msg: string) => {
    setTurnstileVisible(false);
    Alert.alert('Verification error', msg);
  }, []);

  const handleAegisPress = async () => {
    if (!request) return;
    try {
      await promptAsync();
    } catch (err: any) {
      Alert.alert('SSO error', err?.message || 'Could not open Aegis IAM sign-in.');
    }
  };

  const handleRoleChoice = async (role: 'reader' | 'author') => {
    if (!pendingTempToken) return;
    setSsoLoading(true);
    try {
      await completeAegisSignup(pendingTempToken, role);
      setPendingTempToken(null);
      navigation.navigate('AllFeeds');
    } catch (err: any) {
      Alert.alert('Signup failed', err?.message || 'Could not complete account setup.');
    } finally {
      setSsoLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    Alert.alert('Signed out', 'You have been signed out of CyberSphere.');
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Editorial Curved Arch Hero Header */}
        <LinearGradient colors={['#2E2620', '#5D3B25']} style={styles.hero}>
          <View style={[styles.heroTopBar, { paddingTop: insets.top + 8 }]}>
            <Pressable
              accessibilityLabel="Back to feeds"
              onPress={() => navigation.goBack()}
              style={styles.circleBtn}
            >
              <Ionicons name="chevron-back" size={20} color={c.onSurface} />
            </Pressable>
            <View style={styles.idPill}>
              <Text style={styles.idPillText}>Unroll Loop ID</Text>
            </View>
          </View>

          <View style={styles.heroCenter}>
            <View style={styles.brandCircle}>
              <SphereLogo size={46} />
            </View>
            <Text style={styles.heroTitle}>
              {user
                ? `Hi, ${user.name || 'Reader'}`
                : mode === 'signin'
                ? 'Welcome Back'
                : 'Join CyberSphere'}
            </Text>
            <Text style={styles.heroSubtitle}>
              {user
                ? user.email || 'Signed in to CyberSphere'
                : mode === 'signin'
                ? 'Sign in to read, like, and publish on CyberSphere'
                : 'Create your reader & author profile in seconds'}
            </Text>
          </View>

          <CurvedArch fill={c.surface} height={32} />
        </LinearGradient>

        <View style={styles.body}>
          {user ? (
            <View style={styles.signedInCard}>
              <Text style={styles.signedInTitle}>Active Account</Text>
              <Text style={styles.signedInMeta}>Role: {user.role}</Text>
              {(user.role === 'author' || user.role === 'admin') && (
                <Pressable
                  style={styles.primaryBtn}
                  onPress={() => navigation.navigate('CreatePost')}
                >
                  <Ionicons name="create-outline" size={18} color={c.onPrimary} />
                  <Text style={styles.primaryBtnText}>Write a New Article</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => navigation.navigate('AllFeeds', { tab: 'saved' })}
              >
                <Text style={styles.secondaryBtnText}>Saved Articles</Text>
              </Pressable>
              <Pressable style={styles.secondaryBtn} onPress={handleSignOut}>
                <Text style={styles.secondaryBtnText}>Sign Out</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Animated Sliding Segmented Mode Switcher */}
              <View
                style={styles.switchTrack}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              >
                {trackWidth > 0 && (
                  <Animated.View
                    style={[
                      styles.switchThumb,
                      {
                        width: (trackWidth - 8) / 2,
                        transform: [{ translateX: thumbTranslateX }],
                      },
                    ]}
                  />
                )}
                <Pressable style={styles.switchTab} onPress={() => switchMode('signin')}>
                  <Text
                    style={[
                      styles.switchTabText,
                      mode === 'signin' && styles.switchTabTextActive,
                    ]}
                  >
                    Sign In
                  </Text>
                </Pressable>
                <Pressable style={styles.switchTab} onPress={() => switchMode('signup')}>
                  <Text
                    style={[
                      styles.switchTabText,
                      mode === 'signup' && styles.switchTabTextActive,
                    ]}
                  >
                    Sign Up
                  </Text>
                </Pressable>
              </View>

              {/* Form Fields */}
              <View style={styles.form}>
                {mode === 'signup' && (
                  <View style={styles.field}>
                    <Text style={styles.label}>Full Name</Text>
                    <View style={styles.inputWrap}>
                      <Ionicons name="person-outline" size={18} color={c.onSurfaceVariant} />
                      <TextInput
                        value={name}
                        onChangeText={setName}
                        placeholder="Elena Vance"
                        placeholderTextColor={c.onSurfaceVariant}
                        autoCapitalize="words"
                        style={styles.input}
                      />
                    </View>
                  </View>
                )}

                <View style={styles.field}>
                  <Text style={styles.label}>
                    {mode === 'signin' ? 'Email Address' : 'Work or Author Email'}
                  </Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="mail-outline" size={18} color={c.onSurfaceVariant} />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@unrollloop.com"
                      placeholderTextColor={c.onSurfaceVariant}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      style={styles.input}
                    />
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    {mode === 'signin' ? 'Password' : 'Create Password'}
                  </Text>
                  <View style={styles.inputWrap}>
                    <Ionicons name="lock-closed-outline" size={18} color={c.onSurfaceVariant} />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder={
                        mode === 'signin' ? 'Enter your password' : 'At least 8 characters'
                      }
                      placeholderTextColor={c.onSurfaceVariant}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      style={styles.input}
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      accessibilityLabel="Toggle password visibility"
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={18}
                        color={c.onSurfaceVariant}
                      />
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={handleFormPress}
                  disabled={submitting}
                  style={[
                    styles.primaryBtn,
                    mode === 'signup' && { backgroundColor: c.secondary },
                    submitting && { opacity: 0.7 },
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={c.onPrimary} />
                  ) : (
                    <>
                      <Text style={styles.primaryBtnText}>
                        {mode === 'signin' ? 'Sign In to CyberSphere' : 'Create Author Account'}
                      </Text>
                      <Ionicons name="arrow-forward" size={18} color={c.onPrimary} />
                    </>
                  )}
                </Pressable>
              </View>

              {/* Divider */}
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>Or continue with</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Aegis IAM SSO (PKCE) */}
              <Pressable
                disabled={!request || ssoLoading}
                onPress={handleAegisPress}
                style={[styles.socialBtn, (ssoLoading || !request) && { opacity: 0.7 }]}
              >
                {ssoLoading ? (
                  <ActivityIndicator size="small" color={c.primary} />
                ) : (
                  <>
                    <Ionicons name="key-outline" size={18} color={c.primary} />
                    <Text style={styles.socialText}>Continue with Aegis SSO</Text>
                  </>
                )}
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      {/* Cloudflare Turnstile Verification Modal (WebView on Android/iOS, JS widget on Web) */}
      <TurnstileModal
        visible={turnstileVisible}
        onVerify={handleTurnstileVerified}
        onCancel={() => setTurnstileVisible(false)}
        onError={handleTurnstileError}
      />

      {/* Aegis New-User Role Selection Modal */}
      <Modal
        visible={!!pendingTempToken}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingTempToken(null)}
      >
        <View style={styles.roleBackdrop}>
          <View style={styles.roleCard}>
            <Text style={styles.roleTitle}>Choose Account Type</Text>
            <Text style={styles.roleSub}>
              Welcome{roleModalEmail ? `, ${roleModalEmail}` : ''}! How would you like to use
              CyberSphere?
            </Text>

            <Pressable
              style={styles.roleOption}
              disabled={ssoLoading}
              onPress={() => handleRoleChoice('reader')}
            >
              <Ionicons name="book-outline" size={20} color={c.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.roleOptionTitle}>Reader</Text>
                <Text style={styles.roleOptionDesc}>Read, bookmark, react, and comment</Text>
              </View>
            </Pressable>

            <Pressable
              style={[styles.roleOption, { borderColor: c.secondary }]}
              disabled={ssoLoading}
              onPress={() => handleRoleChoice('author')}
            >
              <Ionicons name="create-outline" size={20} color={c.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.roleOptionTitle, { color: c.secondary }]}>Author</Text>
                <Text style={styles.roleOptionDesc}>Read and publish articles on CyberSphere</Text>
              </View>
            </Pressable>

            {ssoLoading && <ActivityIndicator size="small" color={c.primary} />}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: c.surface,
  },
  hero: {
    height: 235,
    paddingHorizontal: spacing.pageMargin,
    position: 'relative',
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.full,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  idPillText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  heroCenter: {
    alignItems: 'center',
    marginTop: 14,
    gap: 6,
  },
  brandCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  heroTitle: {
    fontSize: fontSizes.headlineMd,
    fontWeight: '700',
    color: c.onPrimary,
  },
  heroSubtitle: {
    fontSize: fontSizes.bodyMd,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
  },
  body: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.md,
    gap: spacing.lg,
  },
  switchTrack: {
    position: 'relative',
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  switchThumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    ...shadows.subtle,
  },
  switchTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  switchTabText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.onSurfaceVariant,
  },
  switchTabTextActive: {
    color: c.onPrimary,
  },
  form: {
    gap: spacing.md,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.onSurface,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  input: {
    flex: 1,
    fontSize: fontSizes.bodyMd,
    color: c.onSurface,
    padding: 0,
  },
  primaryBtn: {
    marginTop: 6,
    paddingVertical: 14,
    borderRadius: radii.full,
    backgroundColor: c.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.onPrimary,
  },
  secondaryBtn: {
    paddingVertical: 13,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    backgroundColor: c.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: fontSizes.labelLg,
    fontWeight: '600',
    color: c.primary,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: c.outlineVariant,
  },
  dividerText: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
  },
  socialText: {
    fontSize: fontSizes.labelMd,
    fontWeight: '600',
    color: c.primary,
  },
  signedInCard: {
    borderRadius: radii.xl,
    padding: spacing.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    gap: spacing.md,
  },
  signedInTitle: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
  },
  signedInMeta: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  roleBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,28,26,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.pageMargin,
  },
  roleCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    padding: spacing.xl,
    gap: spacing.md,
  },
  roleTitle: {
    fontSize: fontSizes.titleLg,
    fontWeight: '700',
    color: c.onSurface,
  },
  roleSub: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    backgroundColor: c.surface,
  },
  roleOptionTitle: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.primary,
  },
  roleOptionDesc: {
    fontSize: fontSizes.labelSm,
    color: c.onSurfaceVariant,
  },
});
