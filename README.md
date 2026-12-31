# NeedIt
A neighbourhood item borrowing and lending platform
# NeedIt – Borrow Before Buying

### A Community-Based Item Sharing Platform

## About the Project

NeedIt is a full-stack web application that connects people who
have items to lend with people who need those items temporarily.

Many people purchase products that they only use occasionally,
such as tools, books, projectors, and other equipment. NeedIt
provides a platform where users can discover available items,
request to borrow them, and share resources within their community.

The goal is to encourage borrowing over unnecessary purchasing,
reduce resource wastage, and promote a collaborative community.

## Problem Statement

People often spend money purchasing items that they only need
for a short period. At the same time, many useful items remain
unused in other people's homes.

There is a lack of a convenient platform to connect these people
and manage the borrowing process.

NeedIt addresses this problem by providing a centralized platform
for listing, discovering, borrowing, and lending items.

## Key Features

### User Authentication
- Secure user registration and login.
- Password encryption using bcrypt.
- JWT-based authentication.

### Item Management
- Add items available for borrowing.
- Edit and manage listed items.
- View item details and availability.
- Organize items by category.

### Search and Discovery
- Browse available items.
- Search for specific items.
- Filter items by category.

### Borrowing Management
- Send borrowing requests to item owners.
- Accept or reject borrowing requests.
- Manage borrowing periods.
- Track borrowed and lent items.
- Manage item returns.

### Ratings and Reviews
- Rate users after a borrowing experience.
- Submit reviews.
- View user ratings and feedback.

### User Profiles
- View and manage profile information.
- Track borrowing and lending activity.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt.js |
| API Communication | REST APIs, Axios |
| API Testing | Postman |
| Development Tools | VS Code, Git, GitHub, MongoDB Compass |

## Project Architecture

NeedIt follows a client-server architecture.

- **Frontend:** Provides the user interface and handles user interactions.
- **Backend:** Manages application logic, authentication, and API requests.
- **Database:** Stores user information, item listings, borrowing requests, and reviews.

## Project Structure

```text
NeedIt/
│
├── frontend/
│   ├── public/
│   └── src/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── ...
│
├── .gitignore
└── README.md


