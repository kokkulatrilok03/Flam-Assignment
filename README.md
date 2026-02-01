# Real-Time Collaborative Drawing Canvas

A multi-user drawing application where multiple people can draw simultaneously on a shared canvas. Built with Node.js, Express, Socket.io, and HTML5 Canvas API.

## 🎯 Features

- **Real-time Collaboration**: Multiple users can draw simultaneously on the same canvas
- **Smooth Drawing**: High-performance drawing with requestAnimationFrame throttling
- **Ghost Cursors**: See where other users are on the canvas
- **Undo Functionality**: Remove your last stroke without affecting others' work
- **Room Support**: Create separate drawing sessions with different room names
- **Responsive Canvas**: Normalized coordinates for consistent drawing across screen sizes
- **Touch Support**: Works on mobile devices

## 🚀 Setup Instructions

### Prerequisites

- Node.js (v18+ recommended)
- npm or yarn

### Installation

1. Clone or download this repository

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and navigate to:
```
http://localhost:3000
```

## 🧪 Testing Instructions

### Testing Real-Time Collaboration

1. **Open Multiple Browser Windows**:
   - Open `http://localhost:3000` in one browser window
   - Open the same URL in another browser window (or use incognito mode)
   - You can also test on different devices on the same network

2. **Test Drawing**:
   - Draw in one window and observe the strokes appearing in real-time in the other window
   - Try drawing simultaneously from both windows
   - Verify smooth line rendering without jagged edges

3. **Test Ghost Cursors**:
   - Move your mouse in one window
   - You should see a colored cursor indicator in the other window showing where the other user is

4. **Test Undo Functionality**:
   - Draw a stroke in one window
   - Click the "Undo" button
   - The stroke should disappear from both windows
   - Verify that only your own strokes are removed, not others' strokes

5. **Test Room Isolation**:
   - Change the room name in one window (e.g., "room1")
   - Change the room name in another window to "room2"
   - Drawings should be isolated between rooms
   - Change both to the same room name to see shared drawings

### Testing on Different Devices

1. Find your local IP address:
   - Windows: `ipconfig` (look for IPv4 Address)
   - Mac/Linux: `ifconfig` or `ip addr`

2. On your mobile device or another computer, navigate to:
   ```
   http://YOUR_IP_ADDRESS:3000
   ```

3. Test drawing and collaboration across devices

## 📁 Project Structure

```
collaborative-canvas/
├── client/
│   ├── index.html           # Main UI structure
│   ├── style.css            # Responsive layout and canvas styling
│   ├── canvas.js            # Core drawing logic and coordinate handling
│   ├── websocket.js         # Socket event listeners and emitters
│   └── main.js              # Application entry point
├── server/
│   ├── server.js            # Express/Node server initialization
│   ├── rooms.js             # Logic for user ID and color generation
│   └── state-manager.js     # Server-side history stack (for new users)
├── package.json
├── README.md                # This file
└── ARCHITECTURE.md          # Technical documentation
```

## 🔧 Technical Details

- **Backend**: Node.js + Express + Socket.io
- **Frontend**: Vanilla JavaScript + HTML5 Canvas API
- **Communication**: WebSocket (via Socket.io)
- **State Management**: Server-side stroke history as single source of truth
- **Coordinate System**: Normalized coordinates for responsive canvas

## 📝 Notes

- The server maintains a complete history of all strokes for each room
- When a new user joins, they receive the full stroke history
- Undo operations are synchronized across all clients
- Canvas uses normalized coordinates to handle different screen sizes
- Drawing events are throttled using `requestAnimationFrame` for smooth performance

## 🌐 Deployment

To deploy this application:

1. **Vercel**: 
   - Install Vercel CLI: `npm i -g vercel`
   - Run `vercel` in the project directory
   - Configure serverless function for Node.js

2. **Railway**:
   - Connect your GitHub repository
   - Set start command: `node server/server.js`
   - Set PORT environment variable

3. **Heroku**:
   - Create a `Procfile` with: `web: node server/server.js`
   - Deploy using Heroku CLI

4. **Render**:
   - Connect your repository
   - Set start command: `node server/server.js`
   - Set environment variables as needed

## 🐛 Troubleshooting

- **Port already in use**: Change the PORT in `server/server.js` or set `PORT` environment variable
- **Socket connection fails**: Check firewall settings and ensure port 3000 is accessible
- **Drawing not smooth**: Ensure you're using a modern browser with Canvas API support
- **Cursors not showing**: Check browser console for errors, ensure Socket.io is loading correctly

## 📄 License

ISC

