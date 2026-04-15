// data/tests/runRulesTests.js
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const fs = require('fs');
const path = require('path');

async function run() {
  const projectId = 'test-project-' + Date.now();
  const rulesPath = path.join(__dirname, '..', '..', 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf8');

  const testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules }
  });

  let passed = 0;
  let failed = 0;

  function log(name, ok) {
    if (ok) { passed++; console.log('  PASS: ' + name); }
    else { failed++; console.log('  FAIL: ' + name); }
  }

  try {
    // Use 'sub' instead of 'uid' for authenticatedContext overrides
    const alice = testEnv.authenticatedContext('alice', { role: 'student' }).firestore();
    const bob = testEnv.authenticatedContext('bob', { role: 'student' }).firestore();
    const teacher = testEnv.authenticatedContext('t1', { role: 'teacher' }).firestore();
    const unauth = testEnv.unauthenticatedContext().firestore();

    // Test 1: user can read/write own profile
    try { await assertSucceeds(alice.collection('users').doc('alice').set({ name: 'Alice' })); log('user writes own profile', true); }
    catch(e) { log('user writes own profile', false); }

    // Test 2: user cannot write another user's profile
    try { await assertFails(alice.collection('users').doc('bob').set({ name: 'Hacker' })); log('user cannot write other profile', true); }
    catch(e) { log('user cannot write other profile', false); }

    // Test 3: user cannot read another user's profile
    try { await assertFails(alice.collection('users').doc('bob').get()); log('user cannot read other profile', true); }
    catch(e) { log('user cannot read other profile', false); }

    // Test 4: teacher can create a class
    try { await assertSucceeds(teacher.collection('classes').doc('c1').set({ title: 'Math 101' })); log('teacher can create class', true); }
    catch(e) { log('teacher can create class', false); }

    // Test 5: student cannot create a class
    try { await assertFails(alice.collection('classes').doc('c2').set({ title: 'Hack' })); log('student cannot create class', true); }
    catch(e) { log('student cannot create class', false); }

    // Test 6: authenticated user can read classes
    try { await assertSucceeds(alice.collection('classes').doc('c1').get()); log('student can read class', true); }
    catch(e) { log('student can read class', false); }

    // Test 7: unauthenticated user cannot read classes
    try { await assertFails(unauth.collection('classes').doc('c1').get()); log('unauth cannot read class', true); }
    catch(e) { log('unauth cannot read class', false); }

    // Test 8: unauthenticated user cannot read user profiles
    try { await assertFails(unauth.collection('users').doc('alice').get()); log('unauth cannot read user profile', true); }
    catch(e) { log('unauth cannot read user profile', false); }

    console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
    await testEnv.cleanup();
    process.exit(failed > 0 ? 1 : 0);
  } catch (e) {
    console.error('Firestore rules tests failed:', e);
    await testEnv.cleanup();
    process.exit(1);
  }
}

run();