import { describe, context, it, before, after, expect, req, userRoles } from '../../support';
import {
  restfulBooker__getAuthToken__POST,
  restfulBooker__createBooking__POST,
  restfulBooker__getBookingIds__GET,
  restfulBooker__getBookingById__GET,
  restfulBooker__updateBooking__PUT,
  restfulBooker__partialUpdateBooking__PATCH,
  restfulBooker__deleteBooking__DELETE,
  restfulBooker__bulkDelete__DELETE,
} from '../../commands/api/restful-booker.api.commands';
import { booking__examples as examples } from '../../integration-examples/api/restful-booker.booking.api.examples';
import { HTTP_STATUS, ERROR_MESSAGE } from '../../constants/api/common.api.constraints';
import { BAD_CREDENTIALS_REASON, PRICE } from '../../constants/api/rb.booking.api.constraints';

describe('RestfulBooker.Booking: Given no preconditions', () => {
  describe.configure({ mode: 'serial' });
  const cleanUp = ({ apiRequest }) => restfulBooker__bulkDelete__DELETE(apiRequest, { token: examples.auth.token, examples });

  before(async ({ apiRequest, apiToken }) => {
    examples.auth.token = await apiToken(userRoles.ADMIN_API);
    await cleanUp({ apiRequest });
  });
  after(cleanUp);

  context('RestfulBooker.Auth.POST: When invalid credentials are provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getAuthToken__POST(apiRequest, examples.authRequests.invalidCredentials);
    });
    it('RestfulBooker.Auth.POST: Then return 200 status code and reason Bad credentials', req({ bugs: ['BUG-AUTH-001'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.reason).toBe(BAD_CREDENTIALS_REASON);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When valid booking data with all fields is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.withAllFields);
      examples.validBookings.withAllFields.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created successfully', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(typeof response.body.bookingid).toBe('number');
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.withAllFields);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When booking without optional field is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.withoutAdditionalNeeds);
      examples.validBookings.withoutAdditionalNeeds.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and additionalneeds is undefined', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking).not.toHaveProperty('additionalneeds');
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.withoutAdditionalNeeds);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When booking with minimal price is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.minimalPrice);
      examples.validBookings.minimalPrice.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created with minimal price', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.totalprice).toBe(PRICE.MIN);
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.minimalPrice);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When booking with maximal price is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.maximalPrice);
      examples.validBookings.maximalPrice.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created with maximal price', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.totalprice).toBe(PRICE.MAX);
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.maximalPrice);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When booking with same-day checkout is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.sameDayCheckout);
      examples.validBookings.sameDayCheckout.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and checkin equals checkout date', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.bookingdates.checkin).toBe(response.body.booking.bookingdates.checkout);
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.sameDayCheckout);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When booking with long stay is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.longStay);
      examples.validBookings.longStay.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created with extended duration', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.longStay);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When booking with deposit not paid is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.depositNotPaid);
      examples.validBookings.depositNotPaid.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and depositpaid is false', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.depositpaid).toBe(false);
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.depositNotPaid);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When required field is missing', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.missingRequiredField);
    });
    it('RestfulBooker.Booking.Create.POST: Then return 500 status code and Internal Server Error', req({ bugs: ['BUG-BOOKING-002'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
      expect(response.body).toBe(ERROR_MESSAGE.INTERNAL_SERVER_ERROR);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When price is provided as string', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.priceAsString);
      examples.invalidBookings.priceAsString.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created', req({ bugs: ['BUG-BOOKING-003'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(typeof response.body.bookingid).toBe('number');
    });
  });

  context('RestfulBooker.Booking.Create.POST: When deposit is provided as string', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.depositAsString);
      examples.invalidBookings.depositAsString.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created', req({ bugs: ['BUG-BOOKING-003'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(typeof response.body.bookingid).toBe('number');
    });
  });

  context('RestfulBooker.Booking.Create.POST: When firstname is provided as number', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.firstnameAsNumber);
    });
    it('RestfulBooker.Booking.Create.POST: Then return 500 status code and Internal Server Error', req({ bugs: ['BUG-BOOKING-003'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
      expect(response.body).toBe(ERROR_MESSAGE.INTERNAL_SERVER_ERROR);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When lastname is provided as boolean', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.lastnameAsBoolean);
    });
    it('RestfulBooker.Booking.Create.POST: Then return 500 status code and Internal Server Error', req({ bugs: ['BUG-BOOKING-003'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
      expect(response.body).toBe(ERROR_MESSAGE.INTERNAL_SERVER_ERROR);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When negative price is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.negativePrice);
      examples.invalidBookings.negativePrice.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created with negative price', req({ bugs: ['BUG-BOOKING-004'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.totalprice).toBe(examples.invalidBookings.negativePrice.totalprice);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When zero price is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.zeroPrice);
      examples.validBookings.zeroPrice.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code as valid for promotional bookings', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.totalprice).toBe(PRICE.ZERO);
      expect(response.body.booking).toStrictEqual(examples.expectedBookings.zeroPrice);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When invalid date format is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.invalidDateFormat);
      examples.invalidBookings.invalidDateFormat.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created', req({ bugs: ['BUG-BOOKING-009'], note: 'The stored dates are not checked: the API corrupts or swaps them depending on the day of the month.' }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(typeof response.body.bookingid).toBe('number');
    });
  });

  context('RestfulBooker.Booking.Create.POST: When checkout date is before checkin date', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.checkoutBeforeCheckin);
      examples.invalidBookings.checkoutBeforeCheckin.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code due to missing date logic validation', req({ bugs: ['BUG-BOOKING-005'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.booking.bookingdates).toStrictEqual(examples.invalidBookings.checkoutBeforeCheckin.bookingdates);
    });
  });

  context('RestfulBooker.Booking.Create.POST: When empty string value is provided for a text field', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__createBooking__POST(apiRequest, examples.createRequests.emptyStringField);
      examples.invalidBookings.emptyStringField.data.bookingId = response.body.bookingid;
    });
    it('RestfulBooker.Booking.Create.POST: Then return 200 status code and booking is created with empty field', req({ bugs: ['BUG-BOOKING-006'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(examples.invalidBookings.emptyStringField.expectedValues).toContain(response.body.booking[examples.invalidBookings.emptyStringField.name]);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When all booking IDs are requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingIds__GET(apiRequest, examples.listRequests.all);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and array of booking IDs', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.map(({ bookingid }) => bookingid)).toContain(examples.validBookings.withAllFields.bookingId);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When booking IDs filtered by firstname are requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingIds__GET(apiRequest, examples.listRequests.byFirstname);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and results filtered by firstname include created booking', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.map(({ bookingid }) => bookingid)).toContain(examples.validBookings.withAllFields.bookingId);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When booking IDs filtered by lastname are requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingIds__GET(apiRequest, examples.listRequests.byLastname);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and results filtered by lastname include created booking', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.map(({ bookingid }) => bookingid)).toContain(examples.validBookings.withAllFields.bookingId);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When booking IDs filtered by full name are requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingIds__GET(apiRequest, examples.listRequests.byFullName);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and results filtered by full name include created booking', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body.map(({ bookingid }) => bookingid)).toContain(examples.validBookings.withAllFields.bookingId);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When booking IDs filtered by dates are requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingIds__GET(apiRequest, examples.listRequests.byDateRange);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and array response', req({ note: 'Date filtering on this API is unreliable; only response shape is asserted.' }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When booking IDs filtered by non-existing name are requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingIds__GET(apiRequest, examples.listRequests.byNonExistingName);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and empty array', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual([]);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When existing booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.withAllFields);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and complete booking details', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.withAllFields);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When non-existing booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.nonExistingId);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 404 status code and Not Found message', () => {
      expect(response.status).toBe(HTTP_STATUS.NOT_FOUND);
      expect(response.body).toBe(ERROR_MESSAGE.NOT_FOUND);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When string booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.stringId);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 404 status code and Not Found message', req({ bugs: ['BUG-BOOKING-011'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.NOT_FOUND);
      expect(response.body).toBe(ERROR_MESSAGE.NOT_FOUND);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When negative booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.negativeId);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 404 status code and Not Found message', req({ bugs: ['BUG-BOOKING-011'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.NOT_FOUND);
      expect(response.body).toBe(ERROR_MESSAGE.NOT_FOUND);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When zero booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.zeroId);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 404 status code and Not Found message', req({ bugs: ['BUG-BOOKING-011'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.NOT_FOUND);
      expect(response.body).toBe(ERROR_MESSAGE.NOT_FOUND);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When special character booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.specialId);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 404 status code and Not Found message', req({ bugs: ['BUG-BOOKING-011'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.NOT_FOUND);
      expect(response.body).toBe(ERROR_MESSAGE.NOT_FOUND);
    });
  });

  context('RestfulBooker.Booking.Retrieve.GET: When float booking ID is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.floatId);
    });
    it('RestfulBooker.Booking.Retrieve.GET: Then return 200 status code and the booking of the truncated ID', req({ bugs: ['BUG-BOOKING-011'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.withAllFields);
    });
  });

  context('RestfulBooker.Booking.Update.PUT: When valid full update is provided with authentication', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__updateBooking__PUT(apiRequest, examples.updateRequests.full);
    });
    it('RestfulBooker.Booking.Update.PUT: Then return 200 status code and all fields are updated', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.afterFullUpdate);
    });
  });

  context('RestfulBooker.Booking.Update.PUT: When update is attempted with invalid token', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__updateBooking__PUT(apiRequest, examples.updateRequests.withInvalidToken);
    });
    it('RestfulBooker.Booking.Update.PUT: Then return 403 status code and Forbidden message', () => {
      expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
      expect(response.body).toBe(ERROR_MESSAGE.FORBIDDEN);
    });
  });

  context('RestfulBooker.Booking.Update.PUT: When update for non-existing booking ID is attempted', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__updateBooking__PUT(apiRequest, examples.updateRequests.nonExistingId);
    });
    it('RestfulBooker.Booking.Update.PUT: Then return 405 status code and Method Not Allowed message', req({ bugs: ['BUG-BOOKING-007'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.METHOD_NOT_ALLOWED);
      expect(response.body).toBe(ERROR_MESSAGE.METHOD_NOT_ALLOWED);
    });
  });

  context('RestfulBooker.Booking.PartialUpdate.PATCH: When single field is partially updated', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__partialUpdateBooking__PATCH(apiRequest, examples.partialUpdateRequests.singleField);
    });
    it('RestfulBooker.Booking.PartialUpdate.PATCH: Then only specified field changes and others remain unchanged', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.afterSingleFieldUpdate);
    });
  });

  context('RestfulBooker.Booking.PartialUpdate.PATCH: When only checkin date is updated', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__partialUpdateBooking__PATCH(apiRequest, examples.partialUpdateRequests.checkinOnly);
    });
    it('RestfulBooker.Booking.PartialUpdate.PATCH: Then checkin changes and checkout is preserved using workaround', req({ bugs: ['BUG-BOOKING-010'], note: 'Workaround: send both dates in PATCH to avoid checkout corruption.' }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.afterCheckinUpdate);
    });
  });

  context('RestfulBooker.Booking.PartialUpdate.PATCH: When only checkout date is updated', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__partialUpdateBooking__PATCH(apiRequest, examples.partialUpdateRequests.checkoutOnly);
    });
    it('RestfulBooker.Booking.PartialUpdate.PATCH: Then checkout changes and checkin is preserved using workaround', req({ bugs: ['BUG-BOOKING-010'], note: 'Workaround: send both dates in PATCH to avoid checkin corruption.' }), () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.afterCheckoutUpdate);
    });
  });

  context('RestfulBooker.Booking.PartialUpdate.PATCH: When multiple fields are partially updated', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__partialUpdateBooking__PATCH(apiRequest, examples.partialUpdateRequests.multipleFields);
    });
    it('RestfulBooker.Booking.PartialUpdate.PATCH: Then all specified fields change and others remain unchanged', () => {
      expect(response.status).toBe(HTTP_STATUS.OK);
      expect(response.body).toStrictEqual(examples.expectedBookings.afterMultipleFieldsUpdate);
    });
  });

  context('RestfulBooker.Booking.PartialUpdate.PATCH: When partial update is attempted with invalid token', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__partialUpdateBooking__PATCH(apiRequest, examples.partialUpdateRequests.withInvalidToken);
    });
    it('RestfulBooker.Booking.PartialUpdate.PATCH: Then return 403 status code and Forbidden message', () => {
      expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
      expect(response.body).toBe(ERROR_MESSAGE.FORBIDDEN);
    });
  });

  context('RestfulBooker.Booking.PartialUpdate.PATCH: When partial update for non-existing ID is attempted', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__partialUpdateBooking__PATCH(apiRequest, examples.partialUpdateRequests.nonExistingId);
    });
    it('RestfulBooker.Booking.PartialUpdate.PATCH: Then return 405 status code and Method Not Allowed message', req({ bugs: ['BUG-BOOKING-007'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.METHOD_NOT_ALLOWED);
      expect(response.body).toBe(ERROR_MESSAGE.METHOD_NOT_ALLOWED);
    });
  });

  context('RestfulBooker.Booking.Delete.DELETE: When valid booking ID is deleted with authentication', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__deleteBooking__DELETE(apiRequest, examples.deleteRequests.withAllFields);
    });
    it('RestfulBooker.Booking.Delete.DELETE: Then return 201 status code', req({ bugs: ['BUG-BOOKING-008'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.CREATED);
    });
  });

  context('RestfulBooker.Booking.Delete.DELETE: When deleted booking is requested', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__getBookingById__GET(apiRequest, examples.retrieveRequests.deletedBooking);
    });
    it('RestfulBooker.Booking.Delete.DELETE: Then return 404 status code and Not Found message', () => {
      expect(response.status).toBe(HTTP_STATUS.NOT_FOUND);
      expect(response.body).toBe(ERROR_MESSAGE.NOT_FOUND);
    });
  });

  context('RestfulBooker.Booking.Delete.DELETE: When delete is attempted with invalid token', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__deleteBooking__DELETE(apiRequest, examples.deleteRequests.withInvalidToken);
    });
    it('RestfulBooker.Booking.Delete.DELETE: Then return 403 status code and Forbidden message', () => {
      expect(response.status).toBe(HTTP_STATUS.FORBIDDEN);
      expect(response.body).toBe(ERROR_MESSAGE.FORBIDDEN);
    });
  });

  context('RestfulBooker.Booking.Delete.DELETE: When non-existing booking ID is provided', () => {
    let response;

    before(async ({ apiRequest }) => {
      response = await restfulBooker__deleteBooking__DELETE(apiRequest, examples.deleteRequests.nonExistingId);
    });
    it('RestfulBooker.Booking.Delete.DELETE: Then return 405 status code and Method Not Allowed message', req({ bugs: ['BUG-BOOKING-007'] }), () => {
      expect(response.status).toBe(HTTP_STATUS.METHOD_NOT_ALLOWED);
      expect(response.body).toBe(ERROR_MESSAGE.METHOD_NOT_ALLOWED);
    });
  });
});
