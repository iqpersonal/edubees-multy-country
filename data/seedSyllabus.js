// data/seedSyllabus.js
// Usage: place backend/serviceAccountKey.json (for target Firebase project) and run:
//   node seedSyllabus.js

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

const serviceAccountPath = path.join(__dirname, '..', 'backend', 'serviceAccountKey.json');
if (!fs.existsSync(serviceAccountPath)) {
  console.error('Missing service account key at', serviceAccountPath);
  process.exit(1);
}

const serviceAccount = require(serviceAccountPath);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

async function seed() {
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'syllabus.json'), 'utf8'));
  for (const board of data.boards) {
    const boardRef = db.collection('boards').doc(board.id);
    await boardRef.set({ name: board.name });
    for (const std of board.standards) {
      const stdRef = boardRef.collection('standards').doc(std.id);
      await stdRef.set({ name: std.name });
      for (const subj of std.subjects) {
        const subjRef = stdRef.collection('subjects').doc(subj.id);
        await subjRef.set({ name: subj.name });
        // topics as subcollection
        for (let i = 0; i < subj.topics.length; i++) {
          const title = subj.topics[i];
          const topicRef = subjRef.collection('topics').doc(`t${i+1}`);
          await topicRef.set({ title, order: i+1 });
        }
      }
    }
  }
  console.log('Seed complete');
}

seed().catch(e => { console.error(e); process.exit(1); });
