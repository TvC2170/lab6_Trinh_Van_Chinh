const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('./server');

test('Student API basic behavior', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    await t.test('lists the three sample students', async () => {
      const response = await fetch(`${baseUrl}/api/students`);
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.success, true);
      assert.equal(body.total, 3);
      assert.equal(body.data.length, 3);
    });

    await t.test('returns the requested student', async () => {
      const response = await fetch(`${baseUrl}/api/students/SV001`);
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.data.name, 'Nguyen Van A');
    });

    await t.test('returns a 404 for a missing student', async () => {
      const response = await fetch(`${baseUrl}/api/students/SV999`);
      const body = await response.json();
      assert.equal(response.status, 404);
      assert.equal(body.success, false);
    });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
