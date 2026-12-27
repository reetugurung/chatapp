# Real-Time Chat Application

A full-stack real-time chat app built with **TypeScript**, **Node.js**, **Express**, **MongoDB**, **Socket.IO**, and **React (Vite + Tailwind CSS v4)**. Supports JWT-based authentication, role/ownership authorization on user CRUD routes, live messaging and join events, MongoDB persistence, and real-time chat/user counters.

## Features

- **User CRUD with Auth & Authorization**
  - Register & login with `bcryptjs` password hashing and signed JWTs (`jsonwebtoken`)
  - Protected routes via Bearer token middleware (`protect`)
  - Ownership & role checks (`authorizeSelfOrAdmin`) on single-user read, update, and delete
- **Real-Time Events (Socket.IO)**
  - JWT handshake authentication on WebSocket connection
  - Live `message`, `user_joined`, `user_left`, and `stats_updated` events
- **MongoDB Persistence & Stats**
  - Chat messages and users stored in MongoDB Atlas via Mongoose
  - REST endpoints and live Socket.IO broadcasts for **Total Chats** and **Total Users**
- **React + Tailwind Frontend**
  - `AuthContext` for session persistence and route switching
  - Live chat feed with join banners, message list, auto-scroll, and connection indicator

## Project Structure

```text
realtime-chat-app/
├── backend/
│   ├── src/
│   │   ├── config/db.ts         # MongoDB connection
│   │   ├── middleware/auth.ts   # JWT verification & authorization
│   │   ├── models/              # Mongoose User & Message schemas
│   │   ├── routes/              # REST endpoints (users, chat, stats)
│   │   ├── socket/index.ts      # Socket.IO auth & event handlers
│   │   └── server.ts            # Express + HTTP + Socket.IO entrypoint
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
└── frontend/
    ├── src/
    │   ├── context/AuthContext.tsx
    │   ├── services/api.ts
    │   ├── socket.ts
    │   ├── types.ts
    │   ├── App.tsx
    │   └── main.tsx
    ├── .env.example
    └── package.json
