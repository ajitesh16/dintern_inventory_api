const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const app = require('../src/app');
let repl;
let productId;

before(async () => {
  repl = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(repl.getUri());
});
after(async () => {
  await mongoose.disconnect();
  if (repl) await repl.stop();
});

test('creates products and initial inventory', async () => {
  const res = await request(app).post('/api/products').send({ name: 'Test Keyboard', sku: 'KEY-001', category: 'Accessories', price: 1200, quantity: 5 });
  assert.equal(res.status, 201);
  assert.equal(res.body.inventory.quantity, 5);
  productId = res.body.product._id;
});

test('supports product search and pagination', async () => {
  const res = await request(app).get('/api/products?search=Keyboard&page=1&limit=5');
  assert.equal(res.status, 200);
  assert.equal(res.body.products.length, 1);
  assert.equal(res.body.pagination.total, 1);
});

test('rejects negative initial stock', async () => {
  const res = await request(app).post('/api/products').send({ name: 'Bad Stock', sku: 'BAD-001', price: 10, quantity: -1 });
  assert.equal(res.status, 400);
});

test('prevents inventory adjustment below zero', async () => {
  const res = await request(app).patch(`/api/inventory/${productId}/adjust`).send({ quantityChange: -6 });
  assert.equal(res.status, 409);
});

test('creates an order and decrements stock', async () => {
  const res = await request(app).post('/api/orders').send({ customerName: 'Test Customer', customerEmail: 'test@example.com', items: [{ productId, quantity: 1 }] });
  assert.equal(res.status, 201);
  assert.equal(res.body.order.totalAmount, 1200);
  const inventory = await request(app).get('/api/inventory');
  assert.equal(inventory.body.inventory.find(x => String(x.product._id) === productId).quantity, 4);
});

test('concurrent orders cannot oversell limited stock', async () => {
  const p = await request(app).post('/api/products').send({ name: 'Limited Item', sku: 'LIMIT-001', price: 50, quantity: 1 });
  assert.equal(p.status, 201);
  const id = p.body.product._id;
  const payload = { customerName: 'Concurrent Buyer', customerEmail: 'buyer@example.com', items: [{ productId: id, quantity: 1 }] };
  const results = await Promise.all([request(app).post('/api/orders').send(payload), request(app).post('/api/orders').send(payload)]);
  assert.equal(results.filter(r => r.status === 201).length, 1);
  assert.equal(results.filter(r => r.status === 409).length, 1);
  const finalInventory = await mongoose.model('Inventory').findOne({ product: id });
  assert.equal(finalInventory.quantity, 0);
  assert.ok(finalInventory.quantity >= 0);
});
