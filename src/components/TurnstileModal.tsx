import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { authApi } from '../services/api';
import { colors, fontSizes, radii, spacing } from '../theme/tokens';

const c = colors.light;

const FALLBACK_SITE_KEY =
  process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || '1x00000000000000000000AA';

interface TurnstileModalProps {
  visible: boolean;
  onVerify: (token: string) => void;
  onCancel: () => void;
  onError?: (message: string) => void;
}

const buildTurnstileHtml = (siteKey: string) => `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onLoadTurnstile" async defer></script>
    <style>
      body {
        margin: 0;
        padding: 24px 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        box-sizing: border-box;
        background: #FCF9F6;
        font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      }
    </style>
  </head>
  <body>
    <div id="cf-widget"></div>
    <script>
      function post(msg) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify(msg));
        }
      }
      function onLoadTurnstile() {
        try {
          turnstile.render('#cf-widget', {
            sitekey: '${siteKey}',
            theme: 'light',
            callback: function(token) { post({ type: 'token', token: token }); },
            'error-callback': function() { post({ type: 'error', message: 'Verification failed. Please try again.' }); },
            'expired-callback': function() { post({ type: 'expired' }); }
          });
        } catch (err) {
          post({ type: 'error', message: String(err) });
        }
      }
    </script>
  </body>
</html>`;

export function TurnstileModal({ visible, onVerify, onCancel, onError }: TurnstileModalProps) {
  const [siteKey, setSiteKey] = useState<string>(FALLBACK_SITE_KEY);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [webLoading, setWebLoading] = useState(true);
  const webContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    authApi
      .authConfig()
      .then((cfg) => {
        if (active && cfg.turnstileSiteKey) {
          setSiteKey(cfg.turnstileSiteKey);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setConfigLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible || !configLoaded) return;
    setWebLoading(true);
    let widgetId: string | undefined;
    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !webContainerRef.current) return;
      const w = window as any;
      if (!w.turnstile) return;
      setWebLoading(false);
      webContainerRef.current.innerHTML = '';
      widgetId = w.turnstile.render(webContainerRef.current, {
        sitekey: siteKey,
        theme: 'light',
        callback: (token: string) => onVerify(token),
        'error-callback': () => onError?.('Security verification failed. Please retry.'),
      });
    };

    const existing = document.getElementById('cf-turnstile-mobile-web');
    if (existing && (window as any).turnstile) {
      renderWidget();
    } else if (!existing) {
      const script = document.createElement('script');
      script.id = 'cf-turnstile-mobile-web';
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = renderWidget;
      script.onerror = () => onError?.('Unable to load Cloudflare Turnstile.');
      document.head.appendChild(script);
    } else {
      existing.addEventListener('load', renderWidget);
    }

    return () => {
      cancelled = true;
      try {
        if (widgetId && (window as any).turnstile?.remove) {
          (window as any).turnstile.remove(widgetId);
        }
      } catch {
        // ignore cleanup errors
      }
    };
  }, [visible, configLoaded, siteKey, onVerify, onError]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Ionicons name="shield-checkmark-outline" size={18} color={c.primary} />
              <Text style={styles.title}>Security Check</Text>
            </View>
            <Pressable onPress={onCancel} accessibilityLabel="Close verification" style={styles.closeBtn}>
              <Ionicons name="close" size={18} color={c.onSurface} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            Complete this quick verification to continue signing in.
          </Text>

          <View style={styles.widgetBox}>
            {!configLoaded ? (
              <View style={styles.webWrap}>
                <ActivityIndicator size="small" color={c.primary} />
              </View>
            ) : Platform.OS === 'web' ? (
              <View style={styles.webWrap}>
                {webLoading && <ActivityIndicator size="small" color={c.primary} />}
                <div ref={webContainerRef} />
              </View>
            ) : (
              <WebView
                originWhitelist={['*']}
                source={{
                  html: buildTurnstileHtml(siteKey),
                  baseUrl: 'https://blog.unrollloop.com',
                }}
                javaScriptEnabled
                domStorageEnabled
                style={styles.webView}
                onMessage={(event) => {
                  try {
                    const data = JSON.parse(event.nativeEvent.data);
                    if (data.type === 'token' && data.token) {
                      onVerify(data.token);
                    } else if (data.type === 'error') {
                      onError?.(data.message || 'Verification failed.');
                    }
                  } catch {
                    // ignore malformed message
                  }
                }}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28,28,26,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.pageMargin,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radii.xl,
    backgroundColor: c.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: fontSizes.titleMd,
    fontWeight: '700',
    color: c.onSurface,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    backgroundColor: c.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: fontSizes.bodyMd,
    color: c.onSurfaceVariant,
  },
  widgetBox: {
    minHeight: 110,
    borderRadius: radii.default,
    overflow: 'hidden',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.outlineVariant,
    marginTop: 6,
  },
  webWrap: {
    minHeight: 110,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  webView: {
    height: 120,
    backgroundColor: c.surface,
  },
});
