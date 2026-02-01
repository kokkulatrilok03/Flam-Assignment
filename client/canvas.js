/**
 * Canvas Drawing Module
 * Handles all canvas drawing operations, separate from socket logic
 * Implements coordinate normalization for responsive canvas
 */

class CanvasManager {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.isDrawing = false;
        this.currentStroke = null;
        this.strokes = new Map(); // strokeId -> stroke object
        this.userStrokes = []; // Array of strokeIds for current user (for undo)
        
        // Normalized dimensions (for responsive canvas)
        this.normalizedWidth = 1400;
        this.normalizedHeight = 600;
        
        // Throttling for draw events using requestAnimationFrame
        this.rafId = null;
        this.pendingPoints = [];
        
        this.setupCanvas();
        this.setupEventListeners();
    }
    
    setupCanvas() {
        // Set actual canvas size
        this.resizeCanvas();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.resizeCanvas();
            this.redrawAll();
        });
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        
        // Set display size
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        // Set actual size (for high DPI displays)
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        // Scale context to handle device pixel ratio
        this.ctx.scale(dpr, dpr);
        
        // Update normalized dimensions based on display size
        this.normalizedWidth = rect.width;
        this.normalizedHeight = rect.height;
    }
    
    /**
     * Get accurate canvas coordinates from mouse/touch event
     * Normalizes coordinates for responsive canvas
     */
    normalizeCoordinates(x, y) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.normalizedWidth / rect.width;
        const scaleY = this.normalizedHeight / rect.height;
        
        return {
            x: (x - rect.left) * scaleX,
            y: (y - rect.top) * scaleY
        };
    }
    
    /**
     * Convert normalized coordinates back to screen coordinates
     */
    denormalizeCoordinates(normX, normY) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: (normX / this.normalizedWidth) * rect.width + rect.left,
            y: (normY / this.normalizedHeight) * rect.height + rect.top
        };
    }
    
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseleave', () => this.stopDrawing());
        
        // Touch events for mobile support
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousedown', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            this.canvas.dispatchEvent(mouseEvent);
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            const mouseEvent = new MouseEvent('mouseup', {});
            this.canvas.dispatchEvent(mouseEvent);
        });
    }
    
    startDrawing(e) {
        this.isDrawing = true;
        
        const coords = this.normalizeCoordinates(e.clientX, e.clientY);
        const strokeId = 'stroke_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
        
        this.currentStroke = {
            id: strokeId,
            points: [coords],
            color: this.userColor || '#000000',
            width: this.lineWidth || 3
        };
        
        // Store stroke
        this.strokes.set(strokeId, {
            ...this.currentStroke,
            userId: this.userId
        });
        
        // Add to user strokes for undo
        this.userStrokes.push(strokeId);
        
        // Notify socket client to start stroke
        if (this.onStrokeStart) {
            this.onStrokeStart(this.currentStroke);
        }
    }
    
    draw(e) {
        if (!this.isDrawing || !this.currentStroke) return;
        
        const coords = this.normalizeCoordinates(e.clientX, e.clientY);
        this.currentStroke.points.push(coords);
        
        // Throttle using requestAnimationFrame
        this.pendingPoints.push(coords);
        
        if (!this.rafId) {
            this.rafId = requestAnimationFrame(() => {
                this.processPendingPoints();
                this.rafId = null;
            });
        }
    }
    
    /**
     * Process pending points and send stroke segments
     * Uses requestAnimationFrame for smooth performance
     */
    processPendingPoints() {
        if (this.pendingPoints.length === 0) return;
        
        const points = [...this.pendingPoints];
        this.pendingPoints = [];
        
        // Draw locally
        this.drawPointsLocally(this.currentStroke, points);
        
        // Send to server
        if (this.onStrokeSegment) {
            this.onStrokeSegment({
                strokeId: this.currentStroke.id,
                points: points,
                color: this.currentStroke.color,
                width: this.currentStroke.width
            });
        }
    }
    
    /**
     * Draw points on canvas with smooth lines
     */
    drawPointsLocally(stroke, points) {
        if (points.length < 2) return;
        
        this.ctx.strokeStyle = stroke.color;
        this.ctx.lineWidth = stroke.width;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
        
        const rect = this.canvas.getBoundingClientRect();
        
        this.ctx.beginPath();
        
        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            const x = (point.x / this.normalizedWidth) * rect.width;
            const y = (point.y / this.normalizedHeight) * rect.height;
            
            if (i === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }
        
        this.ctx.stroke();
    }
    
    stopDrawing() {
        if (!this.isDrawing) return;
        
        this.isDrawing = false;
        
        // Process any remaining pending points
        if (this.pendingPoints.length > 0) {
            this.processPendingPoints();
        }
        
        // Notify stroke end
        if (this.currentStroke && this.onStrokeEnd) {
            this.onStrokeEnd(this.currentStroke.id);
        }
        
        this.currentStroke = null;
    }
    
    /**
     * Draw a stroke segment from another user
     */
    drawRemoteStroke(strokeData) {
        const { strokeId, userId, points, color, width } = strokeData;
        
        // Get or create stroke
        let stroke = this.strokes.get(strokeId);
        
        if (!stroke) {
            stroke = {
                id: strokeId,
                userId: userId,
                color: color,
                width: width,
                points: []
            };
            this.strokes.set(strokeId, stroke);
        }
        
        // Add points
        stroke.points.push(...points);
        
        // Draw the new points
        this.drawPointsLocally(stroke, points);
    }
    
    /**
     * Remove a stroke (for undo)
     */
    removeStroke(strokeId) {
        this.strokes.delete(strokeId);
        
        // Remove from user strokes if it's a user stroke
        const index = this.userStrokes.indexOf(strokeId);
        if (index !== -1) {
            this.userStrokes.splice(index, 1);
        }
    }
    
    /**
     * Rebuild canvas from all strokes
     * Called after undo to maintain state consistency
     */
    redrawAll() {
        // Clear canvas
        const dpr = window.devicePixelRatio || 1;
        this.ctx.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
        
        // Redraw all strokes
        this.strokes.forEach((stroke) => {
            if (stroke.points.length > 0) {
                this.drawPointsLocally(stroke, stroke.points);
            }
        });
    }
    
    /**
     * Undo last stroke by current user
     * Returns strokeId if successful, null otherwise
     */
    undoLastStroke() {
        if (this.userStrokes.length === 0) return null;
        
        const lastStrokeId = this.userStrokes.pop();
        this.removeStroke(lastStrokeId);
        this.redrawAll();
        
        return lastStrokeId;
    }
    
    /**
     * Clear all strokes
     */
    clear() {
        this.strokes.clear();
        this.userStrokes = [];
        const dpr = window.devicePixelRatio || 1;
        this.ctx.clearRect(0, 0, this.canvas.width / dpr, this.canvas.height / dpr);
    }
    
    /**
     * Load stroke history from server
     * Called when user joins a room
     */
    loadStrokeHistory(strokes) {
        this.strokes.clear();
        this.userStrokes = [];
        
        strokes.forEach((stroke) => {
            this.strokes.set(stroke.id, stroke);
            
            // Track user strokes
            if (stroke.userId === this.userId) {
                this.userStrokes.push(stroke.id);
            }
        });
        
        this.redrawAll();
    }
    
    /**
     * Set user info (userId, color, lineWidth)
     */
    setUserInfo(userId, color, lineWidth = 3) {
        this.userId = userId;
        this.userColor = color;
        this.lineWidth = lineWidth;
    }
}

