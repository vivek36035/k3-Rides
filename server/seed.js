const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { connectDB, getDBStatus } = require('./config/db');
const { seedMongoIfEmpty } = require('./utils/dataStore');
const models = require('./models');
const { getInitialSeed } = require('./data/seedData');

async function runSeed() {
  const connected = await connectDB();
  if (!connected) {
    console.log('[Seed] MongoDB not reachable. Initializing local-db.json instead.');
    await seedMongoIfEmpty();
    process.exit(0);
  }
  const force = process.argv.includes('--force');
  if (force) {
    await Promise.all(Object.values(models).map((m) => m.deleteMany({})));
    const seed = getInitialSeed();
    const stripId = (arr) => arr.map(({ _id, ...rest }) => rest);
    await models.User.insertMany(stripId(seed.users));
    await models.Driver.insertMany(stripId(seed.drivers));
    await models.Customer.insertMany(stripId(seed.customers));
    await models.Vehicle.insertMany(stripId(seed.vehicles));
    await models.Trip.insertMany(stripId(seed.trips));
    await models.Banner.insertMany(stripId(seed.banners));
    await models.Subscription.insertMany(stripId(seed.subscriptions));
    await models.WalletTransaction.insertMany(stripId(seed.walletTransactions));
    await models.Setting.insertMany(stripId(seed.settings));
    console.log('[Seed] Force re-seeded MongoDB database.');
  } else {
    await seedMongoIfEmpty();
    console.log(`[Seed] Complete (${getDBStatus().mode}).`);
  }
  process.exit(0);
}

runSeed();
