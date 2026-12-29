# Gemini assistant setup (Firebase AI Logic)

This site uses Firebase Authentication for Google sign-in and Firebase AI Logic for Gemini. The browser calls Firebase AI Logic directly through the Firebase SDK using the Gemini Developer API. No Gemini API key is required in browser code, and this path does not use the Cloud Function in `functions/`.

Firebase project: `planning-with-ai-f784e`  
Firebase Web app ID: `1:934815202981:web:76f4bbbc43fda3f4e8d74c`  
Production site: `https://wellanand012.github.io/`

## 1. Confirm Firebase AI Logic is enabled

1. Open the [Firebase AI Logic page](https://console.firebase.google.com/project/planning-with-ai-f784e/ailogic/).
2. Select **Get started** if setup has not already been completed.
3. Choose **Gemini Developer API**.
4. Complete the guided setup for the existing Web app.
5. Keep the model name in `app.js` as `gemini-4-hydrogen` unless you intentionally choose another supported model.

The Firebase AI Logic SDK uses the Firebase project configuration. Do not add a Gemini API key to `app.js`.

## 2. Verify reCAPTCHA Enterprise / App Check

`app.js` already contains a reCAPTCHA Enterprise **site key**. The previous placeholder instruction is out of date. Do not replace the existing value unless you confirm it is not the key registered for this Firebase Web app.

1. In Google Cloud Console, select project `planning-with-ai-f784e` and open reCAPTCHA Enterprise.
2. Confirm the key is a **Web / score-based** key and that `wellanand012.github.io` is an allowed domain. For App Check, do not enable checkbox challenges.
3. In Firebase Console, open **Security → App Check → Apps**.
4. Open the portfolio Web app and confirm its reCAPTCHA Enterprise provider uses the same site key that is already in `app.js`.
5. In **App Check → APIs**, confirm **Firebase AI Logic** enforcement is enabled.

The site key is intended to be public in browser code. Never put a reCAPTCHA secret key, service-account key, or other private credential in `app.js`, GitHub, or chat.

## 3. Google sign-in

In Firebase Console, open **Authentication → Sign-in method** and confirm **Google** is enabled. Under **Authentication → Settings → Authorized domains**, confirm `wellanand012.github.io` is listed.

## 4. Publish and test

1. Commit the updated `app.js` and this setup guide to the GitHub repository.
2. Wait for GitHub Pages to publish the site.
3. Open `https://wellanand012.github.io/` and sign in with Google.
4. Open the Gemini assistant and send a simple test question.
5. If it fails, open the browser Developer Tools → **Console** and note the first Firebase error. Also check Firebase **App Check → APIs** metrics and the reCAPTCHA key's allowed domains.

## 5. About the Cloud Function backup

`functions/index.js` contains a separate callable-function implementation that expects a server-side secret named `GEMINI_API_KEY`. It is not called by the current `app.js` frontend. Do not deploy or configure this backup unless you specifically decide to switch the frontend to the Cloud Function architecture. If used, store its key with Firebase Functions secrets; never put it in website code.

## Notes

- Firebase AI Logic requests from a public web app must pass App Check.
- Gemini Developer API availability and quotas are governed by Google's current plan and usage terms.
- The assistant currently does not store chat history.
