# Home Screen sign-in

A signed-out standalone Pi Roam web app can open a one-time device link without sending the user back to Safari. Ordinary tabs and signed-in screens are unchanged. No core edits or new server endpoints.

1. Open this Pi's HTTPS address in Safari (iOS 26.2 or newer). Share → Add to Home Screen → Open as Web App **on**. Open the icon once while online.
2. In Safari, signed in at the same address, open **Your settings → Sign-ins and security → Sign in another device**. Tap **Copy**, then **close the sign-in dialog before switching apps**. Do not open or share the link.
3. In the Home Screen app, touch and hold the input field, choose **Paste**, then tap **Sign in**. You can also use **Paste sign-in link** and allow clipboard access when prompted.

The link works once, for ten minutes. Generating another link invalidates the previous one. If Pi rejects it, choose **Make a new link** in Safari, copy it, close the dialog, and paste manually.

The page reads the clipboard only on request. It accepts only same-origin `/_pi-roam/sign-in/link/` device links, not owner links, invites or Radius relays. The form submits the fragment directly to Pi Roam’s same-origin device endpoint, saves the returned session under Pi’s SIGN_IN_STORAGE key as the native sign-in page does, and opens `/`. No token goes in the Home Screen shortcut. To remove the form, turn off **Home Screen sign-in** in Plugins and reopen the app.

## Development

Run `npm ci --ignore-scripts`, `npm run check`, and `npm test` (Chromium on PATH or set CHROMIUM_BIN). Install this folder with `pi-roam plugin install "$PWD"`. The script uses PageHeadScripts and the signed-out screen's heading; recheck after Pi Roam changes its signed-out markup.
