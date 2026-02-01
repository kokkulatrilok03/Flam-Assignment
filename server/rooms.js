/**
 * Rooms Module
 * Handles room management and user assignment
 * Generates unique user IDs and colors
 */

/**
 * Generate unique user ID
 */
function generateUserId() {
    return 'user_' + Math.random().toString(36).substring(2, 11);
}

/**
 * Generate random color for user
 */
function generateUserColor() {
    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
        '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

module.exports = {
    generateUserId,
    generateUserColor
};

