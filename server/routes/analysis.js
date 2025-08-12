const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { authenticateToken } = require('../middleware/auth');
const { saveAnalysis, getUserAnalysisHistory } = require('../config/database');

const router = express.Router();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'AIzaSyCBWM5GJL4-q1a-mzB_WUBYBMTJmvxYbcY');

// Analyze content endpoint
router.post('/analyze', authenticateToken, async (req, res) => {
  try {
    const { contentName, contentType } = req.body;
    const userId = req.user.userId;

    // Validation
    if (!contentName || !contentType) {
      return res.status(400).json({ error: 'Content name and type are required' });
    }

    const validTypes = ['movie', 'anime', 'series'];
    if (!validTypes.includes(contentType)) {
      return res.status(400).json({ error: 'Invalid content type' });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const typeLabel = contentType === 'series' ? 'Web Series' : contentType.charAt(0).toUpperCase() + contentType.slice(1);
    
    const prompt = `
      As an expert entertainment critic and analyst, provide a comprehensive analysis of "${contentName}" (${typeLabel}).
      
      Please analyze this content and provide your response in the following JSON format:
      {
        "title": "${contentName}",
        "type": "${typeLabel}",
        "score": [number between 1-10 with one decimal],
        "verdict": "[2-3 sentence overall assessment]",
        "insights": {
          "plot": "[Analysis of story, narrative structure, and plot development]",
          "characters": "[Character development, depth, and relatability analysis]",
          "visuals": "[Visual quality, cinematography, animation, or production design]",
          "pacing": "[Rhythm, flow, and structural pacing analysis]",
          "soundtrack": "[Music, sound design, and audio quality evaluation]",
          "engagement": "[Viewer engagement, entertainment value, and rewatchability]"
        },
        "highlights": [
          "[Key strength 1]",
          "[Key strength 2]",
          "[Key strength 3]",
          "[Key strength 4]",
          "[Key strength 5]"
        ]
      }
      
      Guidelines:
      - Be objective and balanced in your analysis
      - Consider the content's genre, target audience, and cultural context
      - Provide specific insights rather than generic statements
      - Score should reflect overall quality across all aspects
      - Each insight should be 1-2 sentences and informative
      - Highlights should be concise key strengths or notable aspects
      
      Please respond with only the JSON object, no additional text.
    `;

    // Get analysis from Gemini
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Clean the response to extract JSON
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response format from Gemini API');
    }
    
    const analysisData = JSON.parse(jsonMatch[0]);
    
    // Validate and ensure all required fields are present
    const validatedResult = {
      title: analysisData.title || contentName,
      type: analysisData.type || typeLabel,
      score: Math.min(10, Math.max(1, parseFloat(analysisData.score) || 7.5)),
      verdict: analysisData.verdict || `An engaging ${typeLabel.toLowerCase()} with solid storytelling and production values.`,
      insights: {
        plot: analysisData.insights?.plot || 'Well-structured narrative with engaging story elements.',
        characters: analysisData.insights?.characters || 'Relatable characters with clear motivations.',
        visuals: analysisData.insights?.visuals || 'Good production quality with appealing visual presentation.',
        pacing: analysisData.insights?.pacing || 'Steady pacing that maintains viewer interest.',
        soundtrack: analysisData.insights?.soundtrack || 'Appropriate musical score that complements the narrative.',
        engagement: analysisData.insights?.engagement || 'Entertaining content that provides good viewing experience.'
      },
      highlights: Array.isArray(analysisData.highlights) && analysisData.highlights.length > 0 
        ? analysisData.highlights.slice(0, 5)
        : ['Engaging storyline', 'Good character development', 'Quality production', 'Entertainment value']
    };

    // Save analysis to database
    await saveAnalysis(userId, contentName, contentType, validatedResult, validatedResult.score);

    res.json({
      success: true,
      analysis: validatedResult
    });

  } catch (error) {
    console.error('Analysis error:', error);
    
    // Return fallback response if API fails
    const fallbackResult = {
      title: req.body.contentName,
      type: req.body.contentType === 'series' ? 'Web Series' : req.body.contentType.charAt(0).toUpperCase() + req.body.contentType.slice(1),
      score: 7.5,
      verdict: `Unable to analyze "${req.body.contentName}" at the moment. Please try again later.`,
      insights: {
        plot: 'Analysis temporarily unavailable. Please try again.',
        characters: 'Analysis temporarily unavailable. Please try again.',
        visuals: 'Analysis temporarily unavailable. Please try again.',
        pacing: 'Analysis temporarily unavailable. Please try again.',
        soundtrack: 'Analysis temporarily unavailable. Please try again.',
        engagement: 'Analysis temporarily unavailable. Please try again.'
      },
      highlights: ['Analysis temporarily unavailable', 'Please try again later']
    };

    res.status(500).json({
      success: false,
      error: 'Analysis failed',
      analysis: fallbackResult
    });
  }
});

// Get user's analysis history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const limit = parseInt(req.query.limit) || 10;
    
    const history = await getUserAnalysisHistory(userId, limit);
    
    res.json({
      success: true,
      history
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to get analysis history' });
  }
});

module.exports = router;