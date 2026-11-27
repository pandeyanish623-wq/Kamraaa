const getPaginationOptions = (query) => {
  const page = Math.max(1, parseInt(String(query.page || '1'), 10));
  const limit = Math.min(50, Math.max(1, parseInt(String(query.limit || '20'), 10)));
  return { page, limit };
};

const getPaginationMeta = (total, options) => ({
  page: options.page,
  limit: options.limit,
  total,
  totalPages: Math.ceil(total / options.limit),
});

module.exports = { getPaginationOptions, getPaginationMeta };
