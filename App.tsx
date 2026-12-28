import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SplashLoader } from './src/components/SplashLoader';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { AllFeedsScreen } from './src/screens/AllFeedsScreen';
import { ArticleDetailScreen } from './src/screens/ArticleDetailScreen';
import { CreatePostScreen } from './src/screens/CreatePostScreen';
import { SignInSignUpScreen } from './src/screens/SignInSignUpScreen';
import { ProfileDraftsScreen } from './src/screens/ProfileDraftsScreen';
import { CommentsScreen } from './src/screens/CommentsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { colors } from './src/theme/tokens';
import type { RootStackParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppShell() {
  const { loading } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [splashMounted, setSplashMounted] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setMinDelayDone(true), 1800);
    return () => clearTimeout(timer);
  }, []);

  const showSplash = loading || !minDelayDone;

  return (
    <>
      <NavigationContainer>
        <StatusBar style="dark" backgroundColor={colors.light.surface} />
        <Stack.Navigator
          initialRouteName="AllFeeds"
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.light.surface },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="AllFeeds" component={AllFeedsScreen} />
          <Stack.Screen name="ArticleDetail" component={ArticleDetailScreen} />
          <Stack.Screen
            name="CreatePost"
            component={CreatePostScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen
            name="SignInSignUp"
            component={SignInSignUpScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen name="ProfileDrafts" component={ProfileDraftsScreen} />
          <Stack.Screen
            name="Comments"
            component={CommentsScreen}
            options={{ animation: 'slide_from_bottom' }}
          />
          <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>

      {splashMounted && (
        <SplashLoader visible={showSplash} onFinish={() => setSplashMounted(false)} />
      )}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
