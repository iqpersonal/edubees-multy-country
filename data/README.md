# Data seeds

Place the target Firebase project's `serviceAccountKey.json` at `backend/serviceAccountKey.json` (do not commit) and run:

```
cd data
npm install firebase-admin
node seedSyllabus.js
```

This will create `boards/{board}/standards/{std}/subjects/{subject}/topics/{topic}` documents in Firestore.
