# The Big Man's Kanban Board 🏴

## Overview
A robust, server-backed Kanban board with Express backend and vanilla JS frontend.

## Features
- CRUD operations for cards
- Drag and drop between columns
- Automatic task import from Heartbeat.md
- Persistent JSON datastore
- Responsive design

## Setup
```bash
# Install dependencies
npm install

# Start the server
npm start
```

## API Endpoints
- `GET /api/cards`: List all cards
- `POST /api/cards`: Create a new card
- `PUT /api/cards/:id`: Update a card
- `PUT /api/cards/:id/move`: Move a card between columns
- `DELETE /api/cards/:id`: Delete a card
- `POST /api/heartbeat/reload`: Reload tasks from Heartbeat.md

## Tech Stack
- Backend: Express.js
- Frontend: Vanilla JavaScript
- Styling: Tailwind CSS
- Data Storage: JSON File

## The Big Man's Philosophy
Nae pish, pure practical task management. 💪