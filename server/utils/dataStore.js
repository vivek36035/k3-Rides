const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const models = require('../models');
const { getDBStatus } = require('../config/db');
const { getInitialSeed } = require('../data/seedData');

const LOCAL_DB_PATH = path.join(__dirname, '..', 'data', 'local-db.json');

let memoryStore = null;

function ensureLocalStore() {
  if (memoryStore) return memoryStore;
  if (fs.existsSync(LOCAL_DB_PATH)) {
    try {
      memoryStore = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf8'));
      return memoryStore;
    } catch {
      console.warn('[Store] Corrupted local-db.json, recreating from seed.');
    }
  }
  memoryStore = getInitialSeed();
  persistLocalStore();
  return memoryStore;
}

function persistLocalStore() {
  fs.mkdirSync(path.dirname(LOCAL_DB_PATH), { recursive: true });
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(memoryStore, null, 2), 'utf8');
}

function genId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

function useMongo() {
  return getDBStatus().connected;
}

async function seedMongoIfEmpty() {
  if (!useMongo()) {
    ensureLocalStore();
    return;
  }
  const userCount = await models.User.countDocuments();
  if (userCount > 0) return;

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
  console.log('[DB] Seeded MongoDB with initial K3 Rides dataset.');
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

function makeRepo(collectionName, model, prefix) {
  return {
    async findAll(filterFn) {
      if (useMongo()) {
        const docs = await model.find().sort({ createdAt: -1 }).lean();
        return filterFn ? docs.filter(filterFn) : docs;
      }
      const store = ensureLocalStore();
      const items = sortByCreatedDesc(store[collectionName] || []);
      return filterFn ? items.filter(filterFn) : items;
    },

    async findById(id) {
      if (useMongo()) {
        return model.findById(id).lean().catch(() => null);
      }
      const store = ensureLocalStore();
      return (store[collectionName] || []).find((x) => String(x._id) === String(id)) || null;
    },

    async findOne(predicateFn, mongoQuery) {
      if (useMongo()) {
        return model.findOne(mongoQuery).lean();
      }
      const store = ensureLocalStore();
      return (store[collectionName] || []).find(predicateFn) || null;
    },

    async create(data) {
      if (useMongo()) {
        const created = await model.create(data);
        return created.toObject();
      }
      const store = ensureLocalStore();
      const item = {
        _id: genId(prefix),
        ...data,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      if (!store[collectionName]) store[collectionName] = [];
      store[collectionName].unshift(item);
      persistLocalStore();
      return item;
    },

    async updateById(id, updates) {
      if (useMongo()) {
        return model.findByIdAndUpdate(id, { $set: updates }, { new: true }).lean();
      }
      const store = ensureLocalStore();
      const list = store[collectionName] || [];
      const idx = list.findIndex((x) => String(x._id) === String(id));
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
      persistLocalStore();
      return list[idx];
    },

    async deleteById(id) {
      if (useMongo()) {
        return model.findByIdAndDelete(id).lean();
      }
      const store = ensureLocalStore();
      const list = store[collectionName] || [];
      const idx = list.findIndex((x) => String(x._id) === String(id));
      if (idx === -1) return null;
      const [removed] = list.splice(idx, 1);
      persistLocalStore();
      return removed;
    },
  };
}

const repos = {
  users: makeRepo('users', models.User, 'usr'),
  drivers: makeRepo('drivers', models.Driver, 'drv'),
  customers: makeRepo('customers', models.Customer, 'cust'),
  vehicles: makeRepo('vehicles', models.Vehicle, 'veh'),
  trips: makeRepo('trips', models.Trip, 'trp'),
  banners: makeRepo('banners', models.Banner, 'ban'),
  subscriptions: makeRepo('subscriptions', models.Subscription, 'sub'),
  walletTransactions: makeRepo('walletTransactions', models.WalletTransaction, 'txn'),
  settings: makeRepo('settings', models.Setting, 'set'),
  otpTokens: makeRepo('otpTokens', models.OtpToken, 'otp'),
};

async function getGlobalSettings() {
  const existing = await repos.settings.findOne((s) => s.key === 'global', { key: 'global' });
  if (existing) return existing;
  return repos.settings.create({
    key: 'global',
    companyName: 'K3 Transport Co.',
    brandName: 'K3 RIDES',
    tagline: 'We Drive Your Business',
    globalCommissionRate: 2,
    adminWalletBalance: 1.5,
    pendingK3Dues: 10,
    feesCollectedTotal: 1691,
    subscriptionRevenueTotal: 499,
  });
}

async function updateGlobalSettings(updates) {
  const current = await getGlobalSettings();
  return repos.settings.updateById(current._id, updates);
}

module.exports = {
  repos,
  seedMongoIfEmpty,
  getGlobalSettings,
  updateGlobalSettings,
};
