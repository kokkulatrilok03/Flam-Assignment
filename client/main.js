/**
 * Main Application Entry Point
 * Connects canvas and socket modules together
 * Manages UI interactions and ghost cursors
 */

// Initialize modules
const canvasManager = new CanvasManager('drawingCanvas');
const socketClient = new SocketClient();

// Ghost cursor management
const cursors = new Map(); // userId -> cursor element
const cursorsContainer = document.getElementById('cursors');

// UI elements
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const userInfoSpan = document.getElementById('userInfo');
const roomInput = document.getElementById('roomInput');

// Setup socket callbacks
socketClient.onUserInfo = (data) => {
    canvasManager.setUserInfo(data.userId, data.color, 3);
    userInfoSpan.textContent = `You: ${data.userId.substring(0, 8)}`;
    userInfoSpan.style.color = data.color;
};

socketClient.onStrokeHistory = (strokes) => {
    canvasManager.loadStrokeHistory(strokes);
};

socketClient.onStrokeSegment = (data) => {
    // Only draw if it's from another user
    if (data.userId !== canvasManager.userId) {
        canvasManager.drawRemoteStroke(data);
    }
};

socketClient.onStrokeEnd = (data) => {
    // Stroke end notification (can be used for additional processing)
};

socketClient.onUserJoined = (data) => {
    createGhostCursor(data.userId, data.color, data.cursor);
};

socketClient.onUserLeft = (data) => {
    removeGhostCursor(data.userId);
};

socketClient.onUndo = (data) => {
    // Remove stroke from canvas
    canvasManager.removeStroke(data.strokeId);
    
    // If it's the current user's stroke, also remove from userStrokes
    if (data.userId === canvasManager.userId) {
        const index = canvasManager.userStrokes.indexOf(data.strokeId);
        if (index !== -1) {
            canvasManager.userStrokes.splice(index, 1);
        }
    }
    
    // Rebuild canvas from remaining strokes
    canvasManager.redrawAll();
};

socketClient.onCursorMove = (data) => {
    updateGhostCursor(data.userId, data.x, data.y);
};

// Setup canvas callbacks
canvasManager.onStrokeStart = (stroke) => {
    // Stroke started, first point will be sent in segment
};

canvasManager.onStrokeSegment = (strokeData) => {
    socketClient.sendStrokeSegment(strokeData);
};

canvasManager.onStrokeEnd = (strokeId) => {
    socketClient.sendStrokeEnd(strokeId);
};

// Track cursor movement for ghost cursors (throttled)
let lastCursorUpdate = 0;
document.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (now - lastCursorUpdate < 50) return; // Throttle cursor updates
    lastCursorUpdate = now;
    
    if (canvasManager.canvas) {
        const coords = canvasManager.normalizeCoordinates(e.clientX, e.clientY);
        socketClient.sendCursorMove(coords.x, coords.y);
    }
});

// Ghost cursor functions
function createGhostCursor(userId, color, cursor = { x: 0, y: 0 }) {
    if (cursors.has(userId)) return;
    
    const cursorEl = document.createElement('div');
    cursorEl.className = 'cursor';
    cursorEl.style.color = color;
    cursorEl.setAttribute('data-user-id', userId.substring(0, 8));
    cursorEl.id = `cursor-${userId}`;
    
    cursorsContainer.appendChild(cursorEl);
    cursors.set(userId, cursorEl);
    
    updateGhostCursor(userId, cursor.x, cursor.y);
}

function updateGhostCursor(userId, normX, normY) {
    const cursorEl = cursors.get(userId);
    if (!cursorEl) return;
    
    const screenCoords = canvasManager.denormalizeCoordinates(normX, normY);
    const rect = canvasManager.canvas.getBoundingClientRect();
    
    cursorEl.style.left = (screenCoords.x - rect.left) + 'px';
    cursorEl.style.top = (screenCoords.y - rect.top) + 'px';
}

function removeGhostCursor(userId) {
    const cursorEl = cursors.get(userId);
    if (cursorEl) {
        cursorEl.remove();
        cursors.delete(userId);
    }
}

// Undo button handler
undoBtn.addEventListener('click', () => {
    const strokeId = canvasManager.undoLastStroke();
    if (strokeId) {
        socketClient.sendUndo();
    }
});

// Clear button handler (local only for now)
clearBtn.addEventListener('click', () => {
    if (confirm('Clear all drawings? This will affect all users in the room.')) {
        canvasManager.clear();
        // Note: In a production app, you'd want to send a clear event to server
        // For now, this only clears locally
    }
});

// Room input handler
roomInput.addEventListener('change', (e) => {
    const newRoomId = e.target.value.trim() || 'default';
    if (newRoomId !== socketClient.roomId) {
        // Clear current state
        canvasManager.clear();
        cursors.forEach((_, userId) => {
            if (userId !== canvasManager.userId) {
                removeGhostCursor(userId);
            }
        });
        
        // Join new room
        socketClient.joinRoom(newRoomId);
    }
});

// Initialize connection
socketClient.connect();

