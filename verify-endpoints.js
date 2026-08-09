const { spawn } = require('child_process');
const path = require('path');

console.log('Starting backend server for CRUD verification...');

// Start backend on a separate test port (5999) to avoid port clashes
const serverProcess = spawn('node', ['server.js'], {
  cwd: path.join(__dirname, 'backend'),
  env: { ...process.env, PORT: '5999' },
  shell: true
});

serverProcess.stdout.on('data', (data) => {
  console.log('[Server]:', data.toString().trim());
});

serverProcess.stderr.on('data', (data) => {
  console.error('[Server Error]:', data.toString().trim());
});

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runTests() {
  // Give the server ample time to start up
  await sleep(4000);
  
  // Use 127.0.0.1 to avoid IPv6 localhost resolution issues
  const baseUrl = 'http://127.0.0.1:5999';
  let createdId = null;

  console.log('\n--- Running CRUD API Verification Tests ---');

  try {
    // 1. GET /api/items (List notes)
    console.log('Testing GET /api/items...');
    const resGetList = await fetch(`${baseUrl}/api/items`);
    if (resGetList.status !== 200) throw new Error(`Expected status 200, got ${resGetList.status}`);
    const items = await resGetList.json();
    console.log(`✓ GET /api/items successful. Items count: ${items.length}`);

    // 2. POST /api/items (Create note)
    console.log('\nTesting POST /api/items...');
    const resPost = await fetch(`${baseUrl}/api/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test Item', content: 'Verification test content' })
    });
    if (resPost.status !== 201) throw new Error(`Expected status 201, got ${resPost.status}`);
    const newItem = await resPost.json();
    if (!newItem.id || newItem.title !== 'Test Item') throw new Error('Invalid created item shape');
    createdId = newItem.id;
    console.log(`✓ POST /api/items successful. Created ID: ${createdId}`);

    // 3. GET /api/items/:id (Fetch created note)
    console.log(`\nTesting GET /api/items/${createdId}...`);
    const resGetSingle = await fetch(`${baseUrl}/api/items/${createdId}`);
    if (resGetSingle.status !== 200) throw new Error(`Expected status 200, got ${resGetSingle.status}`);
    const singleItem = await resGetSingle.json();
    if (singleItem.content !== 'Verification test content') throw new Error('Content mismatch');
    console.log('✓ GET /api/items/:id successful.');

    // 4. PUT /api/items/:id (Update note)
    console.log(`\nTesting PUT /api/items/${createdId}...`);
    const resPut = await fetch(`${baseUrl}/api/items/${createdId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated Title', content: 'Updated content' })
    });
    if (resPut.status !== 200) throw new Error(`Expected status 200, got ${resPut.status}`);
    const updatedItem = await resPut.json();
    if (updatedItem.title !== 'Updated Title') throw new Error('Title update failed');
    console.log('✓ PUT /api/items/:id successful.');

    // 5. DELETE /api/items/:id (Delete note)
    console.log(`\nTesting DELETE /api/items/${createdId}...`);
    const resDelete = await fetch(`${baseUrl}/api/items/${createdId}`, {
      method: 'DELETE'
    });
    if (resDelete.status !== 204) throw new Error(`Expected status 204, got ${resDelete.status}`);
    console.log('✓ DELETE /api/items/:id successful.');

    // 6. GET /api/items/:id (Confirm deletion returns 404)
    console.log(`\nVerifying item deletion via GET /api/items/${createdId}...`);
    const resGetDeleted = await fetch(`${baseUrl}/api/items/${createdId}`);
    if (resGetDeleted.status !== 404) throw new Error(`Expected status 404 for deleted item, got ${resGetDeleted.status}`);
    console.log('✓ GET /api/items/:id returned 404 for deleted item as expected.');

    console.log('\n=========================================');
    console.log('ALL API CRUD VERIFICATION TESTS PASSED!');
    console.log('=========================================');
    cleanup(0);
  } catch (error) {
    console.error('\n❌ Test execution failed:', error.message);
    cleanup(1);
  }
}

function cleanup(exitCode) {
  console.log('Shutting down backend test server...');
  serverProcess.kill('SIGTERM');
  process.exit(exitCode);
}

runTests();
