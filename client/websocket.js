/**
 * WebSocket Client Module
 * Handles all Socket.io communication, separate from canvas logic
 * Manages event listeners and emitters for real-time collaboration
 */

class SocketClient {
    constructor() {
        this.socket = null;
        this.roomId = 'default';
        this.userId = null;
        this.userColor = null;
        this.connected = false;
        
        // Callbacks for event handling
        this.onUserInfo = null;
        this.onStrokeHistory = null;
        this.onStrokeSegment = null;
        this.onStrokeEnd = null;
        this.onCursorMove = null;
        this.onUserJoined = null;
        this.onUserLeft = null;
        this.onUndo = null;
    }
    
    /**
     * Initialize socket connection and set up event listeners
     */
    connect() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            console.log('Connected to server');
            this.connected = true;
            this.joinRoom(this.roomId);
        });
        
        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.connected = false;
        });
        
        // Handle user info (userId and color assigned by server)
        this.socket.on('user-info', (data) => {
            this.userId = data.userId;
            this.userColor = data.color;
            
            if (this.onUserInfo) {
                this.onUserInfo(data);
            }
        });
        
        // Handle stroke history (sent when joining a room)
        this.socket.on('stroke-history', (strokes) => {
            if (this.onStrokeHistory) {
                this.onStrokeHistory(strokes);
            }
        });
        
        // Handle stroke segments from other users
        this.socket.on('stroke-segment', (data) => {
            if (this.onStrokeSegment) {
                this.onStrokeSegment(data);
            }
        });
        
        // Handle stroke end notification
        this.socket.on('stroke-end', (data) => {
            if (this.onStrokeEnd) {
                this.onStrokeEnd(data);
            }
        });
        
        // Handle cursor movement from other users
        this.socket.on('cursor-move', (data) => {
            if (this.onCursorMove) {
                this.onCursorMove(data);
            }
        });
        
        // Handle user joined event
        this.socket.on('user-joined', (data) => {
            if (this.onUserJoined) {
                this.onUserJoined(data);
            }
        });
        
        // Handle existing users in room
        this.socket.on('existing-users', (users) => {
            users.forEach(user => {
                if (this.onUserJoined) {
                    this.onUserJoined(user);
                }
            });
        });
        
        // Handle user left event
        this.socket.on('user-left', (data) => {
            if (this.onUserLeft) {
                this.onUserLeft(data);
            }
        });
        
        // Handle undo event
        this.socket.on('undo', (data) => {
            if (this.onUndo) {
                this.onUndo(data);
            }
        });
    }
    
    /**
     * Join a room (drawing session)
     */
    joinRoom(roomId) {
        this.roomId = roomId;
        if (this.socket && this.connected) {
            this.socket.emit('join-room', roomId);
        }
    }
    
    /**
     * Send stroke segment to server
     */
    sendStrokeSegment(strokeData) {
        if (this.socket && this.connected) {
            this.socket.emit('stroke-segment', {
                roomId: this.roomId,
                ...strokeData
            });
        }
    }
    
    /**
     * Send stroke end notification
     */
    sendStrokeEnd(strokeId) {
        if (this.socket && this.connected) {
            this.socket.emit('stroke-end', {
                roomId: this.roomId,
                strokeId: strokeId
            });
        }
    }
    
    /**
     * Send cursor position update
     */
    sendCursorMove(x, y) {
        if (this.socket && this.connected) {
            this.socket.emit('cursor-move', {
                roomId: this.roomId,
                x: x,
                y: y
            });
        }
    }
    
    /**
     * Send undo request
     */
    sendUndo() {
        if (this.socket && this.connected) {
            this.socket.emit('undo', {
                roomId: this.roomId
            });
        }
    }
    
    /**
     * Disconnect from server
     */
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}

