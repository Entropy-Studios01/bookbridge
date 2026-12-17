import assert from 'node:assert/strict';
import test from 'node:test';
import {
  API_BASE_URL,
  ApiClientError,
  bookbridgeApi,
  resolveMediaUrl,
} from '../src/lib/api-client.ts';
import { BOOK_CATEGORIES } from '../src/lib/categories.ts';

test('BOOK_CATEGORIES defines unique category slugs and non-empty filters', () => {
  assert.ok(BOOK_CATEGORIES.length >= 6);
  const slugs = new Set(BOOK_CATEGORIES.map((item) => item.slug));
  assert.equal(slugs.size, BOOK_CATEGORIES.length);
  for (const category of BOOK_CATEGORIES) {
    assert.ok(category.title.length > 0);
    assert.ok(category.subjectFilter.length > 0);
  }
});

test('resolveMediaUrl handles null, absolute URLs, and relative upload paths', () => {
  assert.equal(resolveMediaUrl(null), null);
  assert.equal(resolveMediaUrl(undefined), null);
  assert.equal(resolveMediaUrl('https://cdn.example.com/a.jpg'), 'https://cdn.example.com/a.jpg');
  assert.equal(resolveMediaUrl('/uploads/book.jpg'), 'http://localhost:4000/uploads/book.jpg');
  assert.equal(resolveMediaUrl('uploads/book.jpg'), 'http://localhost:4000/uploads/book.jpg');
});

test('bookbridgeApi.discoverListings serializes query parameters and collegeId', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  globalThis.fetch = async (input) => {
    capturedUrl = String(input);
    return new Response(
      JSON.stringify({ items: [], total: 0, page: 1, limit: 12 }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  try {
    await bookbridgeApi.discoverListings({
      q: 'Algorithms',
      listingType: 'SALE',
      collegeId: 'college-123',
      sort: 'price_asc',
      limit: 12,
    });
    assert.ok(capturedUrl.startsWith(`${API_BASE_URL}/listings?`));
    const parsed = new URL(capturedUrl);
    assert.equal(parsed.searchParams.get('q'), 'Algorithms');
    assert.equal(parsed.searchParams.get('listingType'), 'SALE');
    assert.equal(parsed.searchParams.get('collegeId'), 'college-123');
    assert.equal(parsed.searchParams.get('sort'), 'price_asc');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('bookbridgeApi.lookupBookByIsbn encodes ISBN and parses lookup source', async () => {
  const originalFetch = globalThis.fetch;
  let capturedUrl = '';
  globalThis.fetch = async (input) => {
    capturedUrl = String(input);
    return new Response(
      JSON.stringify({
        isbn: '9780262046305',
        source: 'LOCAL_CATALOG',
        title: 'Introduction to Algorithms',
        author: 'Cormen',
        publisher: 'MIT Press',
        edition: '4th',
        language: 'English',
        subject: 'Computer Science',
        publicationYear: 2022,
        bookId: 'book-1',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  try {
    const res = await bookbridgeApi.lookupBookByIsbn('978-0262046305');
    assert.equal(capturedUrl, `${API_BASE_URL}/books/isbn/978-0262046305`);
    assert.equal(res.source, 'LOCAL_CATALOG');
    assert.equal(res.title, 'Introduction to Algorithms');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('bookbridgeApi.suggestListingMetadata posts title and condition payload', async () => {
  const originalFetch = globalThis.fetch;
  let capturedMethod = '';
  let capturedBody = '';
  globalThis.fetch = async (_input, init) => {
    capturedMethod = init?.method ?? 'GET';
    capturedBody = String(init?.body ?? '');
    return new Response(
      JSON.stringify({
        suggestedSubject: 'Computer Science',
        suggestedCourseOrExam: 'B.Tech CSE / GATE CS',
        suggestedPriceRangeInr: { min: 400, median: 550, max: 700, sampleSize: 3 },
        conditionChecklist: ['Minor shelf wear on edges only'],
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } },
    );
  };

  try {
    const res = await bookbridgeApi.suggestListingMetadata({
      title: 'Introduction to Algorithms',
      condition: 'VERY_GOOD',
    });
    assert.equal(capturedMethod, 'POST');
    assert.match(capturedBody, /Introduction to Algorithms/);
    assert.equal(res.suggestedSubject, 'Computer Science');
    assert.equal(res.suggestedPriceRangeInr?.median, 550);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('bookbridgeApi surfaces API error messages via ApiClientError', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ message: ['Listing price is required'], statusCode: 400 }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );

  try {
    await assert.rejects(
      () => bookbridgeApi.getMyDashboard(),
      (err) => {
        assert.ok(err instanceof ApiClientError);
        assert.equal(err.statusCode, 400);
        assert.match(err.message, /Listing price is required/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
