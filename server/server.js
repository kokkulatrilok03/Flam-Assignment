/**
 * Express/Node Server
 * Initializes Socket.io server and handles real-time communication
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const StateManager = require('./state-manager');
const { generateUserId, generateUserColor } = require('./rooms');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Initialize state manager
const stateManager = new StateManager();

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../client')));

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    // Handle room joining
    socket.on('join-room', (roomId) => {
        socket.join(roomId);
        const room = stateManager.getRoom(roomId);
        
        // Generate user info
        const userId = generateUserId();
        const userColor = generateUserColor();
        
        // Store user in state manager
        stateManager.addUser(roomId, socket.id, {
            id: userId,
            color: userColor,
            cursor: { x: 0, y: 0 }
        });
        
        socket.userId = userId;
        socket.roomId = roomId;
        
        // Send user info to client
        socket.emit('user-info', {
            userId: userId,
            color: userColor
        });
        
        // Send full stroke history to new user
        const history = stateManager.getStrokeHistory(roomId);
        socket.emit('stroke-history', history);
        
        // Notify others in room about new user
        socket.to(roomId).emit('user-joined', {
            userId: userId,
            color: userColor
        });
        
        // Send list of existing users to new user
        const existingUsers = stateManager.getOtherUsers(roomId, socket.id);
        if (existingUsers.length > 0) {
            socket.emit('existing-users', existingUsers);
        }
        
        console.log(`User ${userId} joined room ${roomId}`);
    });

    // Handle stroke segments
    socket.on('stroke-segment', (data) => {
        const { roomId, strokeId, points, color, width } = data;
        
        // Add stroke segment to state
        const stroke = stateManager.addStrokeSegment(
            roomId,
            socket.userId,
            strokeId,
            points,
            color,
            width
        );
        
        // Broadcast to other users in room
        socket.to(roomId).emit('stroke-segment', {
            strokeId: strokeId,
            userId: socket.userId,
            points: points,
            color: color,
            width: width
        });
    });

    // Handle stroke end
    socket.on('stroke-end', (data) => {
        const { roomId, strokeId } = data;
        
        // Broadcast stroke end to others
        socket.to(roomId).emit('stroke-end', {
            strokeId: strokeId,
            userId: socket.userId
        });
    });

    // Handle cursor movement
    socket.on('cursor-move', (data) => {
        const { roomId, x, y } = data;
        
        // Update cursor in state
        stateManager.updateUserCursor(roomId, socket.id, x, y);
        
        // Broadcast cursor position to others
        socket.to(roomId).emit('cursor-move', {
            userId: socket.userId,
            x: x,
            y: y
        });
    });

    // Handle undo
    socket.on('undo', (data) => {
        const { roomId } = data;
        
        // Remove last stroke by this user from state
        const removedStroke = stateManager.undoLastStroke(roomId, socket.userId);
        
        if (removedStroke) {
            // Broadcast undo to all users in room (including sender)
            io.to(roomId).emit('undo', {
                userId: socket.userId,
                strokeId: removedStroke.id
            });
            
            console.log(`User ${socket.userId} undid stroke ${removedStroke.id}`);
        }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
        if (socket.roomId && socket.userId) {
            const roomId = socket.roomId;
            
            // Remove user from state
            stateManager.removeUser(roomId, socket.id);
            
            // Notify others
            socket.to(roomId).emit('user-left', {
                userId: socket.userId
            });
            
            console.log(`User ${socket.userId} left room ${roomId}`);
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

