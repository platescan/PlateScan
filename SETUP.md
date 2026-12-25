# PlateScan setup

Steps 1–3 are already done if your app and accounts work. For this update (v21: block and report, account deletion and data download, privacy notice and 13+ check, weekly recap 2.0, and a faster app), do **Upload the update** (including the new `sw.js`), then **step 4: publish the new database rules (required for blocking, reports and bans)**.

**New icon:** iPhone keeps the old Home Screen icon until you remove PlateScan from your Home Screen (press and hold → Remove App → Delete from Home Screen) and add it again from Safari. Your data is safe because it's in your account.

## Install PlateScan as an app on your phone
PlateScan is a web app, so you install it from the browser instead of the App Store. Once installed it opens full screen from its own icon, works offline, and can send reminders and nudges.

**iPhone or iPad**
1. Open your PlateScan address (for example `https://platescan.github.io/PlateScan/`) in **Safari**.
2. Tap the **Share** button (the square with an arrow pointing up) at the bottom of the screen. On iPad it's at the top right.
3. Scroll down and tap **Add to Home Screen**. If it isn't listed, tap **Edit Actions** at the bottom and add it.
4. Make sure **Open as Web App** is on (newer iOS versions show this switch), then tap **Add**.
5. Close Safari and open PlateScan from the new icon on your Home Screen. Sign in once. From now on, always open it from the icon.

**Android**
1. Open the PlateScan address in **Chrome**.
2. Tap **⋮** (top right) → **Add to Home screen** or **Install app** → **Install**.

**Windows or Mac computer**
1. Open the PlateScan address in **Chrome** or **Edge**.
2. Click the install icon at the right end of the address bar (a screen with a down arrow), or open the browser menu → **Install PlateScan** (Edge: **Apps → Install this site as an app**).

These same steps are in the app under your initial (top right) → **Account → Install PlateScan as an app**. Once it's installed, that card shows **Installed as an app**.

## Upload the update
1. Unzip PlateScan.zip. Inside are `index.html`, `sw.js`, `SETUP.md`, `manifest.json`, the icons, a `reminders` folder and a `.github` folder.
2. In your repository: **Add file → Upload files**. Drag in **everything** from the unzipped folder, including both folders. Files with the same name replace the old ones.
3. **Commit changes.**

`config.js` is not in the zip on purpose. Your copy on GitHub already has your Firebase settings, so leave it alone.

## 1. Put the app online (GitHub Pages), already done
Settings → Pages → Branch **main**, folder **/ (root)** → Save. Leave Custom domain empty.

## 2–3. Accounts (Firebase), already done
Email/Password sign-in turned on, your github.io address in Authorized domains, Firestore created, settings pasted into `config.js`.

## 4. Update the database rules (required for this update)
Firebase console → **Databases & Storage → Firestore → Rules**. Select everything in the box, delete it, paste this in, and click **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function me() { return request.auth.uid; }

    // Your own data: only you
    match /users/{uid}/{document=**} {
      allow read, write: if signedIn() && me() == uid;
    }

    // Widget summary, read by your widget script with a secret code
    match /widgets/{token} {
      allow get: if true;
      allow create: if signedIn() && request.resource.data.uid == me();
      allow update, delete: if signedIn() && resource.data.uid == me();
    }

    // Public game card (name, level, streak, weekly points). No food, calories or weight.
    match /profiles/{uid} {
      allow get: if signedIn();
      allow list: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
      allow write: if signedIn() && me() == uid;
      // Activity feed: friends can read and send high-fives
      match /events/{eid} {
        allow read: if signedIn();
        allow create, delete: if signedIn() && me() == uid;
        allow update: if signedIn() && (me() == uid
          || (request.resource.data.diff(resource.data).affectedKeys().hasOnly(['fives'])
              && request.resource.data.fives.toSet().difference(resource.data.fives.toSet()) == [me()].toSet()));
      }
    }

    // Friendships are made by opening a friend's invite link
    match /friendships/{fid} {
      allow get: if signedIn() && (resource == null || me() in resource.data.members);
      allow list: if signedIn() && me() in resource.data.members;
      allow create: if signedIn()
        && request.resource.data.members is list
        && request.resource.data.members.size() == 2
        && me() in request.resource.data.members
        && request.resource.data.by in request.resource.data.members
        && request.resource.data.by != me()
        && request.resource.data.members[0] < request.resource.data.members[1]
        && fid == request.resource.data.members[0] + '_' + request.resource.data.members[1]
        && get(/databases/$(database)/documents/profiles/$(request.resource.data.by)).data.invite == request.resource.data.code;
      allow delete: if signedIn() && me() in resource.data.members;
    }

    // Group chats (up to 25 people)
    match /groups/{gid} {
      allow get: if signedIn() && (resource == null || me() in resource.data.members);
      allow list: if signedIn() && me() in resource.data.members;
      allow create: if signedIn() && request.resource.data.owner == me()
        && request.resource.data.members == [me()]
        && request.resource.data.name is string && request.resource.data.name.size() <= 40;
      allow update: if signedIn() && (
        // members post the latest message preview or rename the group
        (me() in resource.data.members
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['last', 'name'])
          && request.resource.data.name.size() <= 40)
        // joining with the invite code
        || (!(me() in resource.data.members)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['members', 'joinCode'])
          && request.resource.data.joinCode == resource.data.code
          && request.resource.data.members.toSet() == resource.data.members.toSet().union([me()].toSet())
          && request.resource.data.members.size() <= 25)
        // leaving
        || (me() in resource.data.members
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['members'])
          && request.resource.data.members.toSet() == resource.data.members.toSet().difference([me()].toSet()))
      );
      allow delete: if signedIn() && resource.data.owner == me();

      // Squad goals: each member's weekly reps
      match /week/{wk} {
        allow read, write: if signedIn() && me() in get(/databases/$(database)/documents/groups/$(gid)).data.members;
      }
      // Team boss fights
      match /raids/{rid} {
        allow read, create, update: if signedIn() && me() in get(/databases/$(database)/documents/groups/$(gid)).data.members;
      }
      match /messages/{mid} {
        allow read: if signedIn() && me() in get(/databases/$(database)/documents/groups/$(gid)).data.members;
        allow create: if signedIn() && me() in get(/databases/$(database)/documents/groups/$(gid)).data.members
          && request.resource.data.uid == me()
          && request.resource.data.t is string && request.resource.data.t.size() <= 500
          && !exists(/databases/$(database)/documents/bans/$(me()));
      }
    }

    // Nudges: one per friend per hour
    match /nudges/{nid} {
      allow create: if signedIn()
        && request.resource.data.from == me()
        && request.resource.data.sent == false
        && request.resource.data.hr == math.floor(request.time.toMillis() / 3600000)
        && nid == me() + '_' + request.resource.data.to + '_' + string(request.resource.data.hr)
        && !exists(/databases/$(database)/documents/blocks/$(request.resource.data.to + '_' + me())) && !exists(/databases/$(database)/documents/bans/$(me()))
        && (exists(/databases/$(database)/documents/friendships/$(me() + '_' + request.resource.data.to))
            || exists(/databases/$(database)/documents/friendships/$(request.resource.data.to + '_' + me())));
      allow get: if signedIn() && (resource == null || resource.data.from == me() || resource.data.to == me());
      allow list: if signedIn() && resource.data.to == me();
    }

    // Suggestion box: anyone signed in can send; only you (the admin) can read them all
    // Game settings that admins tune for everyone (boss health)
    // v23: automatic bug reports. Players can only write their own; only admins can read or clear them.
    match /errors/{eid} {
      allow create, update: if signedIn() && request.resource.data.uid == me()
        && eid.matches('^' + me() + '_[a-z0-9]{1,16}$')
        && request.resource.data.msg is string && request.resource.data.msg.size() <= 300
        && request.resource.data.stack is string && request.resource.data.stack.size() <= 1200;
      allow read, delete: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
    }
    // v23: monthly boss race. The first 3 players (or parties) to beat this month's boss claim a podium spot.
    function wonThisMonth(m) {
      let u = get(/databases/$(database)/documents/users/$(me())).data;
      return ('mb' in u) && u.mb.key == m && u.mb.won == true && (u.mb.get('replay', 0) == 0 || u.mb.get('replay', 0) == null);
    }
    match /firsts/{fid} {
      allow read: if true;
      allow create: if signedIn() && request.resource.data.uid == me()
        && fid.matches('^[0-9]{4}-[0-9]{2}_[1-3]$')
        && request.resource.data.m == fid.split('_')[0]
        && request.resource.data.place == int(fid.split('_')[1])
        && request.resource.data.name is string && request.resource.data.name.size() <= 30
        && wonThisMonth(request.resource.data.m)
        && (request.resource.data.place == 1 || exists(/databases/$(database)/documents/firsts/$(request.resource.data.m + '_' + string(request.resource.data.place - 1))));
    }
    match /config/{id} {
      allow read: if true;
      allow write: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
    }

    match /admins/{uid} {
      allow get: if signedIn() && me() == uid;
    }
    match /suggestions/{sid} {
      allow create: if signedIn() && request.resource.data.uid == me()
        && request.resource.data.text is string && request.resource.data.text.size() > 0 && request.resource.data.text.size() <= 1000
        && request.resource.data.status == 'new';
      allow read: if signedIn() && (resource.data.uid == me() || exists(/databases/$(database)/documents/admins/$(me())));
      allow update, delete: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
    }

    // Referrals: a new account records who invited it (once); the inviter marks it claimed
    match /referrals/{rid} {
      allow create: if signedIn() && rid == me()
        && request.resource.data.by != me()
        && request.resource.data.claimed == false
        && get(/databases/$(database)/documents/profiles/$(request.resource.data.by)).data.invite == request.resource.data.code;
      allow get: if signedIn() && (resource == null || rid == me() || resource.data.by == me());
      allow list: if signedIn() && resource.data.by == me();
      allow update: if signedIn() && resource.data.by == me()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['claimed'])
        && request.resource.data.claimed == true;
    }

    // Duels: 60-second rep battles between friends for gold
    match /duels/{did} {
      allow create: if signedIn() && request.resource.data.a == me()
        && request.resource.data.status == 'open'
        && request.resource.data.stake is int && request.resource.data.stake >= 10 && request.resource.data.stake <= 500
        && !exists(/databases/$(database)/documents/blocks/$(request.resource.data.b + '_' + me()))
        && (exists(/databases/$(database)/documents/friendships/$(me() + '_' + request.resource.data.b))
            || exists(/databases/$(database)/documents/friendships/$(request.resource.data.b + '_' + me())));
      allow read: if signedIn() && (resource.data.a == me() || resource.data.b == me());
      allow update: if signedIn() && (resource.data.a == me() || resource.data.b == me())
        && request.resource.data.a == resource.data.a && request.resource.data.b == resource.data.b
        && request.resource.data.stake == resource.data.stake;
    }

    // Friend requests (from "People you may know")
    match /friendReqs/{rid} {
      allow create: if signedIn() && request.resource.data.from == me()
        && rid == me() + '_' + request.resource.data.to && request.resource.data.to != me()
        && !exists(/databases/$(database)/documents/blocks/$(request.resource.data.to + '_' + me())) && !exists(/databases/$(database)/documents/bans/$(me()));
      allow read: if signedIn() && (resource == null || resource.data.to == me() || resource.data.from == me());
      allow delete: if signedIn() && (resource.data.to == me() || resource.data.from == me());
    }

    // Friend codes
    match /tags/{tag} {
      allow get: if signedIn();
      allow create: if signedIn() && request.resource.data.uid == me();
      allow delete: if signedIn() && resource.data.uid == me();
    }

    // Monthly boss parties
    match /mparty/{pid} {
      // v25.5: friends you invited can look at the party before joining
      allow read: if signedIn() && (resource == null || me() in resource.data.members
        || exists(/databases/$(database)/documents/mpInv/$(pid + '_' + me())));
      allow create: if signedIn() && request.resource.data.owner == me() && request.resource.data.members == [me()];
      allow update: if signedIn() && (
        // v25.13: the party leader can do anything, including removing people
        resource.data.owner == me()
        // other members can fight, invite and leave, but can't remove anyone else, change the leader or un-remove people
        || (me() in resource.data.members
            && request.resource.data.owner == resource.data.owner
            && (request.resource.data.members.toSet() == resource.data.members.toSet()
                || request.resource.data.members.toSet() == resource.data.members.toSet().difference([me()].toSet()))
            && request.resource.data.get('kicked', []).toSet() == resource.data.get('kicked', []).toSet())
        // joining from an invite (someone the leader removed can only come back with the leader's invite)
        || (exists(/databases/$(database)/documents/mpInv/$(pid + '_' + me()))
            && (!(me() in resource.data.get('kicked', []))
                || get(/databases/$(database)/documents/mpInv/$(pid + '_' + me())).data.from == resource.data.owner)
            && resource.data.won != true && resource.data.hp > 0
            && request.resource.data.members.toSet() == resource.data.members.toSet().union([me()].toSet())
            && request.resource.data.members.size() <= 10)
        // v25.4: joining with the party's invite link (any time this month, up to 10 people, not if the leader removed you)
        || (resource.data.code is string && request.resource.data.joinCode == resource.data.code
            && !(me() in resource.data.get('kicked', []))
            && resource.data.won != true && resource.data.hp > 0
            && request.resource.data.members.toSet() == resource.data.members.toSet().union([me()].toSet())
            && request.resource.data.members.size() <= 10));
    }
    match /mpInv/{iid} {
      allow create: if signedIn() && request.resource.data.from == me()
        && iid == request.resource.data.pid + '_' + request.resource.data.to
        && !exists(/databases/$(database)/documents/blocks/$(request.resource.data.to + '_' + me()))
        && me() in get(/databases/$(database)/documents/mparty/$(request.resource.data.pid)).data.members
        && get(/databases/$(database)/documents/mparty/$(request.resource.data.pid)).data.won != true;
      allow read: if signedIn() && (resource == null || resource.data.to == me() || resource.data.from == me());
      allow update: if signedIn() && resource.data.from == me() && request.resource.data.from == me()
        && request.resource.data.to == resource.data.to && request.resource.data.pid == resource.data.pid;
      allow delete: if signedIn() && (resource.data.to == me() || resource.data.from == me());
    }
      // v20: live workouts (avatar motion only, never video)
    // Gym likes: one per friend per gym
    match /gymLikes/{lid} {
      allow read: if signedIn();
      allow create: if signedIn() && request.resource.data.by == me() && request.resource.data.owner != me()
        && lid == request.resource.data.owner + '_' + me()
        && request.resource.data.keys().hasOnly(['owner','by','name','ts'])
        && !exists(/databases/$(database)/documents/blocks/$(request.resource.data.owner + '_' + me())) && !exists(/databases/$(database)/documents/bans/$(me()));
      allow delete: if signedIn() && (resource.data.by == me() || resource.data.owner == me());
    }

    match /lives/{uid} {
      allow read: if signedIn() && !exists(/databases/$(database)/documents/blocks/$(uid + '_' + me()));
      allow write: if signedIn() && me() == uid && !exists(/databases/$(database)/documents/bans/$(me()));
      match /cheers/{cid} {
        allow read: if signedIn();
        allow create: if signedIn() && request.resource.data.from == me()
          && request.resource.data.e is string && request.resource.data.e.size() <= 8
          && !exists(/databases/$(database)/documents/blocks/$(uid + '_' + me())) && !exists(/databases/$(database)/documents/bans/$(me()));
        allow delete: if signedIn() && me() == uid;
      }
      match /viewers/{vid} {
        allow read: if signedIn();
        allow write: if signedIn() && me() == vid;
        allow delete: if signedIn() && (me() == vid || me() == uid);
      }
    }
    match /livePings/{pid} {
      allow create: if signedIn() && request.resource.data.from == me() && pid.matches(me() + '_.*');
    }
    // v20: special badges given by admins
    match /grants/{gid} {
      allow read: if signedIn() && (resource.data.uid == me() || exists(/databases/$(database)/documents/admins/$(me())));
      allow create, delete: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
    }
      // v21: blocking, reports and bans
    match /blocks/{bid} {
      allow create: if signedIn() && request.resource.data.by == me() && bid == me() + '_' + request.resource.data.uid;
      allow read, delete: if signedIn() && resource.data.by == me();
    }
    match /reports/{rid} {
      allow create: if signedIn() && request.resource.data.by == me() && request.resource.data.status == 'new'
        && request.resource.data.reason is string && request.resource.data.reason.size() <= 20
        && request.resource.data.details is string && request.resource.data.details.size() <= 500
        && request.resource.data.ctx is string && request.resource.data.ctx.size() <= 300;
      allow read, update, delete: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
    }
    match /bans/{uid} {
      allow get: if signedIn() && (me() == uid || exists(/databases/$(database)/documents/admins/$(me())));
      allow write: if signedIn() && exists(/databases/$(database)/documents/admins/$(me()));
    }
  }
}
```

What these rules allow:
- Your meals, weight and settings stay private to you.
- Friends can see only your game card: name, hero, level, rank, streak, weekly challenge points and boss stage. Never your food, calories or weight.
- A friendship is created only when someone opens **your** invite link. Group chats can be read only by their members, and people join only with the group's invite link.
- Each person can nudge each friend once per hour.
- Anyone signed in can send a suggestion. Only accounts listed under `admins` (you, after step 7) can read all of them.
- A referral reward is recorded once per new account, and only with a real invite link.
- Team boss fights can only be seen and joined by members of that group.
- Activity posts (badges, boss wins, streaks) are visible to signed-in friends, who can only add their own high-five.
- Only you (the admin) can load the owner dashboard's player counts.

If friends or groups show an error after the update, the rules probably weren't published. Check that the box shows the new rules and click **Publish** again.

## 5. Turn on streak reminders (free, about 10 minutes)
Reminders, friend nudges and duel alerts are sent by a free job that runs on GitHub every 5 minutes (GitHub sometimes runs it a few minutes late).

**a. Get a Firebase key for the job**
1. Firebase console → gear icon → **Project settings → Service accounts** tab.
2. Click **Generate new private key → Generate key**. A `.json` file downloads.
3. Open that file in Notepad and copy everything in it.

**b. Add three secrets on GitHub**
In your repository: **Settings → Secrets and variables → Actions → New repository secret**. Add each of these:

| Name | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | everything from the `.json` file |
| `VAPID_PUBLIC_KEY` | from `reminder-keys.txt` |
| `VAPID_PRIVATE_KEY` | from `reminder-keys.txt` |

Keep the `.json` file and `reminder-keys.txt` private. Never upload them to the repository.

**c. Check that the job runs**
1. Open the **Actions** tab. If GitHub asks, click to enable workflows.
2. Click **Streak reminders and nudges → Run workflow**. A green check means it worked. After that it runs by itself every 5 minutes.

**d. Turn it on in the app**
1. Open the menu (☰) → **Reminders** (or tap your initial → **Alerts**).
2. Turn on **Streak reminder**, choose a time, and tap **Allow**. Then tap **Send a test notification** to check.

Where notifications work:
- **Computer (Chrome, Edge, Firefox, Safari on Mac) and Android:** right from the website. No install needed.
- **iPhone/iPad:** Apple only allows notifications from the Home Screen app, not a Safari tab. On the website, use **Calendar reminders** instead (below).
- Each device you turn it on for gets its own notifications (for example your phone app *and* your work computer).

**Calendar reminders (any device, no app or setup needed):** in **Reminders**, tick meals, workout, water and/or weekly weigh-in, pick times, then tap **Add to Apple / Outlook calendar** (on iPhone tap the file, then **Add All**) or the **Google Calendar** links. They repeat daily with an alert. These don't need the GitHub job at all.

If you haven't logged a meal by your chosen time, you'll get a lock screen notification. When a friend nudges you, you get a notification within about 15 minutes (GitHub can run it a little late). Friends who haven't turned on reminders see the nudge the next time they open PlateScan. GitHub also pauses scheduled jobs if a repository has no changes for 60 days. If reminders stop, open **Actions** and turn the workflow back on.

## 6. Home & Lock Screen widget
1. Install **Scriptable** (free) from the App Store.
2. In PlateScan: your initial → **Alerts** → **Copy widget script**.
3. Open Scriptable → **+** → paste → name the script `PlateScan`.
4. **Home Screen:** press and hold an empty spot → Edit → **Add Widget** → Scriptable → pick a size → Add. Tap the widget and set Script to **PlateScan**.
5. **Lock Screen:** press and hold the Lock Screen → **Customize → Lock Screen** → tap the widget area → Scriptable. Tap the new widget and set Script to **PlateScan**.

The widget refreshes on its own every so often. iOS decides exactly when, usually every 15–30 minutes.

## 7. See suggestions from your users (suggestion box)
People can send ideas, problems and missing foods from **Settings → Help → Suggestion box**. To make yourself the only person who can read them:
1. In PlateScan, sign in, then tap your initial → **Help**. At the bottom it says **Your user ID**. Tap **Copy**.
2. Firebase console → **Firestore → Data** → **+ Start collection**.
3. Collection ID: `admins` → **Next**.
4. Document ID: paste your user ID. Add a field: name `role`, type string, value `owner`. Click **Save**.
5. Reopen PlateScan. **Help** now shows a **Suggestions inbox** with everything people send. A red dot on your initial means there's something new. Mark each one **Planned** or **Done** (the sender sees that status) or delete it.

## Your gym (new in v22)
Menu → **Gym**. A 3D gym that's yours to build:
- **Edit**: tap a glowing spot on the floor (6 spots) or wall (2 spots) to buy and place something. Tap a placed item's spot again to swap it or leave it empty.
- **Style**: floors, wall styles and lighting. **Shop**: everything in one place. Tap ✏️ to name your gym.
- **How you get items**: gold for most; the Smoothie bar and Quest Master plaque from daily quests (30 and 100), the Cable machine at level 12, the Trophy case after 10 bosses, the Golden champion statue after 20 bosses plus gold, and one holiday decoration from each month's boss (only that month).
- **Stars**: 1 to 5, based on how much is in your gym.
- **Friends**: visit from **Friends' gyms** on the Gym tab or the **Visit gym** button on a friend's profile, and tap **Like**. You get a pop-up when someone likes yours. Likes need the v22 database rules (step 4).

## Avatars everywhere (v22)
Your custom avatar (Locker → Avatar) replaces the old preset heroes everywhere: leaderboards, friend requests, duels, the activity feed, the top bar and Settings → Account. Tapping your avatar on Friends opens the Locker.

## Forgot password or email (v22)
On **Sign in**: **Forgot password?** sends a reset email (tell users to check spam). **Forgot email?** shows the email last used on that phone (partly hidden) with a **Use this email** button, plus tips for finding it.

## Camera zoom, plank and sounds (v22)
- **.5× zoom**: during a workout with the **back camera**, a **.5×** button appears at the top if the phone has an ultra-wide lens (most iPhones since the 11, many Androids). The front camera can't zoom out. The choice is remembered.
- **Pull-ups** count facing the camera or with your back to it (v22.3). The counter measures how much the gap between your shoulders and your hands on the bar closes: a rep counts when you pull most of the way up (chin over the bar) and then return to a straight-arm hang. Start each set hanging with straight arms so it can measure your hang.
- **Pull-up anti-cheat** (v22.4): a rep doesn't count if the hands move down instead of the body moving up, if the shoulders rise while the feet stay on the floor (checked when the feet are in view), or if the body shoots up faster than a real pull with straight arms (jumping). The app plays the miss sound and says why. Keep your feet in the frame for the strictest checking.
- **Planks** only count on elbows or hands with hips off the floor; lying flat says "Prop up on your elbows or hands".
- **Hit sounds**: normal hits play a bright two-note chime; critical hits keep the big sound.
- **Screen recordings**: Settings → Alerts → **Sound in screen recordings** (on by default) plays game sounds and voice counting even with the silent switch on, so iPhone screen recordings capture them. It can pause music from other apps; turn it off to keep music playing.

## Live workouts: smoother playback (v22)
Live workouts now send 15 frames a second with finer positions and the real camera shape, and viewers' phones buffer about a second and smooth between frames, so movement looks fluid instead of jumpy. Uses about the same database writes as before.

## LIVE tags, badges, difficulty and health grades (v23)
- **Brand foods and barcodes**: about 800 foods are built in (works offline), including ~140 new brand-name items. When fewer than 4 built-in foods match what you type, the app automatically searches Open Food Facts (free, millions of products, popular US items first) and you can add a result with one tap; it's saved to My foods. For packaged food, the barcode button on the Scan screen reads the code with the camera and fills in the label's calories, protein, carbs and fat. Built-in numbers are typical values; barcode and online results use the product's label.
- **Live sharing on/off**: Settings → Account → **Live workouts**, or the switch on the fight setup screen. Both change the same setting (`liveOn`), which syncs to the player's account; turning it off ends a live session right away.
- **Camera interruptions**: a watchdog checks the camera every 0.7 s during fights. If the picture stops or the camera is taken (calls, FaceTime, Siri), the fight pauses, the camera reconnects automatically, and attacks wait 5 s after it's back.
- **Tracking**: uses MediaPipe's `pose_landmarker_full` model, with joint smoothing (`lmSmooth`). If a phone averages over 55 ms per frame, it switches to the `lite` model from the next fight (`platescan.poseLite`).
- **Glute bridges**: the bottom angle is learned from the player's own starting position; a rep needs the hips to rise at least 16° above it (and to at least 150°), then lower again.
- **Leveling**: XP per level is `120 + 80×(L−1) + 4×(L−1)²` (was 150 + 100×(L−1) + 5×(L−1)²), about 20% less. Edit `need` in index.html.
- **Pop-ups**: at most one install or notification pop-up per app open, never in the first 25 seconds. "Later" snoozes it 3, then 7, then 14 days. Settings → Get the app shows both steps anytime.
- **Tabs**: Quest opens on **Quests** and Friends opens on **Friends** each time the app opens; your last slide is kept while the app stays open.
- **All levels and ranks**: Quest tab, under the level card. 19 ranks up to level 100 (new tiers Ruby at 50, Obsidian at 70, Celestial at 90). Edit `RANKS` in index.html.
- **Bosses**: 16 bosses per round (6 new), then Ascended, Mythic, Eternal, Cosmic and Godlike versions. Add more by pushing to `BOSSES`.
- **Customization**: more frames, app themes, banners, hair and outfit colors, avatar backgrounds and pet habitats. They're plain lists (`FRAMES`, `SKINS`, `BANNERS`, `HAIRC`, `OCOLS`, `BGS`, `PHAB`), so prices are easy to change.
- **Boss fight invite links (v24.1, per person since v24.3)**: the lobby's Invite anyone with a link button. Each person's link works until the fight ends or that person sends a newer one. People who join from a link become members of that fight's squad group. No rules change.
- **Update pop-up (v24.5)**: the "What's new" pop-up shows only for versions listed in `NEWS_POP` (currently 24.5). Every other update just shows the Refresh bar.
- **Speed (v24.3)**: animations you can't see pause, fights skip unneeded redraws, and slow phones use the fast body tracker from their next fight (saved as `platescan.poseLite` on the phone), and tracking rebuilds itself if it breaks mid-fight. Phones set to Reduce Motion, or with Effects off, stop looping animations.
- **Built-in smart answers (v24)**: see the section below. Your Gemini key stays on a free Cloudflare Worker (`ai-proxy/worker.js`), never in the app.
- **Coach Sarge (v23.7)**: Savage style roasts effort and stats, with light swearing (no f-words) and "lazy" roasts. Never body, weight, food amounts or identity. Sad or stress words switch it off for that reply, and the safety check still runs first. “Roast me” always uses the built-in roast so the share card works.
- **Online food search (v23.6)**: tries Open Food Facts' new search, then its old search (max 8 a minute per phone), then USDA FoodData Central with the public `DEMO_KEY` (about 30 searches an hour per phone). For more, get a free key at api.data.gov/signup and put it in `USDA_KEY` in index.html. It's a public lookup key, so it's fine in the code.
- **Built-in foods (v23.6)**: 1,105 foods. Because the list grew, the food recognizer rebuilds its food list once: scan one photo as admin to republish `config/femb` so everyone else skips that step.
- **Voice coach**: removed in v24.6 because speaking froze fights on iPhone. Tips show on screen and reps play a sound.
- **High knees (v23.9)**: knees must alternate quickly (each lift ≤0.5 s, other knee up within 0.3 s); the first lift after a pause starts the chain.
- **Boss reward cap reset**: the 1-hour window starts at your first rewarded replay of a boss (a timer shows from the second replay). After 5 rewarded replays it pays nothing until the hour ends, then the count resets (`RC_RESET` in index.html). The app shows a pop-up when it resets. If the app is closed, `reminders/send.mjs` sends a push ("Boss rewards are back") on its next run, for players with reminders on, skipping 10 pm–7 am. Upload the new `reminders/send.mjs`, and set the schedule in `.github/workflows/reminders.yml` to `'*/5 * * * *'` so the push arrives within about 5 minutes (the repo's copy still runs hourly).
- **Cap timer**: capped bosses show a countdown on the map and in the Rewards box. Existing caps are reset once per player (`boss.rcV`).
- **Friend streak rewards** are saved in the player's account (`fsm`), so they can't pay twice.
- **Food recognizer loading**: it now starts loading only when you tap the camera (take or pick a photo), never just from opening Scan.
- **Boss gold**: 40 + 25 per stage, times the difficulty bonus (Easy ×1, Normal ×1.4, Hard ×1.9, Legend ×2.5). Rewarded replays pay 50% gold each (`REPLAY_G`) and XP 40/30/25/20/15%, then nothing for an hour after 5.
- **Test account (admin)**: Settings → Developer tools → **Make a test account**. On iPhone the home-screen app and Safari keep separate logins, so you can be signed in as both at once. Use a `+test` email alias, open your invite link in Safari first so the accounts become friends, then tap "Show everything now" on the test account.
- **Push-up anti-cheat**: besides the elbow angle and the flat-body check, a rep needs the wrists below the shoulders at the top (at least 40% of arm length), the wrists to stay planted (move less than 35% of arm length), and the shoulders to drop at least 15% of arm length.
- **First week unlocks** (`FL` in index.html): new accounts start with Today, Progress, Quests, Bosses and Friends. The rest unlocks by day or level: Shop/Locker and Badges (day 1 or Lv 3), Pets (day 2 or Lv 4), Duels (day 3 or Lv 5), Gym (day 4 or Lv 6), Groups and the monthly boss (day 5 or Lv 7). Accounts from before this update get `fl: {all: 1}` and see everything. Players can tap "Show everything now".
- **Share cards**: generated on the phone as 1080×1350 images (`makeShareCard`) and shared through the phone's share sheet, with the invite link in the message text. The friend code is printed on every card.
- **Invite rewards ladder**: exclusive items need `['ref', n]` (friends who joined with your link or code): Recruiter banner (1), VIP lounge background (3), Party time habitat (5), Legendary Ambassador banner + Golden Egg (10). Referral bonus: 250 gold + 300 XP for both (`REF_GOLD`, `REF_XP`). Friend codes entered in a player's first 3 days also count as referrals.
- **Changing monthly difficulty**: allowed until the player's first rep on it, while no friend has joined (`mbCanChange`).
- **Party invites**: stored in `mpInv`. The friend sees a pop-up and a bell badge. Players who already won this month can join as a replay. Phone notifications for invites, duels, nudges and pet alerts all come from the reminder job, so the friend needs notifications on, and they arrive on the job's next run. Upload `.github/workflows/reminders.yml` from this update to make that every 5 minutes; the repo's copy still runs once an hour.
- **Food details**: ⓘ opens a Nutrition Facts label. Packaged foods (barcode or online search) also store fiber, sugars, saturated fat, sodium, ingredients and allergens from Open Food Facts; a saved item with a barcode fetches them on demand.
- **Account save format**: lists inside lists (like saved foods) are wrapped as `{_a: [...]}` when saving (`nenc`) and unwrapped on load (`ndec`), because Firestore rejects nested lists.
- **High knees** also need alternating legs.
- **Version numbers**: bump `APP_VERSION`, the `ps-version` meta tag at the top of index.html, and `V` in sw.js on every upload (23.1, 23.2, …). There's no automatic "What's new" pop-up; patch notes are in Settings → Help → Patch notes. Phones compare the number to show the **Refresh** bar; if it stays the same, installed apps can keep running an older copy.
- **High knees**: a rep needs the knee at 70%+ of thigh length toward hip height and a lift under 0.8 s; 92%+ is a perfect (crit) rep. Damage multiplier 0.3 (mountain climbers 0.35) because these reps are fast.
- **Boss attack speed-up**: the time allowed between hits shrinks 8% per minute of fighting, to a minimum of 55% (`atkWin`).
- **Monthly boss race**: the first 3 to beat each month's boss claim `firsts/{YYYY-MM}_{1-3}`. The database rules check that the player really beat this month's boss (not a replay), and that spots fill in order. Prizes are in `RACE` in index.html. Party members share their party's spot. **Publish the updated rules**, or nobody can claim a spot.
- **Getting started checklist** (`FD` in index.html): new players only (same ones who get the simpler first week). Steps pay 50, 75, 50 and 50 gold, plus 100 gold and a Basic Egg for finishing all four. Players can hide it.
- **Bug reports**: uncaught errors from signed-in players are saved to `errors/{uid}_{hash}` (at most 6 per app open, duplicates are counted instead of repeated). Admins see them in Developer tools → Bug reports and tap "Mark fixed" to clear one. **Publish the updated rules** (the `errors` section) or reports can't be saved.
- **Recognizer worker**: the AI model runs in a Web Worker (`CLIPW_SRC`), so the page never freezes. If a phone can't start the worker, the app falls back to the main thread (`platescan.noWorker`).
- **Food recognizer**: phones download only the vision model up front (`loadClip`). The food list embeddings are shared in Firestore at `config/femb` (about 550 KB). An admin's phone uploads them automatically after it has them (scan one photo as admin after each update that changes the food list). Other phones download that instead of the text model, which skips the slow "Learning the food list" step. If `config/femb` is missing or out of date, phones fall back to learning it themselves.
- **Pop-ups on reopen**: reward and pop-up checks wait until the account data has loaded. "Already shown" markers are saved in the account (`seenK`) as well as on the phone.
- **Duel alerts**: sent by the reminder job, so they arrive on its next run (about every 5 minutes). The friend you challenge must have notifications on (Settings → Reminders). Upload `.github/workflows/reminders.yml` from this update, because the repo's copy only runs once an hour.
- **Happy pet bonus**: pet mood 60+ gives +5% gold and XP from boss fights, the monthly boss and training (80+: +10%, 90+: +15%), plus rarity extra (Rare +2%, Epic +4%, Legendary +6%, Mythic +10%). Pet gift: once an hour (`PET_GIFT_MS`), 10/15/20/30/50 gold by rarity (+10 when thrilled), 10% chance of a Minor XP potion at 90+ mood. See `petBoost` and `claimPetGift`.
- **Training dummy gold**: 1 per 2 good reps, up to 100 a day (`DUMMY_CAP`). Monthly boss: 450/700/1,000/1,400 gold and 1,500/2,300/3,200/4,200 XP; replays pay 50% the first time, then 30% (`mbRepPct`). Event boss: 300 × difficulty bonus. Change these in `rewardFor`, `REPLAY_G` and `MB_REW` in index.html.
- **Boss health (admins)**: Settings → Help → Developer tools → **Boss health**. Sliders from 20% to 300%: all bosses, each difficulty, and new monthly bosses. Each slider shows the real HP and reps for the first and last boss on that difficulty, and the monthly boss HP. **Save for everyone** writes `config/game` in Firestore; every signed-in player picks it up within seconds for their next fight. Requires the v23 rules (the `config` block).
- **Rewards (admins, v23.4)**: right below Boss health. Sliders from 0% to 300% for boss XP, boss gold, monthly boss XP and gold, event bosses, training dummy gold (rate and daily cap), daily login gold, the daily chest, pet gifts, monthly race prizes and referral rewards. Each shows the real amounts. **Save for everyone** merges into `config/game`, so boss health and rewards don't overwrite each other. No new rules needed.
- **LIVE tag**: while a friend works out live, a red LIVE tag shows next to their name on the Friends list and leaderboard; tap it to watch. The live workout sends a small heartbeat once a minute, so the tag disappears within ~3 minutes after a workout ends or the app is closed.
- **Badge equipping**: Locker → **Badges** tab (Quest → Badges has a shortcut button). Three Equipped slots at the top; tap **Equip** on any earned badge (exercise or event badges). Tap a slot's × to remove. With nothing equipped, your best 3 show automatically. Equipped badges appear next to your name for friends.
- **Difficulty**: reps to beat a stage-1 boss are Easy 10, Normal 14, Hard 20, Legend 26 (bosses get tougher each stage). Reward multipliers are Easy ×1, Normal ×1.4, Hard ×1.9, Legend ×2.5. Monthly boss daily targets: 10 / 14 / 18 / 24 reps. Monthly bosses already in progress keep their current health.
- **Health grade** (A–F, on the scan result): starts at a neutral score, then whole foods add points by calories *and* by variety (so veggies count), protein adds up to +14 but isn't required, processed or sugary items subtract, a high-fat meal only loses points when the fat isn't from whole foods, and meal size is compared to your own daily calories (more room for muscle-gain goals). A plate that's mostly whole food with nothing processed is always an A; a meal that's mostly junk can't score above a D.


## Sizes that fit the food (v25.23)
- Just upload the files. No database rule or Worker changes. Foods you already logged keep their calories.

## Food & health (v25.22)
- Just upload the files. No database rule, Worker or key changes. Everything works without AI; only the extra "More ideas with AI" button needs a Gemini key.

## Cleaner food names (v25.21)
- Just upload the files. No database rule or Worker changes.

## Bug fixes (v25.20)
- No database rule changes. If you use the Cloudflare AI proxy, paste in the new `ai-proxy/worker.js` so long restaurant menus don't get cut off. The app works without that step.

## AI key saved to your account (v25.19)
- No database rule changes. Sign in, open coach settings (⚙), and paste your key, or tap **Save to my account** if it's already on that device.
- The daily limits from v25.18 are gone. If you deployed that Worker, paste the `ai-proxy/worker.js` from this zip and Deploy, then delete the `LIMITS` binding and the `platescan-limits` KV namespace. If you never did, there's nothing to undo.
- **No charges:** keep billing off on your Google project (AI Studio shows **Set up billing** when it's off) and stay on Cloudflare's Free plan.

## 20-mile restaurant search (v25.17)
- Restaurant name search only shows places within 20 miles. Menu lookups show Google's Search Suggestions and aren't shared between users anymore (Google's rules). If you added the `menus` rule from v25.16, it's unused now, so you can delete it. No other changes.

## Restaurant menus with macros (v25.16)
- **Redeploy the AI proxy:** paste the new `ai-proxy/worker.js` into your Cloudflare Worker and Deploy. It adds web search for menu lookups. Without it, menus still load but come from the AI's general knowledge (marked Estimate).
- **No database rule change is needed.** As of v25.17, looked-up menus are kept only on each person's phone; Google's rules don't allow sharing web-search results.
- **Web search and your Gemini key:** Google may not allow web search on a free key with no billing. Then PlateScan answers without search and labels everything Estimate. Keep the worker's key in a project **without billing** so it can never cost money. If someone puts their own key in the app and that project has billing on, web searches beyond Google's free allowance are charged to them.

## Find any restaurant (v25.15)
- Nearby lists up to 120 places (several free Photon/OpenStreetMap lookups), and typing a restaurant name searches the map. No rules changes and no keys. After uploading, the bottom of Eating out should say v25.15. If it doesn't, close and reopen the app or tap Refresh on the update bar.

## Faster search, nearby fixed (v25.14)
- Nearby restaurants ask three free map services at once and use the first answer. Online food search checks both food databases at the same time. No rules changes and no keys.

## Notification choices + party leader (v25.13)
- **Republish the database rules (step 4).** The `mparty` update rule changed so only the party leader can remove people. Without the new rules, removing still works but any member could remove others. Copy the whole rules block from step 4 into Firebase → Firestore → Rules and tap Publish.
- **Upload `reminders/send.mjs` too.** It's what skips the notification types people turn off. Until it's updated, everyone still gets every type.

## Eating out (v25.12)
- New meal → 🍽️ Eating out: nearby restaurants (location + OpenStreetMap, free, no key), 15 chain menus with macros, plus online search, AI estimate or manual entry for any restaurant. Online search names are simpler. No rules changes and no new keys. The site must be on HTTPS (GitHub Pages is) for location to work.

## Body scan fix (v25.11)
- The body fat % you enter on a scan is kept exactly as typed; lean mass only fills it in when body fat is blank. No rules changes.

## No knee-lift crits + steady pace (v25.10)
- Lifting a knee no longer counts as a squat, lunge or wall sit. The monthly boss pace now moves by exactly 1 per rep. No rules changes.

## Fast push-ups + smoother tracking (v25.9)
- Fast push-ups count now, and the camera no longer freezes after each rep. No rules changes.

## Fairer reps (v25.8)
- Burpees and mountain climbers are removed. Every exercise's rep counting was re-checked against real reps, half reps and common cheats, and damage per exercise was evened out. No rules changes.

## Boss XP counts (v25.7)
- XP from beating a boss now counts toward the level-up that unlocks the next boss. No rules changes.

## One boss per level (v25.6)
- After someone beats a new boss, the next one unlocks at their next level-up (boss XP doesn't count). This stops people from clearing many bosses in one day. No database or rules changes are needed.

## Party invites fixed (v25.5)
- **Republish the database rules (step 4).** The `mparty` read rule now lets invited friends see the party they were invited to. Copy the whole rules block from step 4 into Firebase → Firestore → Rules and tap Publish.
- Friends can join from an inbox invite or a party link any time until the boss is beaten (up to 10 people).

## Challenge rewards, party links and monthly boss rewards (v25.4)
- **Update the database rules (step 4).** Party invite links need the new `mparty` rule. Without it, opening a link says the party couldn't be joined. Everything else works without it.
- **Monthly boss rewards:** Settings → Developer tools → Monthly boss rewards. Enter the gold and XP for each difficulty and tap Save. Players get it within seconds, even mid-month and mid-fight. "Back to default" goes back to the built-in amounts (450/700/1,000/1,400 gold), which the Monthly boss sliders still scale.
- **Party links:** on the monthly boss card, tap + Invite friends → Share a party invite link.
- **Challenge rewards:** Friends → Challenge.

## Save safety and daily backups (v25.2)
- No setup needed. Backups are stored under your own user data, which the existing rules already cover.
- If someone says they lost progress, have them open PlateScan **on the phone they played on**. If that phone still has the newer copy, they'll be asked to restore it.
- Otherwise, go to **Settings → Account → Backup → Restore progress from a daily backup** and pick a day. Each backup is the progress at the start of that day, and the last 7 days are kept (backups start with this version).
- Players should stay signed in. Without an account, progress lives only in that browser. On iPhone, Safari and the Home Screen app keep separate copies.

## Goals, weekly quests and squads (v25)
- **Update the database rules (step 4).** Squad goals need the new `match /week/{wk}` rule inside groups. Without it, the Squad goal card stays at 0 for everyone. Everything else works without it.
- **Personal goals and the monthly test** are under Quest → Goals. The test is optional and uses the training dummy screen.
- **Weekly quests** are under Quest → Weekly and reset every Monday. Each week's Legendary chest gives one of 6 exclusive banners, rotating weekly.
- Bosses now unlock every level.

## Built-in smart answers (v24, free, about 10 minutes)
This lets signed-in users get smart AI coach answers without their own key. Your Gemini key lives on a tiny free Cloudflare server, never in the app, so nobody can copy it from your site.

1. **Make a Gemini key that can never cost money.** Go to aistudio.google.com and choose **Get API key → Create API key → in a new project**. Don't add billing to that project; without billing, Google can only ever say "limit reached", never charge you.
2. **Create the Worker.** Sign up free at dash.cloudflare.com, then go to **Workers & Pages → Create → Create Worker**. Name it `platescan-ai` and choose **Deploy**. Then choose **Edit code**, delete everything, paste all of `ai-proxy/worker.js` from this zip, and choose **Deploy**.
3. **Add the settings.** In the Worker, go to **Settings → Variables and secrets** and add:
   - `GEMINI_KEY`: type **Secret**, your key from step 1
   - `FB_PROJECT`: your Firebase project ID (it's `projectId` in your config.js)
   - `ORIGIN`: `https://platescan.github.io`
   - optional `PER_HOUR`: messages per person per hour (default 30)
4. **Turn it on in the app.** Copy the Worker link (like `https://platescan-ai.yourname.workers.dev`). In PlateScan, go to **Settings → Help → Developer tools → Built-in smart answers**, paste the link, choose **Test**, then **Save for everyone**.

How it stays safe: the Worker only answers requests from your site that carry a real PlateScan sign-in. It limits each person per hour, and it trims long messages. Guests keep the free built-in coach. Anyone who adds their own key uses that key first. The first smart answer tells users their question goes to Google's Gemini, and they can turn it off in coach settings (⚙). On Google's free tier, Google may use those messages to improve its products; the in-app note already says so.

Free Gemini limits are per Google project per day. If many people use it, it says "limit reached" until the next day, and the coach falls back to its built-in answers.

## Potion bag and gold (v22.9)
- **Potions**: Quest → Shop. Buying a potion puts it in your bag; it does not start on its own. Each potion card has **Buy** and a purple **Use ×N** button showing how many you hold. Use starts the boost today, or adds days if that potion is already running. Login-streak and monthly-boss potions also go to the bag. Potions you already bought before v22.9 that were active stay active.
- **Gold sources**: daily chest 30–70 + 3 per streak day (max +30); 7-day login rewards 20 / 30 / 40 / 50 / 60 / 80 / 150 (+ a Minor potion on day 7); bosses (30 + 15 per stage) × difficulty; 1 gold per 5 good reps (max 30 a day); guided circuits 30; a lost fight up to 10; each daily quest 10.

## Friend activity and update notes (v22.8)
- **Activity** on the Friends list ("active today", "active 2 days ago") now counts workouts, boss fights, circuits, water and weigh-ins, not only food logs.
- **"old app" tag**: shown next to friends whose PlateScan hasn't updated yet. Their level and activity refresh the next time they open the app; it updates itself.
- **Sound after switching apps**: the app closes its sound engine when you leave and builds a new one when you come back, which avoids the iPhone bug where sound crackles, plays at the wrong pitch or goes silent after the app was in the background.
- **No update pop-up**: after an update, the app no longer opens a "What's new" window. Patch notes are in Settings → Help → Patch notes.

## Live levels and motion tracking (v22.7)
- **Why friends' levels were stuck**: profiles stored badges as a list inside a list, which Firestore refuses. Once a player earned a badge, every profile update they sent failed quietly, so friends kept seeing an old level and "no logs yet". Badges are now saved as text, profiles are cleaned before saving, level changes are sent right away, and failed saves retry. Friends' levels fix themselves as soon as each friend opens the updated app once.
- **Motion tracking**: before counting a rep, the app checks that it really sees a body: shoulders and hips (or both hands and shoulders for pull-ups) inside the picture, no sudden jumps between frames, and a steady body size. Waving a hand at the camera or a tracking glitch no longer counts reps. Depth limits are slightly more forgiving so real reps from imperfect angles count. If you move much closer or farther away, it re-learns your size in about a second.
- **Mythic cutscene**: plays automatically for Mythic hatches (about 6 seconds, tap to skip, shorter with Reduce Motion on). Admins can preview it in Developer tools → Hatch preview.

## Levels and boss rewards (v22.6)
- **Levels stay put**: once a day is over, the XP it earned is locked. Changing your goal, weight or calorie targets no longer rewrites old days. Logging more food for a past day, or a weigh-in or water for it, still updates that day. Friends see your level update within a couple of seconds of earning it, and get a pop-up when you level up.
- **Replay cap**: a boss pays full rewards the first time, then 40%, 30%, 25%, 20% and 15% for the next 5 replays, then nothing (practice). The once-a-day limit per boss still applies. Only rewarded wins count toward boss totals, eggs and unlocks.
- **Boss XP** is about 20% lower: regular bosses 75 + 30 per stage (times difficulty), event bosses 240 (times difficulty), and monthly bosses 480 / 800 / 1,280 / 2,000.
- **Monthly boss parties**: joining is blocked when the party already won, the invite is from another month, or you already beat this month's boss. The database rules enforce this too (publish the v22.6 rules).
- **If data fails to load**: the app retries 3 times, then every 15 seconds, and doesn't save until your data loads, so a bad connection can't wipe your progress.

## Weight goals (v22.5)
Settings (tap your avatar) → **Goal**: pick **Lose weight**, **Maintain** or **Gain weight**, then type the pounds and weeks. The app stores losses as a negative change behind the scenes, so older goals carry over unchanged. Weight changes on the chart and recaps show + or −.

## Folding cards (v22)
Fill your bars, the suggestion box and the admin sections (suggestions inbox, owner dashboard, reports, developer tools) fold with a tap on their title and remember how you left them.

## Daily rewards and tips
Everyone gets a daily reward the first time they open PlateScan each day: gold that grows over 7 days, with an XP potion on day 7. Missing a single day keeps their progress; missing two starts over. PlateScan also shows at most one friendly tip a day: how to add it to the Home Screen (if they haven't), or to turn on reminders (once it's installed). Tapping **Not now** hides that tip for 3 days.

## Referral rewards
When someone creates a new account using a friend's invite link (Friends → Invite), the new person gets 250 gold and 300 XP right away, and the friend who sent the link gets the same the next time they open the app (up to 20 referrals each).

## When you publish an update
GitHub Pages goes live about a minute after you commit. People who open PlateScan afterward get the new version automatically. Anyone who already has it open sees a yellow **"A new version of PlateScan is ready · Refresh"** bar. Data is never lost by updating.

## Friend workout streaks
A day counts toward your streak with a friend when you **both** do 10+ good tracked reps (any workout, boss fight, duel or circuit). 🔥 shows the streak next to each friend, ⏳ means it ends at midnight. If reminders are on, you get a 7 PM notification when a streak is about to end. Milestones at 3, 7, 14, 30, 50, 100 and 365 days pay gold.

## Mutual friends
Each friend's profile shows your mutual friends. **Friends → Friends → People you may know** suggests friends of your friends; tap **Add** to send a request, and they accept from **Friend requests**.

## Monthly boss and hearts
Quest → Bosses → **Monthly boss**. Each month's boss is themed on that month's biggest holiday (🎃 Halloween, 🦃 Thanksgiving, 🎄 Christmas, 💘 Valentine's Day and so on). Pick a difficulty: the boss gets one big **total** health pool for the rest of the month: Easy 4,500, Normal 6,500, Hard 8,500, Legend 10,500 HP (`MB_HP` in index.html, times the admin Monthly boss slider). After you beat it, **Replay** it on any difficulty for 30% of the gold and XP (`MB_REPLAY`); replays give no extra egg or elixir and don't attack overnight. Beat it however you like: a little every day or a few big sessions. **Recommended today** is only a guide and adjusts as you go; the pace bar shows if you're ahead or behind.
**Hearts:** up to 5. The boss attacks overnight (-1 ❤) only if you fall more than a full day behind pace, and it hits you during fights if you stop repping or don't block a ⚡ charge attack. Get hearts back: 1 every 45 minutes, 1 per daily quest, or buy them in the Shop.
**Parties:** tap **+ Invite friends**. Each friend adds 80% HP, everyone shares the pace, and rewards are +50% (gold, XP, an exclusive badge and an Elixir of Legends). Each member's total reps for the month are shown.

## Safety: block, report and ban
- **Block:** tap a friend → **🚫 Block**, or tap someone's group message → **Block**. They're removed from your friends and can't send you friend requests, nudges, duels, party invites or cheers, or watch you live. Their group messages are hidden for you. They aren't told. Unblock in Settings → Account.
- **Report:** tap a friend → **🚩 Report**, tap a group message, or tap 🚩 while watching someone live. Pick a reason, add details, and optionally block them too.
- **For you (admin):** reports show at the top of Settings → Help under **Reports**. Mark them Reviewing or Close. **Ban** stops someone from going live, cheering, chatting, nudging and sending friend requests (they can still log food). **Unban** undoes it. Bans are enforced by the database rules, so they can't be bypassed.

## Your data, privacy and age
- **Settings → Account → Download my data** saves everything as a file.
- **Delete my account** permanently removes the account, meals, weight log, progress, pets, friendships and public card (asks for the password and the word DELETE).
- **Privacy notice** (Settings → Help or Account) explains in plain words what's stored, what stays on the phone, and that there are no ads and no data selling.
- New accounts must tick **I'm 13 or older and agree to the privacy notice**.

## Weekly recap
From Sunday to Tuesday, Today shows **Your week in review** (also any time from Progress → See your weekly recap). It's a shareable image card with your hero and pet, days logged, average calories and protein, reps and workout days, average meal grade, weight change, streak and XP, with ▲▼ compared to last week and your top 3 wins. Tap **Share** to send it or save it.

## Speed
- The app now opens **instantly from your phone's cache** and quietly downloads updates in the background. When a new version is ready you'll see "A new version of PlateScan is ready" with a **Refresh** button.
- Tab switching is smoother (no more repeated layout work while drawing screens), and the database files start downloading the moment the app opens.

## Live workouts (avatar cam) and cheers
When you start a fight or workout, friends can watch **live**. They see your hero moving along with your body (from the rep tracker), your rep count and the boss's health, never your real camera. They tap emojis (🔥 💪 👏 😤 🏆 🚀) that fly up on your screen. Each cheer gives **+5% damage for 10 seconds** (up to +25%). Friends get a "just went live" alert in the app, a **Watch** button on Today and Friends, and a push notification (sent by the reminder job, so it can arrive a few minutes late). Turn it off with **Let friends watch live** on the workout setup screen. Needs the v20 rules.

## Smart reminders
Settings → Reminders → **Smart reminders**. Up to 3 a day (around noon, 4 PM and 8 PM), only when something needs attention: your streak ends tonight, you're behind on the monthly boss, you haven't logged a meal, or your pet is thirsty, sad, wants to train or has an egg to hatch. Tap the chips to choose **Streak saves**, **Boss battles**, **Logging** and **Pet**. These need the streak reminder switch on.

## Meal health score and food pictures
While building a meal, PlateScan shows an **A to F grade**, a **Health score out of 100**, a **Goal fit** (Great, Good, Okay or Poor for losing, gaining or maintaining) and the reasons (protein, whole foods, processed or sugary items, meal size, calories and protein left today). Logged meals without a photo get a food picture based on what's in them, plus their grade, on Today and in Progress.

## Get the app (after signing in)
After the tour (and after signing in), PlateScan shows two quick pop-ups, one at a time: **Add to Home Screen** (steps for iPhone, an Install button on Android and desktop), then **Turn on notifications** (on iPhone in Safari it offers Calendar reminders instead). Each only shows if that step isn't done yet, and never on top of another screen.

## Daily login reward
The reward resets at **midnight** your time. If the app is open at midnight it pops up right away, and after claiming you see a countdown to the next one.

## Referrals
Each friend who joins with your link gives you **100 gold and a Basic Egg**; they get a welcome gift and a Basic Egg too. **Referral badges** go Bronze (1 friend), Silver (3), Gold (5), Platinum (10), Diamond (15) and Legendary Ambassador (20).

## Developer tools (admins only)
Settings → Help, below the suggestions inbox:
- **Sign up as a fake new user:** opens a sandbox that walks through the welcome screen, sign-up, setup and tour exactly like a new person. Nothing is saved online and your real account isn't touched. Tap **Exit** in the purple bar to go back.
- Quick buttons: +5,000 gold, +1 of each egg, refill hearts, preview the Mythic hatch, reset today's login reward, preview level-up, replay the tour, show "Get the app", show patch notes.
- **Custom badge:** name it, describe it, pick a symbol (crown, bolt, flame, gem, rocket, dumbbell, paw and more) and a finish (Gold, Holographic, Ruby, Emerald, Sapphire, Obsidian, Rose gold, Frost), then give it to anyone by friend code (like MIKE-1234) or user ID. Shortcut: tap the friend in your Friends list and tap **🏅 Give badge**, which fills in their code. (Everyone can see a friend's code there with a Copy button; your own code is under the bell 🔔.) They get a popup and it shows on their profile and Badges. **Take back** removes it. Needs the v20 rules.

## Pets and eggs
Menu (☰) → **Pets** (its own tab). Sections: **My pet**, **Eggs**, **Collection**, **Gear**, **Habitat**.
- **Eggs:** Basic (250 gold: common 70%, rare 25%, epic 5%), Gym (900: common 25%, rare 45%, epic 25%, legendary 5%) and Golden (3,000: rare 30%, epic 45%, legendary 23%, **mythic 2%**). The Mythic **Celestial Swole Dragon** only hatches from Golden Eggs.
- **36 pets** in 5 rarities, including gym-themed originals: Kettlebell Kraken, Barbell Bear, Cardio Cheetah, Yoga Yeti, Protein Shake Slime, Spin-Class Unicorn, Gym Gorilla, Deadlift Bulldog, Protein Phoenix, Gainz Griffin, Titan Tiger.
- **Free eggs:** everyone starts with one Basic Egg; a Basic Egg every 1,000 reps; a Gym Egg every 5 bosses beaten and every 7-day logging streak; a Golden Egg for beating the monthly boss.
- **Duplicates** add a star (up to ★5) and give 20% of the egg's price back. **Lucky streak protection:** a Gym Egg is guaranteed Epic+ after 9 misses; a Golden Egg is guaranteed Legendary+ after 14.
- **Gear** (bandana up to a halo) and **Habitats** (Sunny park up to Mount Olympus). Some unlock by collecting pets, beating bosses or leveling up. Friends see your pet and its gear.
- **New hero items to work for:** Neon tracksuit, Beastmaster armor (25 pets), Shoulder dragon (15 pets), backgrounds Neon gym, Volcano forge, Aurora peaks, Beast sanctuary and Hall of Fame, the Menagerie and Mythic banners, and collector titles (Egg Hunter, Beast Collector, Master of Beasts, Mythic Tamer).

## Fill your bars (food suggestions)
On Today, **Fill your bars** suggests foods that best fit what's left of your calories, protein, carbs and fat, favoring healthy whole foods, plus a combo that finishes the day. Tap a food (or **Add all**) to put it in a new meal, then confirm. Tap ✕ to stop seeing a food. With a free AI key, **✨ AI meal ideas** suggests whole meals.

## Friends: live leaderboard and shared progress
The weekly leaderboard updates live (watch for the red **LIVE** dot), and you get a heads-up when a friend passes you. In **Locker → Profile → What friends can see**, choose what to share: workouts this week, monthly boss, water today, food today (only % of goals, never what you ate), weight progress and your goal. Workouts, boss and water are on by default; food, weight and goal are off. Tap a friend to see what they share.

## The menu
The tabs moved from the bottom to a side menu. On a phone tap **☰** (top left) or swipe in from the left edge; tap outside, ×, or swipe left to close. On a computer or iPad it stays open on the left, and **Collapse** shrinks it to icons. **Scan** stays in the middle at the bottom.

## Locker (avatar, profile, frames, themes)
Menu → **Locker** (or tap the avatar card on Today, or your avatar on Friends). The card at the top shows how friends see you. Tabs: **Avatar**, **Profile**, **Frames**, **Themes**. New fitness items: race singlet, compression gear, martial arts gi, champion robe, coach whistle, gym towel, gold medal, title belt; backgrounds like running track, lap pool, veggie garden, mountain trail, court, yoga sunrise, stadium lights and champion podium; 12 new banners; 4 frames; 4 themes. Items marked 🔒 unlock by doing reps, reaching a level, keeping a streak or beating bosses, and some also cost gold.

## Your avatar, pet and profile
In the Locker. **Avatar**: skin, hair, hair color, facial hair, outfits, gear and backgrounds; expensive items shimmer. Your avatar gets more muscular as you log reps and leaner as you approach your weight goal. **Pet**: adopt one; it's happy when you log meals, hit protein, drink water, finish quests and work out. Treats, toys and a cozy bed (gold) keep it happy. **Profile**: motto, title, favorite exercise and banner. Friends see all of this.

## Notification box and friend codes
Tap the bell at the top. Friend requests, duel challenges and party invites all land here. Your friend code (like MIKE-4821) is at the top; type someone else's code to send them a request. When you send requests, duels or invites you can turn the push notification off and it will only go to their notification box.

## Logging, water and the scanner
Each food has S/M/L/XL buttons and an exact amount in g, oz, cups or tbsp. With your free AI key the scanner estimates portions automatically. Search finds millions more foods online. Water: pick your bottle size under the water bar; Settings → Goal sets a recommended goal and oz/ml.

## Workouts and the camera
Every move has an **animated demo** on the fight setup screen showing the movement, where the phone goes and how far back to stand. It also says whether the camera needs to see you from the **side** or the **front**, plus step-by-step directions. Prop the phone 6–8 feet away in good light so your whole body is visible.

## Duels
Tap a friend (Friends → Friends) → **Duel for gold**. Pick an exercise and a stake (25–250 gold). You do 60 seconds of reps first, then your friend has 48 hours to beat your score. The winner gets the whole pot. A tie, a decline or no answer returns the gold. Duel alerts arrive with the same 15-minute job as nudges.

## Home workouts
Quest → Bosses → **Home workouts**: 5 guided no-equipment circuits (Quick 7, legs, core, upper body, cardio). The camera counts each move, with 10 seconds of rest between moves. Finishing a circuit pays 30 gold and 50 XP once a day.

## Team boss fights
1. Make a group in **Friends → Groups** and invite people with the group link.
2. In **Quest**, tap **Fight boss**, choose **Team (group)**, pick the group, then **Open team lobby**. A **Join fight** button appears in the group chat.
3. When everyone is in, the host taps **Start fight**. Each person fights from their own phone. Every extra fighter adds 75% boss HP, and everyone gets 25% bonus rewards.

## AI portion estimates
Add your free Google AI key once (coach ⚙ → Smart answers). Then after you take a meal photo, tap **✨ Estimate portions with AI**. Photos are sent to Google's Gemini only when you tap that button.

## Boss battles: camera tips
- Fights need camera access. The first time, tap **Allow**. If you said no: iPhone **Settings → Apps → Safari → Camera → Allow** (or for the installed app, delete and re-add it to get the prompt again).
- The rep tracker downloads once (about 6 MB) and then works offline.
- **Lunges and sit-ups:** side-on to the camera.
- **Jumping jacks:** face the camera from 6–8 feet back.
- **Plank:** phone on the floor beside you, side-on. Every 2 seconds of a straight plank is one hit.
- **Squats:** stand side-on, 6–8 feet from the phone, with hips, knees and ankles in view.
- **Push-ups:** put the phone on the floor beside you, side-on, with your whole body in view.
- **Pull-ups:** face the camera from a few feet back so your hands on the bar and your head are visible.
- Video never leaves your phone. Nothing is recorded or uploaded.

## Troubleshooting
- **Friends, groups or nudges say "Couldn't…" or stay empty:** publish the rules from step 4 again.
- **Old version still showing:** close the app fully and reopen it, or wait a few minutes.
- **Reminder switch is grayed out:** make sure you're signed in. On iPhone in Safari, use Calendar reminders, or open PlateScan from the Home Screen icon.
- **Can't find a tab:** they're in the side menu (☰ top left).
- **No notification arrives:** check iPhone **Settings → Notifications → PlateScan**, and the job's latest run in the **Actions** tab.
- **Widget shows 0 or nothing:** check that the rules from step 4 are published, then open PlateScan once so it saves your latest streak.
