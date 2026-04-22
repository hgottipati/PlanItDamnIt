# iOS setup — from zero to running in Xcode

This is the one-time setup you do on your Mac to get PlanItDamnIt running as
a real iPhone app. After this, the day-to-day loop is just `npm run ios`.

## Prerequisites (one-time)

1. **Xcode** from the App Store. ~8 GB, takes a while.
2. **Apple ID** signed into Xcode. Xcode → Settings → Accounts → "+" → Apple ID.
   - Free Apple ID is enough to run on your own device (7-day provisioning profile).
   - Apple Developer account ($99/yr) is only needed for TestFlight + App Store.
3. **(Admin Macs only, optional)** Point the system-wide developer dir at Xcode:
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   sudo xcodebuild -runFirstLaunch
   ```
   If you're on a locked-down corporate Mac and don't have admin / sudo, skip
   this step — see "Non-admin Mac" below. Capacitor works fine without it.
4. That's it. Capacitor 8 uses Swift Package Manager, so no CocoaPods needed.

## Non-admin Mac (corporate / locked-down / no sudo)

The only command that requires sudo is `xcode-select -s`, and it's purely
about telling the command-line tools where Xcode lives. The app runs fine
without it — you just have two alternatives:

**Alternative A (recommended): use Xcode directly.** `npm run ios` opens
Xcode and from there ⌘R does everything. Xcode has its own internal
toolchain and does not depend on `xcode-select`. This is what most devs
actually do anyway. The only things you lose are `npm run ios:run` and
`npm run ios:livereload` from the command line.

**Alternative B: set DEVELOPER_DIR in your shell.** Same effect as
`xcode-select -s` but scoped to your user, no sudo needed:
```bash
echo 'export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer' >> ~/.zshrc
source ~/.zshrc
xcodebuild -version   # should now print a version number
```

**Alternative C: already done for you.** The `ios:run` and `ios:livereload`
scripts in `package.json` inject `DEVELOPER_DIR` inline, so they work
whether or not your shell has it set.

## Day-to-day workflow

```bash
# Write code as normal, then:
npm run ios          # builds web bundle, syncs to iOS, opens Xcode
```

In Xcode:
- First run only: click the project in the left sidebar → Signing & Capabilities → Team → pick your Apple ID. Xcode will auto-provision.
- Pick a target at the top (an iPhone simulator, or your plugged-in device).
- Press ⌘R to run.

After any web-code change:
```bash
npm run cap:sync     # rebuild dist/ + push into the iOS project
```
Then ⌘R in Xcode again.

## Running on a real iPhone

1. Plug the phone in with a cable, unlock it, tap **Trust** on the Mac prompt.
2. In Xcode, pick your device from the top target dropdown.
3. ⌘R. First time: your phone will refuse the app with "Untrusted Developer".
   On iPhone: Settings → General → VPN & Device Management → your Apple ID → Trust.
4. Now it runs. On a free Apple ID the provisioning profile expires every 7 days
   and you'll need to re-deploy from Xcode. With a paid developer account this
   becomes 1 year.

## Live reload (fastest inner loop)

```bash
npm run ios:livereload
```

This serves your Vite dev server on your LAN and points the iOS app at it,
so every code change hot-reloads on the phone. Phone and Mac must be on the
same Wi-Fi network. Exit with `q` in the terminal — then do a regular
`npm run ios` to go back to using the bundled `dist/`.

## TestFlight (beta distribution to other people)

Requires an Apple Developer account ($99/yr).

1. In Xcode: top-right device dropdown → "Any iOS Device (arm64)".
2. Product menu → **Archive**. This takes a few minutes.
3. When the Organizer window opens, click **Distribute App** → **App Store Connect** → **Upload**.
4. Sign in to [appstoreconnect.apple.com](https://appstoreconnect.apple.com) on the web.
5. Apps → (create a new app using the same bundle id as in `capacitor.config.ts`:
   `com.planitdamnit.app`).
6. TestFlight tab → Internal Testing → add testers by Apple-ID email.
7. Once Apple finishes its automated review (~10–60 min), testers get an email
   with a TestFlight link. They install the TestFlight app → install yours.

## Updating the app

After you ship new web code:
```bash
npm run cap:sync     # gets the updated web bundle into the iOS project
```
Then Archive + upload again in Xcode. The bundle id stays the same; you just
bump the build number in Xcode's General tab.

## What's wired up right now

- **Native haptics.** `src/lib/haptics.ts` uses `@capacitor/haptics` on native,
  falls back to `navigator.vibrate` on the web. Every swipe in the Discover
  deck now triggers a Taptic Engine event on the iPhone.
- **Status bar + splash screen.** Matches the app's warm-cream background so
  there's no flash of wrong color on launch.
- **Keyboard handling.** `@capacitor/keyboard` with `resize: 'native'` keeps
  form inputs above the keyboard without manual scroll math.
- **No double-caching.** The PWA service worker is auto-unregistered on
  launch when running natively, so the bundled `dist/` is always what renders.
- **Safe area padding** was already in place from the PWA work — reused here.

## Switching to "hosted mode" (advanced, not default)

Right now the iOS app bundles your `dist/` folder directly. Every web change
requires an App Store review (or TestFlight upload).

If/when you want web updates to ship instantly without Apple review, open
`capacitor.config.ts` and uncomment the `server.url` block, pointing it at
your deployed Cloudflare Pages URL. Then `npm run cap:sync` and re-Archive
once. After that, every `npm run deploy` auto-updates the installed app on
next launch.

Trade-off: hosted mode requires a network on first launch each session and
loses the warm-start speed of the bundled model. Launch with bundled;
revisit once the app has real users.

## Things to know that tripped up past-me

- The `ios/` folder is **committed to git** (source + config belongs in VC).
  Only Xcode's user-specific state and regenerated artifacts are gitignored.
- Every time you run `npm run cap:sync`, Capacitor regenerates
  `ios/App/App/public/` from `dist/`. Don't edit files in there by hand.
- Every time you add a new Capacitor plugin (`npm i @capacitor/something`),
  you must run `npm run cap:sync` before Xcode will see it.
- If you ever bump the major version of `@capacitor/ios`, re-sync and then
  in Xcode: File → Packages → Reset Package Caches.
- The bundle id (`com.planitdamnit.app`) is baked into the Xcode project.
  To change it you edit `capacitor.config.ts`, then manually update Xcode's
  General → Bundle Identifier, or nuke `ios/` and `npx cap add ios` fresh.
