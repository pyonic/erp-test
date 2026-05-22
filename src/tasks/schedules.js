const cron = require('node-cron');
const moment = require('moment');

const { database } = require('../database');
const { DB_TABLES, TOKENS_REMOVAL_PERIOD, JWT_LIFETIME } = require('../constants');

// Clean up old blocked tokens
cron.schedule(`*/${TOKENS_REMOVAL_PERIOD} * * * *`, async () => {
    try {
        const cutoff = moment().subtract(moment.duration(JWT_LIFETIME)).format('YYYY-MM-DD HH:mm:ss');
        await database(DB_TABLES.BLOCKED_TOKENS).where('created_at', '<=', cutoff).del();
        console.log(`Old blocked tokens removed up to ${cutoff}`);
    } catch (err) {
        console.error('Error during cron task ', err);
    }
});