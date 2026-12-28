# Pi Roam Home Screen sign-in

On iPhone, Pi Roam can open from your Home Screen signed out even when you’re signed in to Safari. This plugin adds a field where you can paste a one-time sign-in link. The web app remembers your session the next time you open it.

## Install the plugin

On the computer running Pi Roam, run these commands once:

```sh
gh repo clone bscott/pi-device-sign-in
cd pi-device-sign-in
npm ci --ignore-scripts
pi-roam plugin install "$PWD"
```

Keep the folder in place. Pi Roam loads the plugin from there.

## Sign in on your iPhone

1. Open Pi Roam in Safari and sign in. Tap **Share → Add to Home Screen**, turn on **Open as Web App**, and tap **Add**. Skip this step if you already have the web app.
2. In Safari, open **Your settings → Sign-ins and security → Sign in another device**.
3. Tap **Copy**, then **close the sign-in dialog before leaving Safari**. Don’t open or share the link.
4. Launch Pi Roam from your Home Screen. Touch and hold the sign-in field, choose **Paste**, then tap **Sign in**.

## If the link is rejected

Each link works once and expires after 10 minutes. Making a new link invalidates the previous one. Make sure Safari and the Home Screen app use the same Pi Roam address, then tap **Make a new link** in Safari and repeat steps 3 and 4.

## License

[MIT](LICENSE) © 2026 Brian Scott.
