# GitHub Wrapper 🚀

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/dark-favicon/favicon1000.png">
    <img src="public/light-favicon/favicon1000.png" alt="GitHub Wrapper Logo" width="300">
  </picture>
</p>
> **Your GitHub Year in Review — beautifully wrapped.**

GitHub Wrapper is a web application that generates a **GitHub Wrapped-style summary** of your year in open source. Just enter a GitHub username and instantly get a shareable card showing commits, repositories, stars, top languages, consistency, and achievement badges.

🔗 **Live Site:** [https://git-wrapper.netlify.app](https://git-wrapper.netlify.app)
📦 **Repository:** [https://github.com/thinakaranmanokaran/github_wrapper](https://github.com/thinakaranmanokaran/github_wrapper)

---

## ✨ Features

* 🔍 Search any GitHub username
* 📊 Year-wise GitHub stats (wrapped year rolls over on February 1)
* 📦 Active repositories count
* 🧠 Total commits
* ⭐ Stars gained
* 🏆 Top contributed repository
* 🌍 Most used programming language
* 🔥 Most active month (consistency)
* 🎖️ Dynamic achievement badges
* 🖼️ Downloadable share card (PNG)
* 🔗 Share profile via link
* 🎨 Profile owners can switch card themes; share links keep the chosen `?theme=`
* 🌗 Shared cards are read-only and fall back to the viewer's light/dark preference when no theme is set
* 🌓 Light & Dark mode favicons
* ⚡ Fast & responsive UI

---

## 🖼️ Preview

![GitHub Wrapper Preview](public/preview.png)

---

## 🛠️ Tech Stack

* **Frontend:** React + Vite
* **Styling:** Tailwind CSS
* **Icons:** React Icons
* **Image Export:** html-to-image
* **API:** GitHub REST API v3
* **Hosting:** Netlify (Edge Functions + Functions for dynamic link previews)

---

## 📂 Project Structure

```
github_wrapper/
├── public/
│   ├── dark-favicon/
│   ├── light-favicon/
│   ├── preview.png
│   └── index.html
├── src/
│   ├── components/
│   ├── assets/
│   ├── pages/
│   ├── App.jsx
│   └── main.jsx
└── README.md
```

---

## 🚀 Getting Started

### 1️⃣ Clone the repository

```bash
git clone https://github.com/thinakaranmanokaran/github_wrapper.git
cd github_wrapper
```

### 2️⃣ Install dependencies

```bash
npm install
```

### 3️⃣ Create `.env` file

```env
VITE_GITHUB_API=https://api.github.com
VITE_GITHUB_TOKEN=your_personal_access_token
```

> ⚠️ GitHub token is optional but recommended to avoid API rate limits.

### 4️⃣ Run locally

```bash
npm run dev
```

Open `http://localhost:5173`

---

## 🔗 Dynamic Share Previews

Opening the site root (`/`) shows the default `public/preview.png` preview. Every shared profile link (`/share/:username`) is upgraded at request time so social apps show that person's profile instead.

* `netlify/edge-functions/share-og.js` injects the user's name, handle, followers and a dynamic image URL into the page `<head>` before the HTML is served. Social crawlers (WhatsApp, X, LinkedIn, Discord, Slack, Telegram, etc.) do not run JavaScript, so this has to happen on the server.
* `netlify/functions/og-image.js` renders a **1200×630** version of the real wrapped card on demand — same classic theme, header, six stat tiles, monthly activity, language breakdown and badges as the app. Results are cached in memory and on Netlify's CDN.
* If generation fails, the image endpoint falls back to GitHub's own profile card and the HTML falls back to the default preview.

A GitHub token is **required** for the branded card image: it uses the same GraphQL query as the app to compute commits, stars, active repos, languages and achievements. Set it server-side in Netlify (**Site configuration → Environment variables**):

```env
GITHUB_TOKEN=your_personal_access_token
```

A classic token with no extra scopes is enough for public profile data. Without it, the HTML meta tags still work, but the image falls back to GitHub's generic profile card.

---

## 🧮 Stats Calculation Logic

> The wrapped year rolls over on **February 1**. During January, the app keeps showing the previous year's complete January–December stats, so visitors can still generate their just-finished year's Wrapped.

GitHub Wrapper calculates:

* Commits from **Jan 1 → Current Date** in the active wrapped year
* Stars gained on repos created in the active wrapped year
* Active repos based on commit activity
* Top languages via repository language bytes
* Consistency via monthly commit distribution

---

## 🏅 Achievement Badges

Badges are awarded based on thresholds:

* 🧠 **Brainstormer** — 100+ commits
* 🏆 **Code Machine** — 500+ commits
* 👑 **Commit Emperor** — 1000+ commits
* 🛠️ **Marvelous Maker** — 3+ active repos
* 🐯 **Champion Tiger** — 10+ active repos
* 🐐 **The GOAT** — 25+ active repos
* 🌍 **Polyglot Dev** — 5+ languages
* ⭐ **Community Favorite** — 100+ stars
* 🌟 **Open Source Royalty** — 500+ stars
* 🔥 **Momentum Monk** — consistent activity

---

## 📸 Download & Share

* Download your GitHub Wrapped card as **PNG**
* Copy shareable profile link
* Share directly via native share menu

---

## 🔐 API Rate Limits

* Without token: **60 requests/hour**
* With token: **5000 requests/hour**

Using a token is highly recommended for accurate stats.

---

## 🧠 Known Limitations

* GitHub API limits commit history per repo
* Private repository data not included
* Large accounts may take a few seconds to load

---

## 👨‍💻 Developer

**Thinakaran Manokaran**

* 🌐 Portfolio: [https://thinakaran.dev](https://thinakaran.dev)
* 🐙 GitHub: [https://github.com/thinakaranmanokaran](https://github.com/thinakaranmanokaran)
* 🐦 Twitter/X: [https://twitter.com/thinakaranmano](https://twitter.com/thinakaranmano)

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License**.

---

⭐ If you like this project, give it a star and share it with the community!
