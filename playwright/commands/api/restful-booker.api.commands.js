import { api } from '../../support/urls';
import { readResponse } from '../../support/api-response';
import { HTTP_STATUS } from '../../constants/api/common.api.constraints';

/**
 * Restful Booker API commands. Each takes the Playwright `APIRequestContext` first and one pre-composed
 * example request object second (`{ token, bookingId, body, qs, restOptions }`), and resolves to
 * `{ status, headers, body }`. Playwright never throws on a 4xx or 5xx, so every caller asserts `status` first.
 * `restOptions` is spread last into the fetch options for per-call overrides such as `timeout` or `headers`.
 */

const send = async (request, { method, url, headers = {}, data, params, restOptions = {} }) =>
  readResponse(
    await request.fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      data,
      params,
      ...restOptions,
    }),
  );

/** Get an authentication token. `body`: `{ username, password }`. */
export async function restfulBooker__getAuthToken__POST(request, { body, restOptions = {} }) {
  const { username, password } = body;
  return send(request, { method: 'POST', url: api.auth, data: { username, password }, restOptions });
}

/** Create a booking. */
export async function restfulBooker__createBooking__POST(request, { body, restOptions = {} }) {
  return send(request, { method: 'POST', url: api.booking, data: body, restOptions });
}

/** Get booking IDs, optionally filtered by `qs`: `{ firstname, lastname, checkin, checkout }`. */
export async function restfulBooker__getBookingIds__GET(request, { qs = {}, restOptions = {} } = {}) {
  const params = Object.fromEntries(Object.entries(qs).filter(([key, value]) => ['firstname', 'lastname', 'checkin', 'checkout'].includes(key) && value !== undefined));
  return send(request, { method: 'GET', url: api.booking, params, restOptions });
}

/** Get one booking by ID. */
export async function restfulBooker__getBookingById__GET(request, { bookingId, restOptions = {} }) {
  return send(request, { method: 'GET', url: `${api.booking}/${bookingId}`, headers: { Accept: 'application/json' }, restOptions });
}

/** Fully update a booking (PUT). */
export async function restfulBooker__updateBooking__PUT(request, { token, bookingId, body, restOptions = {} }) {
  return send(request, {
    method: 'PUT',
    url: `${api.booking}/${bookingId}`,
    headers: { Accept: 'application/json', Cookie: `token=${token}` },
    data: body,
    restOptions,
  });
}

/** Partially update a booking (PATCH). */
export async function restfulBooker__partialUpdateBooking__PATCH(request, { token, bookingId, body, restOptions = {} }) {
  return send(request, {
    method: 'PATCH',
    url: `${api.booking}/${bookingId}`,
    headers: { Accept: 'application/json', Cookie: `token=${token}` },
    data: body,
    restOptions,
  });
}

/** Delete a booking. */
export async function restfulBooker__deleteBooking__DELETE(request, { token, bookingId, restOptions = {} }) {
  return send(request, { method: 'DELETE', url: `${api.booking}/${bookingId}`, headers: { Cookie: `token=${token}` }, restOptions });
}

/**
 * Delete every booking the examples describe: by ID once the spec has stored one, else by exact name, because the API
 * cannot search by name prefix. The ID also finds a booking whose name an update changed. Returns the deleted IDs.
 */
export async function restfulBooker__bulkDelete__DELETE(request, { token, examples }) {
  const bookings = [];
  const collectBookings = (value) => {
    if (!value || typeof value !== 'object') return;
    if ('firstname' in value && 'lastname' in value) bookings.push(value);
    else Object.values(value).forEach(collectBookings);
  };
  collectBookings(examples);

  const nameOf = ({ firstname, lastname }) => JSON.stringify([firstname, lastname]);
  const withId = bookings.filter(({ bookingId }) => typeof bookingId === 'number');
  const bookingIds = new Set(withId.map(({ bookingId }) => bookingId));
  const namesWithId = new Set(withId.map(nameOf));
  const namesToFind = new Map(bookings.filter((booking) => booking.firstname && booking.lastname && !namesWithId.has(nameOf(booking))).map((booking) => [nameOf(booking), booking]));

  for (const { firstname, lastname } of namesToFind.values()) {
    const list = await restfulBooker__getBookingIds__GET(request, { qs: { firstname, lastname } });
    if (list.status === HTTP_STATUS.OK && Array.isArray(list.body)) list.body.forEach(({ bookingid }) => bookingIds.add(bookingid));
  }

  const deleted = [];
  for (const bookingId of bookingIds) {
    const response = await restfulBooker__deleteBooking__DELETE(request, { token, bookingId });
    if (response.status === HTTP_STATUS.CREATED) deleted.push(bookingId);
  }
  return deleted;
}
