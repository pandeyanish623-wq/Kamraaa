const { v4: uuidv4 } = require('uuid');

const generateIdempotencyKey = (prefix = '') => `${prefix}${uuidv4()}`;

module.exports = { generateIdempotencyKey };
