const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/freeplix.db');

// Create database connection
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('📁 Connected to SQLite database');
  }
});

// Initialize database tables
const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          avatar_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Analysis history table
      db.run(`
        CREATE TABLE IF NOT EXISTS analysis_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          content_name TEXT NOT NULL,
          content_type TEXT NOT NULL,
          analysis_result TEXT NOT NULL,
          gemini_score REAL NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
      `);

      // User favorites table
      db.run(`
        CREATE TABLE IF NOT EXISTS user_favorites (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          content_name TEXT NOT NULL,
          content_type TEXT NOT NULL,
          analysis_id INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
          FOREIGN KEY (analysis_id) REFERENCES analysis_history (id) ON DELETE SET NULL,
          UNIQUE(user_id, content_name, content_type)
        )
      `);

      // User sessions table
      db.run(`
        CREATE TABLE IF NOT EXISTS user_sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          token_hash TEXT NOT NULL,
          expires_at DATETIME NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('✅ Database tables initialized successfully');
          resolve();
        }
      });
    });
  });
};

// Database helper functions
const dbHelpers = {
  // Get user by email
  getUserByEmail: (email) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Get user by ID
  getUserById: (id) => {
    return new Promise((resolve, reject) => {
      db.get('SELECT id, name, email, avatar_url, created_at FROM users WHERE id = ?', [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },

  // Create new user
  createUser: (userData) => {
    return new Promise((resolve, reject) => {
      const { name, email, password } = userData;
      db.run(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        [name, email, password],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, name, email });
        }
      );
    });
  },

  // Save analysis result
  saveAnalysis: (userId, contentName, contentType, analysisResult, geminiScore) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT INTO analysis_history (user_id, content_name, content_type, analysis_result, gemini_score) VALUES (?, ?, ?, ?, ?)',
        [userId, contentName, contentType, JSON.stringify(analysisResult), geminiScore],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID });
        }
      );
    });
  },

  // Get user's analysis history
  getUserAnalysisHistory: (userId, limit = 10) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM analysis_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
        [userId, limit],
        (err, rows) => {
          if (err) reject(err);
          else {
            const history = rows.map(row => ({
              ...row,
              analysis_result: JSON.parse(row.analysis_result)
            }));
            resolve(history);
          }
        }
      );
    });
  },

  // Add to favorites
  addToFavorites: (userId, contentName, contentType, analysisId = null) => {
    return new Promise((resolve, reject) => {
      db.run(
        'INSERT OR IGNORE INTO user_favorites (user_id, content_name, content_type, analysis_id) VALUES (?, ?, ?, ?)',
        [userId, contentName, contentType, analysisId],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, changes: this.changes });
        }
      );
    });
  },

  // Get user favorites
  getUserFavorites: (userId) => {
    return new Promise((resolve, reject) => {
      db.all(
        'SELECT * FROM user_favorites WHERE user_id = ? ORDER BY created_at DESC',
        [userId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        }
      );
    });
  },

  // Get user stats
  getUserStats: (userId) => {
    return new Promise((resolve, reject) => {
      db.all(`
        SELECT 
          COUNT(DISTINCT ah.id) as total_analyzed,
          COUNT(DISTINCT uf.id) as total_favorites,
          AVG(ah.gemini_score) as avg_score
        FROM users u
        LEFT JOIN analysis_history ah ON u.id = ah.user_id
        LEFT JOIN user_favorites uf ON u.id = uf.user_id
        WHERE u.id = ?
      `, [userId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows[0] || { total_analyzed: 0, total_favorites: 0, avg_score: 0 });
      });
    });
  }
};

module.exports = {
  db,
  initializeDatabase,
  ...dbHelpers
};