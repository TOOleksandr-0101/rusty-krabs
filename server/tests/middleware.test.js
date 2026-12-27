import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import logger from '../src/middleware/logger.js';
import validateID from '../src/middleware/validateID.js';
import notFound from '../src/middleware/notFound.js';
import errorHandler from '../src/middleware/errorHandler.js';

// Record both ways to finish a middleware step so double responses are visible.
function runMiddleware(middleware, req = {}, headersSent = false) {
  const actions = [];
  const res = {
    headersSent,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      actions.push({ status: this.statusCode, body });
    },
  };
  middleware(req, res, error => actions.push({ next: error }));
  return actions;
}

test('logger waits for finish and logs the final status, original URL and elapsed time', t => {
  const lines = [];
  t.mock.method(console, 'log', line => lines.push(line));
  const res = new EventEmitter();
  let nextCalls = 0;
  logger({ method: 'GET', originalUrl: '/api/burgers?search=kelp' }, res, () => nextCalls++);
  assert.equal(nextCalls, 1);
  assert.deepEqual(lines, []);
  res.statusCode = 200;
  res.emit('finish');
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^GET \/api\/burgers\?search=kelp 200 \d+\.\d{2} ms$/);
});

test('validateID sets a numeric burgerID and continues exactly once', () => {
  const req = { params: { id: '24' } };
  assert.deepEqual(runMiddleware(validateID, req), [{ next: undefined }]);
  assert.equal(req.burgerID, 24);
});

test('validateID sends one 400 without calling next for invalid IDs', () => {
  for (const id of [undefined, '', '0', '-1', 'abc', '3.5', 'Infinity', '9007199254740992']) {
    const req = { params: { id } };
    assert.deepEqual(runMiddleware(validateID, req), [
      { status: 400, body: { message: 'Invalid ID' } },
    ]);
    assert.equal(req.burgerID, undefined);
  }
});

test('notFound sends exactly one JSON response', () => {
  assert.deepEqual(runMiddleware(notFound), [
    { status: 404, body: { message: 'Not Found' } },
  ]);
});

test('unexpected errors are logged but expose neither details nor a stack trace', t => {
  const logged = [];
  t.mock.method(console, 'error', error => logged.push(error));
  const error = new Error('private server detail');
  assert.deepEqual(runMiddleware(errorHandler.bind(null, error)), [
    { status: 500, body: { message: 'Internal Server Error' } },
  ]);
  assert.deepEqual(logged, [error]);
});

test('errorHandler preserves HTTP errors and hides internal messages', () => {
  for (const error of [{ status: 409 }, { statusCode: 409 }]) {
    error.message = 'private conflict details';
    assert.deepEqual(runMiddleware(errorHandler.bind(null, error)), [
      { status: 409, body: { message: 'Conflict' } },
    ]);
  }
});

test('errorHandler delegates after headers have been sent without another response', () => {
  const error = new Error('response already started');
  assert.deepEqual(runMiddleware(errorHandler.bind(null, error), {}, true), [{ next: error }]);
});
