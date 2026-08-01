export function notFound(req, res) {
  res.status(404).json({ error: { code: 'ROUTE_NOT_FOUND', message: `Route not found: ${req.method} ${req.path}` } });
}

//Single error wrapper: everything thrown with `httpError()` ends up here.
export function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'MALFORMED_JSON', message: 'The request body is not valid JSON.' } });
  }

  const status = err.status ?? 500;
  if (status === 500) console.error(err);

  return res.status(status).json({
    error: { code: err.code ?? 'INTERNAL_ERROR', message: err.message || 'Internal server error.' },
  });
}
