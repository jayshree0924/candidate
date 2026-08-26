# Candidate Profile Management System

A full-stack application for creating, editing, and managing candidate profiles.

## Features

- Create and edit candidate profiles
- Add and manage skills
- Select gender
- Upload profile image
- Upload resume
- Store candidate details in MongoDB
- Store images and resumes using MongoDB GridFS
- Load existing candidate profiles
- Email and phone number validation

## Tech Stack

- React Native
- Expo
- TypeScript
- Node.js
- Express.js
- MongoDB Atlas
- MongoDB GridFS
- Multer

## Setup

### Backend

Go to the backend folder:

```bash
cd backend
```
Install the required dependencies:

```bash
npm install
```
Create a .env file inside the backend folder:

```
MONGO_URI=your_mongodb_connection_string
PORT=5000
```
Start the backend server:

```bash
npm run dev
```
The backend will run on:
```
http://localhost:5000
```
### Frontend

Install the required dependencies:

```bash
npm install
```
Start the Expo development server:

```
npx expo start
```
### Database

The application uses MongoDB Atlas to store candidate information.

Profile images and resumes are stored using MongoDB GridFS. Their file IDs are stored in the candidate document.

### Environment Variables

Create a .env file inside the backend folder:
```
MONGO_URI=your_mongodb_connection_string
PORT=5000
```
Do not upload the .env file to GitHub.

Add the following to .gitignore:
```
node_modules/
.env
```

## Author
   Jaishree Sharma
