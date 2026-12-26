# DailyPulse — Build & Install Android APK

Your app is wrapped with **Capacitor** + **@capacitor/local-notifications** and configured with a **GitHub Actions** cloud workflow so you can get a real installable **`.apk`** without installing Android Studio.

## Steps to download your APK (3 minutes)

1. **Create a new GitHub repository** (e.g., `dailypulse-app`). It can be Public or Private.
2. **Push this folder to GitHub** from `e:\Projects\Remainder App`:
   ```powershell
   git init
   git add .
   git commit -m "Initial DailyPulse Android APK setup"
   git branch -M main
   git remote add origin https://github.com/<YOUR-USERNAME>/dailypulse-app.git
   git push -u origin main
   ```
3. **Wait for the cloud build**:
   - Open your repository on GitHub → click the **Actions** tab.
   - You will see **Build Android APK** running automatically (takes ~3–5 minutes).
4. **Download & install on your Android phone**:
   - Once it shows a green check ✅, click the workflow run.
   - Under **Artifacts**, download **`DailyPulse-Android-APK`**.
   - Unzip it to get **`DailyPulse-debug.apk`**.
   - Transfer it to your Android phone (or open GitHub in your phone browser to download directly), tap it to install, and allow *"Install unknown apps"* if prompted.

## After installing on your phone
- Open **DailyPulse** → go to **Settings** → tap **Enable** under *Browser / Phone Notifications* (grant notification & alarm permission).
- Tap **Test Notification & Sound Now** to confirm native Android alerts fire properly.
- Your repeating intervals, daily tasks (walk, eat greens), and tablet reminders will now notify you **even when the app is closed or your screen is locked**!
