# DInterns Inventory and Order API

A RESTful backend for product catalogue, stock management and order processing built with Node.js, Express and MongoDB. It includes product search and pagination, inventory adjustments, order creation and transaction-safe stock deduction.

## Features
- Product creation and retrieval, text search, category filter and pagination.
- Dedicated inventory model with quantity and reserved stock.
- Inventory adjustments use conditional atomic updates to prevent negative stock.
- Order creation validates line items and prices from the product catalogue.
- Order creation uses MongoDB transactions: if any item lacks stock, all stock changes roll back.
- Order listing and detail retrieval with pagination.
- Automated tests include simultaneous orders competing for limited stock.

## Stack
Node.js 18+, Express 4, MongoDB, Mongoose, MongoDB transactions, Supertest, Node test runner, MongoDB Memory Server.

## Requirements
- Node.js 18 or later and npm.
- MongoDB replica set or MongoDB Atlas. **Transactions require a replica-set deployment**; MongoDB Atlas supports this. A standalone local MongoDB server does not support multi-document transactions.

## Setup
```bash
git clone https://github.com/ajitesh16/dintern_inventory_api.git
cd dintern_inventory_api
npm install
```
Create `.env` from `.env.example` and configure a replica-set MongoDB URI:
```env
PORT=5003
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/dintern_inventory_api?retryWrites=true&w=majority
```
Never commit `.env` or credentials. Start the API:
```bash
npm run dev
# or
npm start
```
Default URL: `http://localhost:5003`. Health check: `GET /`.

## Data models
- **Product**: name, unique SKU, description, category, price, active flag.
- **Inventory**: product reference, quantity and reserved count. Available stock is quantity minus reserved.
- **Order**: unique order number, customer details, immutable item snapshots, total and status.

## API reference
Base URL: `http://localhost:5003`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/products` | Create product and initial inventory |
| GET | `/api/products?search=phone&page=1&limit=10` | Search/list products |
| GET | `/api/products/:id` | Product detail and inventory |
| GET | `/api/inventory` | List stock levels |
| PATCH | `/api/inventory/:productId/adjust` | Adjust stock |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders?page=1&limit=10` | List orders |
| GET | `/api/orders/:id` | Order detail |

### Create product
`POST /api/products`
```json
{ "name": "Wireless Mouse", "sku": "MOUSE-001", "description": "Ergonomic wireless mouse", "category": "Accessories", "price": 799, "quantity": 20 }
```
Response: `201 Created` with product and inventory records. SKU must be unique. Price and quantity cannot be negative.

### Search and pagination
`GET /api/products?search=wireless&page=1&limit=10&category=Accessories`
Returns `products` and `pagination` (`page`, `limit`, `total`, `totalPages`). Search uses MongoDB text index over name, description and SKU. Limit is capped at 100.

### Adjust inventory
`PATCH /api/inventory/:productId/adjust`
```json
{ "quantityChange": 5 }
```
Use a positive integer to add stock or a negative integer to remove stock. The update filter includes a stock lower-bound condition and uses `$inc`, so concurrent adjustments cannot drive quantity below zero. Insufficient stock returns `409 Conflict`.

### Create order
`POST /api/orders`
```json
{
  "customerName": "Aarav Mehta",
  "customerEmail": "aarav@example.com",
  "items": [
    { "productId": "<PRODUCT_OBJECT_ID>", "quantity": 2 }
  ]
}
```
The server retrieves current product names and prices; clients cannot set the order price. On success, response is `201 Created` and stock is decremented. If any item is unavailable, response is `409 Conflict` and all decrements in that order are rolled back.

### Example error responses
- `400`: malformed input or invalid quantity.
- `404`: product/order not found.
- `409`: duplicate SKU or insufficient stock.
- `500`: unexpected server error.

## Concurrency and consistency
Order creation runs in a MongoDB transaction. Each inventory decrement is a conditional atomic `findOneAndUpdate` with `{ quantity: { $gte: requestedQuantity } }` and `$inc: { quantity: -requestedQuantity }`. The transaction ensures multiple product deductions and the order document commit together. If another concurrent order consumes the remaining stock first, the competing transaction cannot overdraw inventory; it fails/rolls back. Use MongoDB Atlas or another replica-set deployment.

## Tests
```bash
npm test
```
Tests use MongoDB Memory Server configured as a replica set and cover product creation/search, pagination, inventory constraints, order creation and competing simultaneous orders for limited stock. No Atlas database is used for the test suite.

## Project layout
```text
src/
  config/db.js
  controllers/ (product, inventory, order)
  middleware/errorMiddleware.js
  models/ (Product, Inventory, Order)
  routes/ (products, inventory, orders)
  app.js
tests/inventory.test.js
server.js
.env.example
README.md
```

## Important notes
- The API is an internship project starter, not a production-hardened commerce platform.
- No authentication/payment integration is included because it is not part of the stated task.
- Use HTTPS and appropriate authorization, request validation and operational monitoring before production use.
