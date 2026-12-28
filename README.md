# CyberSphere Mobile (React Native + Expo)

Built from the Stitch project **Blog Reader Mobile App Design** (`781105902275893063`) and connected to the live CyberSphere API (`https://blog.unrollloop.com`).

## Screens Implemented
1. **All Feeds** (`src/screens/AllFeedsScreen.tsx`) — Warm organic editorial feed with live search, category filter chips, Featured Story card with curved arch hero transition, pull-to-refresh, and floating bottom navigation dock.
2. **Article Detail** (`src/screens/ArticleDetailScreen.tsx`) — Full-bleed hero with convex arch mask, Prev/Next article navigation, bookmarking (persisted locally), double-tap to like with heart burst animation, 6 emoji reactions synced to `/api/blogs/:id/reactions`, floating sage heart dock, and share sheet (Copy Link + native share).
3. **Create Post** (`src/screens/CreatePostScreen.tsx`) — Cover image picker, headline/summary pill inputs, category chips, tag composer, Markdown formatting toolbar, Save Draft & Publish Article actions wired to `POST /api/blogs`.
4. **Sign In & Sign Up** (`src/screens/SignInSignUpScreen.tsx`) — Curved arch header, animated sliding Sign In / Sign Up segmented switcher, password visibility toggle, auth persistence via AsyncStorage, and account overview when signed in.

## Run Locally
```bash
cd mobile
npm install
npm start
```

Press `a` for Android emulator, `i` for iOS simulator, or scan the QR code with Expo Go.

## Note on Auth
The live Worker backend enforces Cloudflare Turnstile on `/api/auth/signin` and `/api/auth/signup`. For production mobile login, pair this screen with **Aegis IAM SSO** (PKCE via `expo-auth-session`) or a Turnstile WebView widget.
