/**
 * State Manager Module
 * Manages server-side stroke history for each room
 * Acts as the single source of truth for drawing state
 */

class StateManager {
    constructor() {
        // Store stroke history per room
        // Structure: { roomId: { strokes: [], users: {} } }
        this.rooms = {};
    }
    
    /**
     * Get or create a room
     */
    getRoom(roomId) {
        if (!this.rooms[roomId]) {
            this.rooms[roomId] = {
                strokes: [],
                users: {}
            };
        }
        return this.rooms[roomId];
    }
    
    /**
     * Get all strokes for a room
     */
    getStrokeHistory(roomId) {
        const room = this.getRoom(roomId);
        return room.strokes;
    }
    
    /**
     * Add or update a stroke segment
     */
    addStrokeSegment(roomId, userId, strokeId, points, color, width) {
        const room = this.getRoom(roomId);
        
        // Find or create stroke
        let stroke = room.strokes.find(s => s.id === strokeId && s.userId === userId);
        
        if (!stroke) {
            stroke = {
                id: strokeId,
                userId: userId,
                color: color,
                width: width,
                points: []
            };
            room.strokes.push(stroke);
        }
        
        // Add points to stroke
        stroke.points.push(...points);
        
        return stroke;
    }
    
    /**
     * Remove the last stroke by a specific user
     * Returns the removed stroke or null
     */
    undoLastStroke(roomId, userId) {
        const room = this.getRoom(roomId);
        
        // Find last stroke index by this user
        let lastStrokeIndex = -1;
        for (let i = room.strokes.length - 1; i >= 0; i--) {
            if (room.strokes[i].userId === userId) {
                lastStrokeIndex = i;
                break;
            }
        }
        
        if (lastStrokeIndex !== -1) {
            const removedStroke = room.strokes.splice(lastStrokeIndex, 1)[0];
            return removedStroke;
        }
        
        return null;
    }
    
    /**
     * Add user to room
     */
    addUser(roomId, socketId, userData) {
        const room = this.getRoom(roomId);
        room.users[socketId] = userData;
    }
    
    /**
     * Remove user from room
     */
    removeUser(roomId, socketId) {
        const room = this.getRoom(roomId);
        delete room.users[socketId];
    }
    
    /**
     * Update user cursor position
     */
    updateUserCursor(roomId, socketId, x, y) {
        const room = this.getRoom(roomId);
        if (room.users[socketId]) {
            room.users[socketId].cursor = { x, y };
        }
    }
    
    /**
     * Get all users in a room (excluding a specific socket)
     */
    getOtherUsers(roomId, excludeSocketId) {
        const room = this.getRoom(roomId);
        return Object.entries(room.users)
            .filter(([socketId]) => socketId !== excludeSocketId)
            .map(([_, userData]) => ({
                userId: userData.id,
                color: userData.color,
                cursor: userData.cursor
            }));
    }
}

module.exports = StateManager;

