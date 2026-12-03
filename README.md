# TWSPS Math Adventure

A bilingual (Traditional Chinese / English) P4 maths practice game with a teacher dashboard backed by Firebase Firestore.

## Project structure

```text
.
├── index.html                 Student game
├── teacher.html               Teacher dashboard
├── css/main.css               Shared visual theme
├── js/
│   ├── cloud/                 Firebase setup and cloud sync
│   ├── config/                Modules, labels, and translations
│   ├── core/                  Game state and shared logic
│   ├── math/                  Question generators and keypad
│   └── ui/                    Game views, exports, and teacher dashboard
└── tests/                     Node.js tests
```

## Run locally

The app uses browser ES modules and Firebase, so serve the project over HTTP instead of opening the HTML files directly. From the project root, run:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) for the student game or [http://localhost:8000/teacher.html](http://localhost:8000/teacher.html) for the teacher dashboard. Stop the server with `Ctrl+C`.

The student game loads Three.js and its OrbitControls add-on from jsDelivr using the import map in `index.html`. The 3D islands, boss arena, and equipment previews are generated in code; no 3D model assets are required. If WebGL or the Three.js CDN is unavailable, the existing 2D game views remain available.

## Tests

Run the teacher data boundary tests:

```sh
node tests/teacher-data.test.js
```

Run all project tests:

```sh
node --test tests/*.test.js
```

Run browser smoke tests with Playwright:

```sh
npm install
npx playwright install chromium
npm run test:e2e
```

The browser tests start their own local web server on port 8081.

## Teacher dashboard

Open `teacher.html` and enter the default teacher PIN `2026`. The access flag is kept in `sessionStorage` for the current browser tab. Use the class and name/class-number filters, sort the student list, select a student to inspect mistakes and module results, or export the filtered results as CSV. The dashboard reads all records from the Firestore `players` collection.

The PIN check is a client-side convenience gate, not authentication: the SHA-256 hash and verification code are delivered to the browser. Restrict access to student records with appropriate Firestore Security Rules and trusted authentication before deploying sensitive data.
