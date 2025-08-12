import React, { useState } from 'react';
import { Film, Tv, Monitor, Search, Star, Clock, Users, Award } from 'lucide-react';
import apiClient from './services/api';
import LoginPage from './components/LoginPage';
import UserProfile from './components/UserProfile';

interface AnalysisResult {
  title: string;
  type: string;
  score: number;
  verdict: string;
  insights: {
    plot: string;
    characters: string;
    visuals: string;
    pacing: string;
    soundtrack: string;
    engagement: string;
  };
  highlights: string[];
}

interface User {
  email: string;
  name: string;
}

function App() {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('freeplix_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [selectedType, setSelectedType] = useState<string>('');
  const [contentName, setContentName] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  const handleLogin = (userData: User) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
    setSelectedType('');
    setContentName('');
    setAnalysisResult(null);
  };

  const contentTypes = [
    { id: 'movie', label: 'Movie', icon: Film, color: 'from-purple-500 to-purple-700' },
    { id: 'anime', label: 'Anime', icon: Monitor, color: 'from-pink-500 to-pink-700' },
    { id: 'series', label: 'Web Series', icon: Tv, color: 'from-blue-500 to-blue-700' }
  ];

  const handleAnalyze = async () => {
    if (!contentName.trim() || !selectedType) return;
    
    setIsAnalyzing(true);
    try {
      const response = await apiClient.analyzeContent(contentName, selectedType);
      setAnalysisResult(response.analysis);
    } catch (error) {
      console.error('Analysis failed:', error);
      // Show error message to user
      alert('Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetAnalysis = () => {
    setAnalysisResult(null);
    setContentName('');
    setSelectedType('');
  };

  // Show login page if user is not authenticated
  if (!user) {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (analysisResult) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
        <UserProfile user={user} onLogout={handleLogout} />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="text-center mb-8">
              <button
                onClick={resetAnalysis}
                className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors mb-4"
              >
                ← Back to Search
              </button>
              <h1 className="text-4xl font-bold text-white mb-2">Analysis Complete</h1>
              <p className="text-gray-400">AI-powered insights by Gemini</p>
            </div>

            {/* Main Analysis Card */}
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-8 mb-8">
              <div className="flex flex-col md:flex-row items-start gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <h2 className="text-3xl font-bold text-white">{analysisResult.title}</h2>
                    <span className="px-3 py-1 bg-cyan-500/20 text-cyan-400 rounded-full text-sm border border-cyan-500/30">
                      {analysisResult.type}
                    </span>
                  </div>
                  <p className="text-gray-300 text-lg leading-relaxed mb-6">
                    {analysisResult.verdict}
                  </p>
                </div>
                
                {/* Score Display */}
                <div className="flex flex-col items-center bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-2xl p-6 border border-cyan-500/30">
                  <div className="flex items-center gap-2 mb-2">
                    <Star className="w-6 h-6 text-yellow-400 fill-current" />
                    <span className="text-sm text-gray-400 font-medium">GEMINI SCORE</span>
                  </div>
                  <div className="text-4xl font-bold text-white mb-1">
                    {analysisResult.score.toFixed(1)}
                  </div>
                  <div className="text-gray-400 text-sm">out of 10</div>
                </div>
              </div>
            </div>

            {/* Insights Grid */}
            <div className="grid md:grid-cols-2 gap-6 mb-8">
              {Object.entries(analysisResult.insights).map(([key, value]) => (
                <div key={key} className="bg-gray-800/30 rounded-xl border border-gray-700 p-6">
                  <h3 className="text-xl font-semibold text-cyan-400 mb-3 capitalize flex items-center gap-2">
                    {key === 'plot' && <Film className="w-5 h-5" />}
                    {key === 'characters' && <Users className="w-5 h-5" />}
                    {key === 'visuals' && <Monitor className="w-5 h-5" />}
                    {key === 'pacing' && <Clock className="w-5 h-5" />}
                    {key === 'soundtrack' && <Award className="w-5 h-5" />}
                    {key === 'engagement' && <Star className="w-5 h-5" />}
                    {key}
                  </h3>
                  <p className="text-gray-300 leading-relaxed">{value}</p>
                </div>
              ))}
            </div>

            {/* Highlights */}
            <div className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-2xl border border-cyan-500/30 p-8">
              <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                <Award className="w-6 h-6 text-cyan-400" />
                Key Highlights
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {analysisResult.highlights.map((highlight, index) => (
                  <div key={index} className="flex items-center gap-3 bg-gray-800/30 rounded-lg p-4">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full flex-shrink-0"></div>
                    <span className="text-gray-300">{highlight}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAnalyzing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center">
        <UserProfile user={user} onLogout={handleLogout} />
        <div className="text-center">
          <div className="relative mb-8">
            <div className="w-20 h-20 border-4 border-gray-700 border-t-cyan-400 rounded-full animate-spin mx-auto"></div>
            <div className="absolute inset-0 w-20 h-20 border-4 border-transparent border-r-cyan-400 rounded-full animate-spin mx-auto" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">Analyzing Content</h2>
          <p className="text-gray-400 mb-6">Gemini AI is processing your request...</p>
          <div className="flex justify-center gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"
                style={{ animationDelay: `${i * 0.2}s` }}
              ></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900">
      <UserProfile user={user} onLogout={handleLogout} />
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto text-center">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
              Welcome back, <span className="text-cyan-400">{user.name.split(' ')[0]}</span>
            </h1>
            <p className="text-xl text-gray-300 mb-2">Ready to discover your next favorite content?</p>
            <p className="text-gray-400">Get intelligent insights powered by Gemini AI</p>
          </div>

          {/* Content Type Selection */}
          {!selectedType && (
            <div className="mb-12">
              <h2 className="text-2xl font-bold text-white mb-8">What would you like to analyze?</h2>
              <div className="grid md:grid-cols-3 gap-6">
                {contentTypes.map((type) => {
                  const IconComponent = type.icon;
                  return (
                    <button
                      key={type.id}
                      onClick={() => setSelectedType(type.id)}
                      className={`group relative overflow-hidden bg-gradient-to-br ${type.color} p-8 rounded-2xl border border-gray-700 hover:border-cyan-400 transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-cyan-400/20`}
                    >
                      <div className="relative z-10">
                        <IconComponent className="w-12 h-12 text-white mx-auto mb-4 group-hover:scale-110 transition-transform duration-300" />
                        <h3 className="text-xl font-bold text-white mb-2">{type.label}</h3>
                        <p className="text-gray-200 text-sm opacity-80">
                          {type.id === 'movie' && 'Analyze movies with AI insights'}
                          {type.id === 'anime' && 'Deep dive into anime content'}
                          {type.id === 'series' && 'Evaluate web series quality'}
                        </p>
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-br from-cyan-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Content Search */}
          {selectedType && (
            <div className="max-w-2xl mx-auto">
              <div className="mb-8">
                <div className="flex items-center justify-center gap-2 mb-4">
                  {contentTypes.find(t => t.id === selectedType)?.icon && 
                    React.createElement(contentTypes.find(t => t.id === selectedType)!.icon, {
                      className: "w-6 h-6 text-cyan-400"
                    })
                  }
                  <span className="text-cyan-400 font-semibold">
                    {contentTypes.find(t => t.id === selectedType)?.label} Analysis
                  </span>
                </div>
                <button
                  onClick={() => setSelectedType('')}
                  className="text-gray-400 hover:text-cyan-400 transition-colors text-sm"
                >
                  ← Change content type
                </button>
              </div>

              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl border border-gray-700 p-8">
                <h2 className="text-2xl font-bold text-white mb-6">
                  Enter {contentTypes.find(t => t.id === selectedType)?.label} Name
                </h2>
                
                <div className="relative mb-6">
                  <input
                    type="text"
                    value={contentName}
                    onChange={(e) => setContentName(e.target.value)}
                    placeholder={`e.g., ${selectedType === 'movie' ? 'Inception' : selectedType === 'anime' ? 'Attack on Titan' : 'Breaking Bad'}`}
                    className="w-full bg-gray-700/50 border border-gray-600 rounded-xl px-6 py-4 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all duration-300"
                    onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
                  />
                  <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                </div>

                <button
                  onClick={handleAnalyze}
                  disabled={!contentName.trim()}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white font-bold py-4 px-8 rounded-xl transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-cyan-400/30"
                >
                  <span className="flex items-center justify-center gap-2">
                    <Search className="w-5 h-5" />
                    Analyze with Gemini AI
                  </span>
                </button>
              </div>

              {/* Sample Results Hint */}
              <div className="mt-8 text-center">
                <p className="text-gray-400 text-sm mb-2">Try these examples:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {['Attack on Titan', 'Breaking Bad', 'Inception'].map((example) => (
                    <button
                      key={example}
                      onClick={() => setContentName(example)}
                      className="px-3 py-1 bg-gray-700/50 text-gray-300 rounded-full text-sm hover:bg-cyan-500/20 hover:text-cyan-400 transition-colors"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;