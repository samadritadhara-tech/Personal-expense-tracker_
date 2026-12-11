# Personal Expense Tracker 💰

A responsive, full-stack personal expense tracking web application built as a college project. The application features a clean user interface that connects to a serverless backend hosted on AWS (API Gateway, AWS Lambda, and Amazon DynamoDB) to perform complete CRUD (Create, Read, Update, Delete) operations.

> ⚠️ **Note:** This project was built using an AWS temporary college sandbox environment. If the API endpoint is inactive, the core UI and code structure remain visible for review.

## 🌟 Key Features

* **Add Expenses:** Record expense details including Name, Amount, Category, and Date.

* **View Expenses:** Fetch and display expense records dynamically in an interactive table.

* **Edit & Update:** Edit existing entries directly using a pre-populated form interface.

* **Delete Records:** Remove expenses permanently with confirmation prompts.

* **Automatic Summary:** Dynamic real-time calculation of total spent amount ($\text{Total} = \sum \text{Amount}$).

* **Responsive Design:** Styled with custom CSS and Bootstrap 5 for desktop and mobile devices.

## 🛠️ Architecture & Tech Stack

### **Frontend**

* **HTML5 & CSS3:** Structural layout and custom styling (`style.css`).

* **JavaScript (ES6+):** Async `fetch` API for RESTful communication with backend services (`script.js`).

* **Bootstrap 5 & Bootstrap Icons:** Styled components, forms, tables, and icons.

### **Backend (AWS Serverless)**

* **Amazon API Gateway:** Exposes HTTP endpoints (`GET`, `POST`, `PUT`, `DELETE`) for the application.

* **AWS Lambda:** Serverless compute function to process incoming request payloads and execute logic.

* **Amazon DynamoDB:** NoSQL cloud database storing expense records using `ExpenseId` and `Date`.

## 📁 Repository Structure

```
├── index.html        # Main HTML layout & Bootstrap components
├── script.js          # REST API integrations & DOM interaction logic
├── style.css         # Custom indigo-themed styling
└── README.md         # Project documentation

```

## 🚀 How to Run Locally

1. **Clone or Download the Repository:**

   ```
   git clone https://github.com/YOUR_USERNAME/personal-expense-tracker.git
   
   ```

2. **Open the Project:**

   * Double-click `index.html` to open it in any modern web browser, or use a local live server extension (e.g., VS Code Live Server).

3. **Configure API Endpoint (Optional):**

   * Open `script.js` and verify or update the `API_BASE_URL` constant with your active API Gateway endpoint:

     ```
     const API_BASE_URL = 'https://YOUR_API_GATEWAY_URL/prod/expenses';
     
     ```

## 🎓 Academic Disclaimer

This application was developed as a hands-on learning project to demonstrate web integration with AWS cloud infrastructure and serverless architecture.
