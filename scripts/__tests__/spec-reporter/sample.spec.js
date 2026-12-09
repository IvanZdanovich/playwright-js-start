// Fixture for scripts/__tests__/spec-reporter.test.js, run through its own playwright.config.js.
const { test, expect } = require('@playwright/test');

test.describe('Cart: Given a cart', () => {
  test.describe.configure({ mode: 'serial' });

  test.describe('Cart.R: When it opens', () => {
    test('Cart.R: Then the title shows', () => {
      expect(1).toBe(1);
    });
    test.skip('Cart.R: Then a later check', () => {});
    test('Cart.R: Then the total is right', () => {
      expect(2).toBe(3);
    });
    test('Cart.R: Then the badge shows', () => {
      expect(1).toBe(1);
    });
  });

  test.describe('Cart.R: When it closes', () => {
    test('Cart.R: Then it is empty', () => {
      expect(0).toBe(0);
    });
  });
});
