# Inventory and Order Management API

A RESTful backend application for managing products, tracking inventory, and processing customer orders. Developed using **Node.js, Express.js, MongoDB, and Mongoose**, this project demonstrates backend development concepts such as REST API design, database modeling, pagination, atomic stock updates, transactions, and concurrency control.

**Project:** DInterns Backend Internship – Task 03  
**Repository:** [dintern_inventory_api](https://github.com/ajitesh16/dintern_inventory_api)

---

## Key Features

- **Product Management:** Create products and retrieve individual product details.
- **Product Search:** Search products using keywords and filter by category.
- **Pagination:** Retrieve products and orders through paginated API responses.
- **Inventory Management:** Maintain stock quantities and reserved stock for products.
- **Stock Adjustment:** Increase or decrease inventory while preventing negative stock.
- **Order Management:** Create customer orders and retrieve order information.
- **Automatic Price Calculation:** Calculate order totals using product prices stored in the database.
- **Transaction-Based Processing:** Ensure order creation and inventory deductions succeed or fail together.
- **Concurrency Control:** Prevent multiple simultaneous orders from overselling available inventory.
- **Error Handling:** Handle invalid requests, missing resources, duplicate products, and insufficient stock.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime environment |
| Express.js | Backend REST API framework |
| MongoDB | NoSQL database |
| Mongoose | MongoDB object modeling |
| MongoDB Transactions | Consistent order and inventory operations |
| Supertest | API endpoint testing |
| Node.js Test Runner | Automated test execution |
| MongoDB Memory Server | Isolated database environment for testing |
| Nodemon | Automatic server restart during development |

---

## Project Architecture

The application follows a modular backend architecture that separates routes, controllers, models, configuration, and middleware.

- **Routes:** Define API endpoints and map them to controllers.
- **Controllers:** Handle incoming requests, business logic, and responses.
- **Models:** Define the database structure using Mongoose schemas.
- **Configuration:** Establish the MongoDB database connection.
- **Middleware:** Handle errors and common request-processing tasks.

---

## Getting Started

### Prerequisites

Make sure the following are installed:

- Node.js 18 or later
- npm
- MongoDB Atlas or a MongoDB replica-set deployment

**Important:** This application uses MongoDB transactions for order processing. Transactions require MongoDB replica-set support. MongoDB Atlas is suitable; a standalone local MongoDB server does not support the required multi-document transactions.

### 1. Clone the Repository

```bash
git clone https://github.com/ajitesh16/dintern_inventory_api.git
```

Navigate to the project directory:

```bash
cd dintern_inventory_api
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory.

Use the following configuration:

```env
PORT=5003
MONGODB_URI=your_mongodb_connection_string
```

Replace the MongoDB URI with your own replica-set or MongoDB Atlas connection string.

**Security Note:** Never upload your `.env` file, database credentials, or other sensitive configuration details to GitHub.

### 4. Start the Development Server

```bash
npm run dev
```

Alternatively, start the application using:

```bash
npm start
```

Once the database connection is established, the terminal should display:

```text
MongoDB connected
Inventory API running on port 5003
```

The application will be available at:

```text
http://localhost:5003
```

---

## API Documentation

### Base URL

```text
http://localhost:5003
```

### Available API Endpoints

| HTTP Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API health check |
| POST | `/api/products` | Create a new product |
| GET | `/api/products` | Retrieve and search products |
| GET | `/api/products/:id` | Retrieve a specific product |
| GET | `/api/inventory` | Retrieve inventory records |
| PATCH | `/api/inventory/:productId/adjust` | Adjust product stock |
| POST | `/api/orders` | Create a new order |
| GET | `/api/orders` | Retrieve all orders |
| GET | `/api/orders/:id` | Retrieve a specific order |

---

## API Usage and Request Examples

### 1. Create a Product

**Endpoint:** `POST /api/products`

Creates a new product along with its initial inventory record.

**Request Body:**

```json
{
  "name": "Wireless Mouse",
  "sku": "MOUSE-001",
  "description": "Ergonomic wireless mouse",
  "category": "Accessories",
  "price": 799,
  "quantity": 20
}
```

**Expected Response:** `201 Created`

The response contains the newly created product and its inventory information.

### 2. Search and Paginate Products

**Endpoint:** `GET /api/products`

Example:

```http
GET /api/products?search=wireless&category=Accessories&page=1&limit=10
```

Supported query parameters:

| Parameter | Description |
|---|---|
| `search` | Search products by name, description, or SKU |
| `category` | Filter products by category |
| `page` | Specify the page number |
| `limit` | Specify the number of records per page |

The response includes the product list and pagination information, including total records and total pages.

### 3. Retrieve Product Details

**Endpoint:** `GET /api/products/:id`

Retrieves an individual product using its MongoDB ObjectId, along with its inventory information.

### 4. Retrieve Inventory

**Endpoint:** `GET /api/inventory`

Returns inventory records associated with the products, including their stock quantities.

### 5. Adjust Inventory

**Endpoint:** `PATCH /api/inventory/:productId/adjust`

Updates the inventory quantity of a particular product.

**Request Body:**

```json
{
  "quantityChange": 5
}
```

- Positive values increase stock.
- Negative values decrease stock.
- Stock cannot be reduced below zero.

If the requested adjustment would result in negative inventory, the API returns `409 Conflict`.

### 6. Create an Order

**Endpoint:** `POST /api/orders`

Creates a customer order and automatically deducts the ordered quantities from inventory.

**Request Body:**

```json
{
  "customerName": "Aarav Mehta",
  "customerEmail": "aarav@example.com",
  "items": [
    {
      "productId": "REPLACE_WITH_PRODUCT_OBJECT_ID",
      "quantity": 2
    }
  ]
}
```

Replace the product ID with the actual ObjectId returned by the product creation endpoint.

**Expected Response:** `201 Created`

The backend:

1. Validates the customer and order details.
2. Retrieves product information and prices from the database.
3. Checks the available inventory.
4. Calculates the order total.
5. Deducts the ordered quantity from inventory.
6. Saves the order.

If sufficient stock is unavailable, the request returns `409 Conflict` without leaving partial inventory deductions or a partially created order.

### 7. Retrieve All Orders

**Endpoint:** `GET /api/orders`

Supports pagination through query parameters.

Example:

```http
GET /api/orders?page=1&limit=10
```

### 8. Retrieve a Specific Order

**Endpoint:** `GET /api/orders/:id`

Retrieves complete information about an individual order using its MongoDB ObjectId.

---

## Database Models

The application uses three primary database models.

### 1. Product Model

Stores product catalogue information.

Main fields include:

- Product name
- SKU (unique product identifier)
- Description
- Category
- Price
- Active status

### 2. Inventory Model

Maintains stock information associated with each product.

Main fields include:

- Product reference
- Total stock quantity
- Reserved stock quantity

Available stock is determined by:

```text
Available Stock = Quantity - Reserved Quantity
```

### 3. Order Model

Stores customer order information.

Main fields include:

- Unique order number
- Customer name
- Customer email
- Ordered product details
- Product quantities
- Item price snapshots
- Total order amount
- Order status

---

## Stock Management and Concurrency Control

One of the most important requirements of this project is preventing negative inventory and avoiding overselling when multiple customers place orders simultaneously.

The application uses two mechanisms:

### Atomic Inventory Updates

Inventory adjustments use conditional atomic database updates. A stock deduction is allowed only when sufficient stock is available.

This prevents an update from reducing the stock quantity below zero.

### MongoDB Transactions

Order creation uses MongoDB transactions to maintain consistency between order records and inventory records.

The transaction ensures that:

- All required stock deductions are completed together.
- The order is saved only when the required inventory operations succeed.
- If an item has insufficient stock, the transaction is rolled back.
- Multiple simultaneous orders cannot successfully consume more stock than is available.

**Concurrency Test Scenario:**

Suppose only one unit of a product remains in inventory and two customers attempt to order that unit simultaneously.

| Request | Result |
|---|---|
| Customer A | `201 Created` |
| Customer B | `409 Conflict – Insufficient Stock` |
| Final Inventory | `0` |

This behaviour is verified by the automated concurrency test.

---

## Automated Testing

The project includes an automated test suite using:

- Node.js Test Runner
- Supertest
- MongoDB Memory Server

Run the test suite using:

```bash
npm test
```

### Test Coverage

| No. | Test Scenario | Result |
|---|---|---|
| 1 | Product creation and initial inventory | PASS |
| 2 | Product search and pagination | PASS |
| 3 | Rejection of negative initial stock | PASS |
| 4 | Prevention of inventory adjustment below zero | PASS |
| 5 | Order creation and automatic stock deduction | PASS |
| 6 | Concurrent orders cannot oversell limited stock | PASS |

### Latest Test Execution

```text
✔ creates products and initial inventory
✔ supports product search and pagination
✔ rejects negative initial stock
✔ prevents inventory adjustment below zero
✔ creates an order and decrements stock
✔ concurrent orders cannot oversell limited stock

ℹ tests 6
ℹ pass 6
ℹ fail 0
```

**Test Result: 6 Passed | 0 Failed | 100% Pass Rate**

The automated concurrency test sends simultaneous order requests for the final available unit and verifies that only one order succeeds.

The test database runs using MongoDB Memory Server configured as a replica set, so the automated tests do not require an external MongoDB Atlas database.

---

## Postman API Testing

A Postman collection is included in the repository for manually testing the API endpoints.

**Collection Location:**

```text
postman/
└── DInterns_Inventory_and_Order_API.postman_collection.json
```

### How to Import the Collection

1. Open Postman.
2. Click **Import**.
3. Select the JSON collection from the `postman` directory.
4. Start the backend server.
5. Configure the base URL as `http://localhost:5003` if required.
6. Execute the API requests.

The collection covers product creation, product search, inventory retrieval, stock adjustments, order creation, order retrieval, and insufficient-stock scenarios.

---

## Project Folder Structure

```text
dintern_inventory_api/
│
├── postman/
│   └── DInterns_Inventory_and_Order_API.postman_collection.json
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │   ├── productController.js
│   │   ├── inventoryController.js
│   │   └── orderController.js
│   │
│   ├── middleware/
│   │   └── errorMiddleware.js
│   │
│   ├── models/
│   │   ├── Product.js
│   │   ├── Inventory.js
│   │   └── Order.js
│   │
│   ├── routes/
│   │   ├── productRoutes.js
│   │   ├── inventoryRoutes.js
│   │   └── orderRoutes.js
│   │
│   └── app.js
│
├── tests/
│   └── inventory.test.js
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

---

## Error Handling

The API uses appropriate HTTP status codes to communicate the result of each request.

| Status Code | Description |
|---|---|
| `200 OK` | Request completed successfully |
| `201 Created` | Product or order successfully created |
| `400 Bad Request` | Invalid request data or input |
| `404 Not Found` | Requested product or order does not exist |
| `409 Conflict` | Duplicate SKU or insufficient stock |
| `500 Internal Server Error` | Unexpected server-side error |

Error responses include a descriptive message to help identify the issue.

---

## Future Enhancements

Potential improvements for future versions include:

- JWT-based authentication and role-based authorization.
- Admin dashboard for product and inventory management.
- Order cancellation and stock restoration.
- Low-stock notifications.
- Product image uploads.
- Sales reports and inventory analytics.
- Integration with online payment gateways.

---

## Author

**Ajitesh Jain**

GitHub: [@ajitesh16](https://github.com/ajitesh16)

**Project:** DInterns Backend Internship – Task 03  
**Task:** Inventory and Order Management API

---

*Built with Node.js, Express.js, MongoDB, and Mongoose.*
