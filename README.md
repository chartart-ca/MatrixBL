# Matrix Beauty Lounge — Staff Management Portal

A luxurious customer management portal for Matrix Beauty Lounge with loyalty tracking,
visit history, billing, and a beautiful dark-gold aesthetic.

---

## ✨ Features

- 🔐 Staff login (username: `MatrixBL`, case-insensitive)
- 👥 Add & manage client profiles
- 💰 Record visits with services, billing, payment method, stylist
- ⭐ Automatic loyalty points (2% of transaction = points)
- 📊 Dashboard with revenue & client stats
- 🔑 Change password from within the app
- 📱 Mobile responsive

---

## 🚀 DEPLOYMENT GUIDE (Step-by-Step)

### STEP 1 — Set Up Firebase (Free, 5 mins)

1. Go to **https://console.firebase.google.com**
2. Click **"Add project"** → Name it `matrix-beauty-lounge` → Continue
3. Disable Google Analytics (optional) → **Create project**
4. Once created, click the **Web icon `</>`** to add a web app
5. Name it `Matrix Beauty Lounge` → Click **Register app**
6. **Copy the `firebaseConfig` object** — you'll need it in Step 3
7. Click **Continue to console**

#### Enable Firestore Database:
1. In Firebase Console → Left sidebar → **Firestore Database**
2. Click **Create database**
3. Choose **Start in production mode** → Next
4. Select region closest to you (e.g., `asia-south1` for India) → **Enable**
5. Once created → Click **Rules** tab → Replace rules with:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```
6. Click **Publish**

> ⚠️ These rules allow open access (fine for internal staff tool). For extra security later, you can restrict by IP or add Firebase Auth.

---

### STEP 2 — Set Up Vercel (Free, 3 mins)

1. Go to **https://vercel.com** → Sign up with GitHub (free)
2. Push this project to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   # Create a repo on github.com, then:
   git remote add origin https://github.com/YOUR_USERNAME/matrix-beauty-lounge.git
   git push -u origin main
   ```
3. In Vercel dashboard → **New Project** → Import your GitHub repo
4. Vercel auto-detects Create React App → Click **Deploy**

---

### STEP 3 — Add Firebase Credentials to Vercel

1. In Vercel → Your project → **Settings** → **Environment Variables**
2. Add each variable from your Firebase config:

| Name | Value (from your Firebase config) |
|------|-----------------------------------|
| `REACT_APP_FIREBASE_API_KEY` | `apiKey` value |
| `REACT_APP_FIREBASE_AUTH_DOMAIN` | `authDomain` value |
| `REACT_APP_FIREBASE_PROJECT_ID` | `projectId` value |
| `REACT_APP_FIREBASE_STORAGE_BUCKET` | `storageBucket` value |
| `REACT_APP_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` value |
| `REACT_APP_FIREBASE_APP_ID` | `appId` value |

3. After adding all variables → Go to **Deployments** → Click **Redeploy** → Redeploy

✅ Your site is now live at `https://your-project-name.vercel.app`

---

### STEP 4 — First Login

- **Username:** `MatrixBL` (not case sensitive)
- **Password:** `MatrixBL@2024` (change this immediately after first login!)

To change password: Log in → Sidebar → **Change Password**

---

## 📱 Local Development

```bash
# Install dependencies
npm install

# Copy env file and fill in Firebase credentials
cp .env.example .env.local

# Start development server
npm start
```

---

## 📦 Project Structure

```
src/
├── lib/
│   ├── firebase.js        # Firebase initialization
│   ├── AuthContext.js     # Login state management
│   └── db.js             # Firestore operations
├── pages/
│   ├── LoginPage.js      # Staff login
│   ├── Dashboard.js      # Overview & stats
│   ├── Customers.js      # Client list + search
│   ├── AddCustomer.js    # New client form
│   ├── CustomerProfile.js # Client details + history
│   └── ChangePassword.js # Password management
├── components/
│   └── AddTransactionModal.js # Visit/billing entry
└── styles/
    └── global.css        # Full luxury theme
```

---

## 🔧 Customizing Services

Edit the `SERVICE_LIST` array in `src/lib/db.js` to add/remove services offered.

---

## ⭐ Loyalty System

- **Earning:** Every transaction earns **2% of amount paid** as loyalty points
  - Example: ₹2,000 bill → 40 points credited automatically
- Points are visible on each client's profile
- Transaction history shows points earned per visit

---

## 🆘 Support

For any deployment issues:
- Firebase help: https://firebase.google.com/docs
- Vercel help: https://vercel.com/docs
