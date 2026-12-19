import { test, expect } from '@playwright/test';

test('restful-booker is alive', async ({ request }) => {
  const res = await request.get('/ping');
  expect(res.status()).toBe(201);
});
