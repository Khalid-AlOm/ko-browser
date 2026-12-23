# Publishing K.O Browser (macOS, Windows & Download Website)

Everything is pre-configured to build **native macOS (`.dmg` + `.zip`)** and **Windows (`.exe` Setup + Portable)** installers and host your public **Download Website** for free on **GitHub Pages + GitHub Releases**.

## 1. Local Development & Packaging

Install dependencies once:

```bash
npm install
```

Run K.O locally as a desktop app:

```bash
npm start
```

Preview the download website locally:

```bash
npm run website
# Opens at http://localhost:8080
```

Build installers locally:

```bash
# macOS (arm64 Apple Silicon + x64 Intel)
npm run dist:mac

# Windows (x64 + arm64 Setup .exe + Portable .exe)
npm run dist:win
```

Outputs are written to `dist/release/`.

> **Tip:** Building Windows installers from macOS can fail without Wine. Use the included **GitHub Actions** workflow below — it builds natively on real `macos-latest` and `windows-latest` runners for free!

---

## 2. Publish Public Installers & Website on GitHub

1. **Create a public GitHub repository** (for example: `YOUR_USERNAME/ko-browser`).
2. **Update one line** in `website/index.html`:
   ```js
   var GITHUB_REPO = 'YOUR_USERNAME/ko-browser';
   ```
3. **Push your code** to GitHub:
   ```bash
   git add .
   git commit -m "Release K.O Browser v2.0.0"
   git remote add origin https://github.com/YOUR_USERNAME/ko-browser.git
   git push -u origin master
   ```
4. **Enable GitHub Pages** in your repo:
   - Go to **Settings → Pages → Source** and choose **GitHub Actions**.
   - The `.github/workflows/pages.yml` workflow will automatically deploy your public download site (plus a live **Try in Browser** preview at `/app/`)!
5. **Create a Release tag** to trigger native macOS + Windows builds automatically:
   ```bash
   git tag v2.0.0
   git push origin v2.0.0
   ```
   - `.github/workflows/release.yml` builds:
     - `K.O-2.0.0-mac-arm64.dmg` & `.zip` (Apple Silicon M1–M4)
     - `K.O-2.0.0-mac-x64.dmg` & `.zip` (Intel Mac)
     - `K.O-2.0.0-win-x64-Setup.exe` & `Portable.exe`
     - `K.O-2.0.0-win-arm64-Setup.exe` & `Portable.exe`
   - All installers are automatically attached to the **GitHub Release**, and your website immediately starts linking everyone straight to the latest downloads!

## 3. Unsigned Builds Note
These configs set `CSC_IDENTITY_AUTO_DISCOVERY=false` so builds succeed without paid Apple Developer or Windows EV code-signing certificates. Users will see a one-time Gatekeeper/SmartScreen prompt (covered in the website's **Install Guide** tab).
