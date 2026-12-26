import { STATUS_CODES } from 'node:http';

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Invalid JSON body'
    });
  }

  const code = err.status ?? err.statusCode;

  const status = Number.isInteger(code) && code >= 400 && code <= 599
    ? code
    : 500;

  if (status >= 500) {
    console.error(err);
  }

  res.status(status).json({
    message: STATUS_CODES[status] || 'Request failed'
  });
}