# Online Examination System

A full-stack web application for conducting and managing online examinations. The system provides separate dashboards for teachers and students, secure authentication, exam management, automatic evaluation, and result analysis.

## Features

### Teacher
- Secure teacher registration and login.
- Create, edit, activate, and deactivate examinations.
- Create and manage questions.
- Support for MCQ, True/False, and Fill in the Blank questions.
- Assign questions to examinations.
- View student attempts and detailed results.
- Analyze examination performance.
- Teacher-specific data access and ownership protection.

### Student
- Secure student login.
- View eligible examinations.
- Start examinations with a countdown timer.
- Navigate between questions.
- Automatically save answers.
- Automatic submission when time expires.
- View examination results immediately.
- View previous examination results.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT |
| Password Security | pwdlib |
| API Testing | Swagger UI |
| Frontend Bundler | Parcel |
| Version Control | Git and GitHub |

## Project Structure

```text
online-examination-system/
│
├── backend/
│   ├── app/
│   │   ├── crud/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── database.py
│   │   ├── main.py
│   │   └── security.py
│   │
│   ├── .env.example
│   ├── requirements.txt
│   ├── check_db.py
│   └── create_tables.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.js
│   │   └── styles.css
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Python
- Node.js and npm
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone https://github.com/BhavithaPalepu/online-examination-system.git
cd online-examination-system
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` as a template.

Configure your PostgreSQL connection and JWT secret:

```env
DATABASE_URL=your_postgresql_connection_string
SECRET_KEY=your_secure_random_secret
```

Create the database in PostgreSQL before starting the application.

Initialize the database tables:

```bash
python create_tables.py
```

Start the backend:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL:

http://127.0.0.1:8000

Swagger API documentation:

http://127.0.0.1:8000/docs

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm start
```

Frontend URL:

http://localhost:1234

## Authentication and Security

- JWT-based authentication.
- Password hashing.
- Role-based access for teachers and students.
- Teacher ownership validation for examinations and questions.
- Environment-based configuration for database credentials and JWT secrets.

## Examination Workflow

1. Teacher logs in.
2. Teacher creates an examination.
3. Teacher creates questions and attaches them to the examination.
4. Student logs in and views eligible examinations.
5. Student starts the examination and submits answers.
6. The system evaluates the examination.
7. Student views the result.
8. Teacher reviews student performance and examination analysis.

## Future Improvements

- Email notifications.
- Advanced analytics and reports.
- Export examination results.
- Additional question types.
- Deployment to a cloud hosting platform.

## Author

**Bhavitha Palepu**

GitHub: [BhavithaPalepu](https://github.com/BhavithaPalepu)

---

*Built as a full-stack project to demonstrate frontend development, backend API development, database integration, authentication, and examination management.*