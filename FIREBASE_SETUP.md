# Firebase Setup Instructions

Follow these steps to get your `serviceAccountKey.json` and prepare your database:

## 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and follow the prompts.

## 2. Enable Firestore Database
1. In the left sidebar, click **Build** > **Firestore Database**.
2. Click **Create database**.
3. Choose a location and start in **Test mode** (you can update rules later).
4. Create the following collections (optional, they will be created automatically on first write):
   - `guests`
   - `admins`
   - `qr_tokens`
   - `gate_logs`

## 3. Generate Service Account Key
1. Click the gear icon (⚙️) next to **Project Overview** and select **Project settings**.
2. Go to the **Service accounts** tab.
3. Click **Generate new private key**.
4. A `.json` file will download. **Rename it to `serviceAccountKey.json`**.
5. Move this file into the `backend/` folder of your project (`c:\Users\My PC\Desktop\QRCloud\backend\`).

> [!CAUTION]
> Never commit `serviceAccountKey.json` to version control (like GitHub). It contains sensitive credentials.

## 4. Setup Initial Admins (Manual Step)
To use the Admin Dashboard later, you'll need at least one user in the `admins` collection:
1. Go to **Firestore Database**.
2. Click **Start collection** called `admins`.
3. Add a document with:
   - `email`: (Your email)
   - `role`: `super_admin`
   - `name`: (Your name)
