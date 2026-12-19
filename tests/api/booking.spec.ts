import { test, expect } from '../../fixtures/api';
import { buildBooking } from '../../test-data/booking';

test.describe('Booking CRUD', () => {
  test('POST /booking creates a booking and echoes the payload', async ({ bookingApi, token }) => {
    const payload = buildBooking();
    const response = await bookingApi.create(payload);
    expect(response.status()).toBe(200);

    const body = await response.json();
    try {
      expect(body.bookingid).toEqual(expect.any(Number));
      expect(body.booking).toEqual(payload);
    } finally {
      await bookingApi.delete(body.bookingid, token); // cleanup even when assertions fail
    }
  });

  test('GET /booking/:id returns the booking with the documented shape', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.get(createdBooking.id);
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body).toEqual({
      firstname: expect.any(String),
      lastname: expect.any(String),
      totalprice: expect.any(Number),
      depositpaid: expect.any(Boolean),
      bookingdates: {
        checkin: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        checkout: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      },
      additionalneeds: expect.any(String),
    });
    expect(body).toEqual(createdBooking.data);
  });

  test('GET /booking filtered by firstname finds the booking just created', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.list({ firstname: createdBooking.data.firstname });
    expect(response.status()).toBe(200);

    const ids = ((await response.json()) as { bookingid: number }[]).map((b) => b.bookingid);
    expect(ids).toContain(createdBooking.id);
  });

  test('PUT /booking/:id replaces the whole booking', async ({ bookingApi, createdBooking, token }) => {
    const replacement = buildBooking({ firstname: createdBooking.data.firstname, lastname: 'Replaced', totalprice: 999 });
    const response = await bookingApi.update(createdBooking.id, replacement, token);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(replacement);

    const reread = await bookingApi.get(createdBooking.id);
    expect(await reread.json()).toEqual(replacement);
  });

  test('PATCH /booking/:id changes only the sent fields', async ({ bookingApi, createdBooking, token }) => {
    const response = await bookingApi.patch(createdBooking.id, { lastname: 'Patched', depositpaid: false }, token);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ...createdBooking.data, lastname: 'Patched', depositpaid: false });
  });

  test('DELETE /booking/:id removes the booking', async ({ bookingApi, createdBooking, token }) => {
    const response = await bookingApi.delete(createdBooking.id, token);
    // restful-booker answers 201 Created for a successful delete (documented quirk).
    expect(response.status()).toBe(201);

    const reread = await bookingApi.get(createdBooking.id);
    expect(reread.status()).toBe(404);
  });
});

test.describe('Authorization and error handling', () => {
  test('DELETE without a token is forbidden and keeps the booking', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.delete(createdBooking.id);
    expect(response.status()).toBe(403);

    const reread = await bookingApi.get(createdBooking.id);
    expect(reread.status()).toBe(200);
  });

  test('PUT without a token is forbidden and leaves the booking unchanged', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.update(createdBooking.id, buildBooking({ lastname: 'Hacked' }));
    expect(response.status()).toBe(403);

    const reread = await bookingApi.get(createdBooking.id);
    expect(await reread.json()).toEqual(createdBooking.data);
  });

  test('GET of a booking that does not exist returns 404', async ({ bookingApi }) => {
    const response = await bookingApi.get(999_999_999);
    expect(response.status()).toBe(404);
  });

  test('POST /auth with bad credentials does not issue a token', async ({ bookingApi }) => {
    const response = await bookingApi.createToken({ username: 'admin', password: 'wrong-password' });
    // restful-booker answers 200 with a reason instead of 401 (documented quirk).
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ reason: 'Bad credentials' });
  });
});
