import { deepStrictEqual, strictEqual } from "node:assert";

// One point per group. The build harness assigns group 1 before calling this.
const checks = ["battery", "screen", "functionality", "locks", "repairs_accessories"];
function phone(n, amount, health = 90) {
  const listing_id = "00000000-0000-4000-8000-00000000000" + n;
  return {
    listing_id, availability: "available", passport_error: false,
    listing: { listing_id, title: "Phone", market_code: "FR", condition: "GOOD", price: { amount, currency: "EUR" } },
    passport: {
      listing_id, model: "Phone", battery_health_percent: health, revision: 1, questions: [],
      updated_at: "2026-10-22T17:00:00Z",
      checks: checks.map(id => ({ id, answer: "ok", notes: "", status: "declared", photos: [] }))
    }
  };
}
const pair = () => [phone(2, 205, 72), phone(1, 150, 88)];
function freeze(x) {
  if (x && typeof x === "object") {
    Object.freeze(x);
    Object.values(x).forEach(freeze);
  }
  return x;
}
export function probe(comparisonGaps) {
  const priorities = ["budget", "battery", "condition"];
  function check(items, priority, status, distances = []) {
    const expected = { status, gaps: distances.map((gap, i) => ({ listing_id: items[i].listing_id, gap })) };
    const actual = comparisonGaps(items, priority);
    deepStrictEqual(actual, expected);
  }
  function blocked(items, status) {
    for (const p of priorities) check(items, p, status);
  }
  const tests = [
    () => {
      const items = [...pair(), phone(3, 0)];
      items[0].passport = null;
      items[2].passport_error = true;
      check(items, "budget", "ranked", [205, 150, 0]);
    },
    () => {
      const items = [phone(3, 0, 0), phone(2, 10, 100), phone(1, 1, 81)];
      items[0].passport.checks[0].answer = "issue";
      check(items, "battery", "ranked", [100, 0, 19]);
    },
    () => {
      const items = pair();
      Object.assign(items[0].passport.checks[0], { answer: "not_applicable", notes: "unavailable on this device" });
      items[0].passport.battery_health_percent = null;
      for (const c of items[1].passport.checks.slice(1, 4)) c.answer = "issue";
      check(items, "condition", "ranked", [0, 3]);
    },
    () => {
      const items = [phone(3, 16), phone(1, 60), phone(2, 16)];
      items[2].passport.checks[1].photos.push({ photo_id: "1", url: "/photo", created_at: "2026-10-22T17:00:00Z" });
      check(items, "budget", "tie", [0, 44, 0]);
      for (const p of ["battery", "condition"]) check(items, p, "tie", [0, 0, 0]);
    },
    () => {
      const items = pair();
      items[0].listing.price.currency = "GBP";
      blocked(items, "different_currencies");
      items[1].listing.price.currency = "eur";
      blocked(items, "incomplete");
    },
    () => {
      for (const availability of ["unavailable", "error", "unsupported"]) {
        const items = pair();
        items[1].availability = availability;
        blocked(items, "unavailable");
      }
      const items = pair();
      items[0].listing.listing_id = items[1].listing_id;
      blocked(items, "unavailable");
    },
    () => {
      for (const amount of [-1, null, NaN, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
        check([phone(1, amount), phone(2, 10)], "budget", "incomplete");
      }
      for (const health of [null, 101, -5, "12", NaN]) {
        check([phone(1, 40, health), phone(2, 10)], "battery", "incomplete");
      }
      const items = pair();
      items[0].passport.checks[3].answer = "unknown";
      check(items, "condition", "incomplete");
      items[0].passport.checks[3] = items[0].passport.checks[0];
      check(items, "condition", "incomplete");
      check(items, "battery", "incomplete");
    },
    () => {
      const [a, b] = pair();
      for (const items of [[], [a], [b, a, b], [a, b, phone(3, 1), phone(4, 2)]]) {
        blocked(items, "needs_selection");
      }
    },
    () => {
      const items = freeze(pair());
      const initial = JSON.stringify(items);
      check(items, "budget", "ranked", [55, 0]);
      check(items, "battery", "ranked", [16, 0]);
      check(items, "condition", "tie", [0, 0]);
      check(items, "budget", "ranked", [55, 0]);
      strictEqual(JSON.stringify(items), initial);
    }
  ];
  return tests.map(test => {
    try {
      test();
      return true;
    } catch (error) {
      return error.message;
    }
  });
}
