const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { getUserStats, getUserFavorites, addToFavorites } = require('../config/database');

const router = express.Router();

// Get user statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const stats = await getUserStats(userId);
    
    res.json({
      success: true,
      stats: {
        totalAnalyzed: stats.total_analyzed || 0,
        totalFavorites: stats.total_favorites || 0,
        averageScore: stats.avg_score ? parseFloat(stats.avg_score).toFixed(1) : '0.0'
      }
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get user statistics' });
  }
});

// Get user favorites
router.get('/favorites', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const favorites = await getUserFavorites(userId);
    
    res.json({
      success: true,
      favorites
    });

  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ error: 'Failed to get user favorites' });
  }
});

// Add to favorites
router.post('/favorites', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { contentName, contentType, analysisId } = req.body;

    if (!contentName || !contentType) {
      return res.status(400).json({ error: 'Content name and type are required' });
    }

    const result = await addToFavorites(userId, contentName, contentType, analysisId);
    
    if (result.changes === 0) {
      return res.status(409).json({ error: 'Content already in favorites' });
    }

    res.json({
      success: true,
      message: 'Added to favorites successfully'
    });

  } catch (error) {
    console.error('Add to favorites error:', error);
    res.status(500).json({ error: 'Failed to add to favorites' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, avatar_url } = req.body;

    // Basic validation
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const { db } = require('../config/database');
    
    db.run(
      'UPDATE users SET name = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name, avatar_url || null, userId],
      function(err) {
        if (err) {
          console.error('Update profile error:', err);
          return res.status(500).json({ error: 'Failed to update profile' });
        }

        res.json({
          success: true,
          message: 'Profile updated successfully'
        });
      }
    );

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;