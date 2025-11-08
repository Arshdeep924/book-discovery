import React, { useState, useEffect } from 'react';
import { Search, BookOpen, Star, Heart, User, LogOut, Filter, X, Menu, TrendingUp, Calendar, Tag } from 'lucide-react';

const BookDiscoveryApp = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [selectedBook, setSelectedBook] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [reviews, setReviews] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [bestBooksView, setBestBooksView] = useState('year');
  
  const [filters, setFilters] = useState({
    year: '',
    author: '',
    minRating: 0,
    maxPages: '',
    minPages: ''
  });

  const topicsList = [
    'Self Improvement', 'Financial Literacy', 'Business', 'Psychology',
    'Leadership', 'Productivity', 'Health & Wellness', 'Biography',
    'Technology', 'Fiction', 'Science', 'History', 'Philosophy',
    'Marketing', 'Investing', 'Entrepreneurship'
  ];

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await window.storage.get('current-user');
      if (userData) {
        setUser(JSON.parse(userData.value));
      }
      
      const favsData = await window.storage.get('favorites');
      if (favsData) {
        setFavorites(JSON.parse(favsData.value));
      }
      
      const reviewsData = await window.storage.get('reviews');
      if (reviewsData) {
        setReviews(JSON.parse(reviewsData.value));
      }
    } catch (error) {
      console.log('No existing user data');
    }
  };

  const saveUserData = async () => {
    try {
      if (user) {
        await window.storage.set('current-user', JSON.stringify(user));
      }
      await window.storage.set('favorites', JSON.stringify(favorites));
      await window.storage.set('reviews', JSON.stringify(reviews));
    } catch (error) {
      console.error('Error saving data:', error);
    }
  };

  useEffect(() => {
    saveUserData();
  }, [user, favorites, reviews]);

  useEffect(() => {
    if (searchQuery.length > 1) {
      const topicSuggestions = topicsList
        .filter(topic => topic.toLowerCase().includes(searchQuery.toLowerCase()))
        .slice(0, 5)
        .map(topic => ({ type: 'topic', text: topic }));
      
      setSuggestions(topicSuggestions);
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  }, [searchQuery]);

  const handleSearch = async () => {
    if (selectedTopics.length === 0 && !searchQuery) return;
    
    setLoading(true);
    setCurrentPage('results');
    
    try {
      const query = selectedTopics.length > 0 
        ? selectedTopics.join('+') 
        : searchQuery;
      
      const actualResponse = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20`
      );
      
      const data = await actualResponse.json();
      let books = data.items || [];
      
      if (filters.year) {
        books = books.filter(book => 
          book.volumeInfo.publishedDate && book.volumeInfo.publishedDate.includes(filters.year)
        );
      }
      
      if (filters.author) {
        books = books.filter(book =>
          book.volumeInfo.authors && book.volumeInfo.authors.some(author => 
            author.toLowerCase().includes(filters.author.toLowerCase())
          )
        );
      }
      
      if (filters.minRating > 0) {
        books = books.filter(book =>
          (book.volumeInfo.averageRating || 0) >= filters.minRating
        );
      }
      
      if (filters.minPages) {
        books = books.filter(book =>
          (book.volumeInfo.pageCount || 0) >= parseInt(filters.minPages)
        );
      }
      
      if (filters.maxPages) {
        books = books.filter(book =>
          (book.volumeInfo.pageCount || 0) <= parseInt(filters.maxPages)
        );
      }
      
      setSearchResults(books);
    } catch (error) {
      console.error('Search error:', error);
    }
    
    setLoading(false);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    
    if (authMode === 'signup') {
      const name = e.target.name.value;
      setUser({ email, name });
      setShowAuthModal(false);
    } else {
      setUser({ email, name: email.split('@')[0] });
      setShowAuthModal(false);
    }
  };

  const toggleFavorite = (book) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    
    const bookId = book.id;
    if (favorites.some(fav => fav.id === bookId)) {
      setFavorites(favorites.filter(fav => fav.id !== bookId));
    } else {
      setFavorites([...favorites, book]);
    }
  };

  const addReview = (bookId, rating, text) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    
    const newReview = {
      user: user.name,
      rating,
      text,
      date: new Date().toISOString()
    };
    
    setReviews({
      ...reviews,
      [bookId]: [...(reviews[bookId] || []), newReview]
    });
  };

  const BookCard = ({ book, onClick }) => {
    const isFavorite = favorites.some(fav => fav.id === book.id);
    const bookReviews = reviews[book.id] || [];
    const avgRating = bookReviews.length > 0
      ? bookReviews.reduce((sum, r) => sum + r.rating, 0) / bookReviews.length
      : book.volumeInfo.averageRating || 0;

    return (
      <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow border-2 border-gray-100 cursor-pointer">
        <div className="relative">
          <img
            src={book.volumeInfo.imageLinks?.thumbnail || '/api/placeholder/128/192'}
            alt={book.volumeInfo.title}
            className="w-full h-64 object-cover"
            onClick={() => onClick(book)}
          />
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(book);
            }}
            className="absolute top-2 right-2 bg-white rounded-full p-2 shadow-lg hover:scale-110 transition"
          >
            <Heart className={`w-5 h-5 ${isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
          </button>
        </div>
        
        <div className="p-4" onClick={() => onClick(book)}>
          <h3 className="font-bold text-lg mb-2 text-gray-900 line-clamp-2">
            {book.volumeInfo.title}
          </h3>
          <p className="text-sm text-gray-600 mb-2">
            {book.volumeInfo.authors?.join(', ') || 'Unknown Author'}
          </p>
          
          <div className="flex items-center gap-2 mb-2">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    i < Math.round(avgRating)
                      ? 'fill-yellow-400 text-yellow-400'
                      : 'text-gray-300'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm text-gray-600">
              {avgRating.toFixed(1)}
            </span>
          </div>
          
          <p className="text-sm text-gray-700 line-clamp-3 mb-3">
            {book.volumeInfo.description || 'No description available'}
          </p>
          
          <button className="w-full bg-red-500 text-white py-2 rounded-lg hover:bg-red-600 transition">
            View Details
          </button>
        </div>
      </div>
    );
  };

  const BookDetailModal = ({ book, onClose }) => {
    const [newReview, setNewReview] = useState({ rating: 5, text: '' });
    const [showAllReviews, setShowAllReviews] = useState(false);
    const bookReviews = reviews[book.id] || [];
    const displayReviews = showAllReviews ? bookReviews : bookReviews.slice(0, 2);

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center z-10">
            <h2 className="text-2xl font-bold text-gray-900">Book Details</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="p-6">
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <img
                  src={book.volumeInfo.imageLinks?.thumbnail || '/api/placeholder/200/300'}
                  alt={book.volumeInfo.title}
                  className="w-full rounded-lg shadow-lg"
                />
              </div>
              
              <div className="md:col-span-2">
                <h1 className="text-3xl font-bold mb-2 text-gray-900">
                  {book.volumeInfo.title}
                </h1>
                <p className="text-xl text-gray-600 mb-4">
                  by {book.volumeInfo.authors?.join(', ') || 'Unknown'}
                </p>
                
                <div className="flex gap-4 mb-4 flex-wrap">
                  <span className="text-sm text-gray-600">
                    Published: {book.volumeInfo.publishedDate || 'N/A'}
                  </span>
                  <span className="text-sm text-gray-600">
                    Pages: {book.volumeInfo.pageCount || 'N/A'}
                  </span>
                </div>
                
                <h3 className="font-bold text-lg mb-2 text-red-500">Description</h3>
                <p className="text-gray-700 mb-4 leading-relaxed">
                  {book.volumeInfo.description || 'No description available'}
                </p>
                
                <h3 className="font-bold text-lg mb-2 text-red-500">Purchase Links</h3>
                <div className="flex flex-wrap gap-3 mb-6">
                  <a
                    href={`https://www.amazon.com/s?k=${encodeURIComponent(book.volumeInfo.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-yellow-500 text-white px-6 py-2 rounded-lg hover:bg-yellow-600 transition"
                  >
                    Amazon
                  </a>
                  <a
                    href={`https://www.barnesandnoble.com/s/${encodeURIComponent(book.volumeInfo.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-green-700 text-white px-6 py-2 rounded-lg hover:bg-green-800 transition"
                  >
                    Barnes & Noble
                  </a>
                  <a
                    href={book.volumeInfo.infoLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
                  >
                    Google Books
                  </a>
                </div>
              </div>
            </div>
            
            <div className="mt-8 border-t pt-6">
              <h3 className="font-bold text-xl mb-4 text-red-500">Reviews</h3>
              
              {user && (
                <div className="bg-gray-50 p-4 rounded-lg mb-6">
                  <h4 className="font-semibold mb-3">Add Your Review</h4>
                  <div className="flex gap-2 mb-3">
                    {[1, 2, 3, 4, 5].map(rating => (
                      <Star
                        key={rating}
                        className={`w-6 h-6 cursor-pointer ${
                          rating <= newReview.rating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        }`}
                        onClick={() => setNewReview({ ...newReview, rating })}
                      />
                    ))}
                  </div>
                  <textarea
                    className="w-full p-3 border rounded-lg mb-3"
                    rows="3"
                    placeholder="Write your review..."
                    value={newReview.text}
                    onChange={(e) => setNewReview({ ...newReview, text: e.target.value })}
                  />
                  <button
                    onClick={() => {
                      if (newReview.text.trim()) {
                        addReview(book.id, newReview.rating, newReview.text);
                        setNewReview({ rating: 5, text: '' });
                      }
                    }}
                    className="bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600"
                  >
                    Submit Review
                  </button>
                </div>
              )}
              
              {bookReviews.length === 0 && (
                <p className="text-gray-500 italic">No reviews yet. Be the first to review!</p>
              )}
              
              <div className="space-y-4">
                {displayReviews.map((review, idx) => (
                  <div key={idx} className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold">{review.user}</span>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < review.rating
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-700">{review.text}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(review.date).toLocaleDateString()}
                    </p>
                  </div>
                ))}
                
                {bookReviews.length > 2 && !showAllReviews && (
                  <button
                    onClick={() => setShowAllReviews(true)}
                    className="text-red-500 font-semibold hover:underline"
                  >
                    Show More Reviews ({bookReviews.length - 2} more)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-amber-50 relative overflow-hidden">
      <div className="fixed inset-0 opacity-5 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <BookOpen
            key={i}
            className="absolute text-amber-900"
            style={{
              width: Math.random() * 60 + 40,
              height: Math.random() * 60 + 40,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              transform: `rotate(${Math.random() * 360}deg)`
            }}
          />
        ))}
      </div>

      <header className="bg-black text-amber-50 shadow-lg relative z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-red-500" />
              <h1 className="text-2xl font-bold">BookFinder</h1>
            </div>
            
            <button
              className="md:hidden text-amber-50"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu className="w-6 h-6" />
            </button>
            
            <nav className={`${mobileMenuOpen ? 'block' : 'hidden'} md:flex gap-6 absolute md:relative top-full left-0 right-0 bg-black md:bg-transparent p-4 md:p-0`}>
              <button
                onClick={() => { setCurrentPage('home'); setMobileMenuOpen(false); }}
                className="block md:inline hover:text-red-500 transition mb-2 md:mb-0"
              >
                Home
              </button>
              <button
                onClick={() => { setCurrentPage('best'); setMobileMenuOpen(false); }}
                className="block md:inline hover:text-red-500 transition mb-2 md:mb-0"
              >
                Best Books
              </button>
              {user && (
                <button
                  onClick={() => { setCurrentPage('favorites'); setMobileMenuOpen(false); }}
                  className="block md:inline hover:text-red-500 transition mb-2 md:mb-0"
                >
                  My Favorites
                </button>
              )}
              {user ? (
                <button
                  onClick={() => { setUser(null); setMobileMenuOpen(false); }}
                  className="flex items-center gap-2 hover:text-red-500 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout ({user.name})
                </button>
              ) : (
                <button
                  onClick={() => { setShowAuthModal(true); setMobileMenuOpen(false); }}
                  className="flex items-center gap-2 hover:text-red-500 transition"
                >
                  <User className="w-4 h-4" />
                  Login
                </button>
              )}
            </nav>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 relative z-10">
        {currentPage === 'home' && (
          <div>
            <div className="max-w-4xl mx-auto mb-12">
              <h2 className="text-4xl md:text-5xl font-bold text-center mb-4 text-gray-900">
                Discover Your Next Great Read
              </h2>
              <p className="text-center text-gray-700 text-lg mb-8">
                Search by topics, get personalized recommendations, and find books that inspire you
              </p>
              
              <div className="relative mb-6">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      placeholder="Search by book title or topic..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                      className="w-full px-4 py-3 pr-10 rounded-lg border-2 border-gray-300 focus:border-red-500 focus:outline-none"
                    />
                    <Search className="absolute right-3 top-3.5 w-5 h-5 text-gray-400" />
                    
                    {showSuggestions && suggestions.length > 0 && (
                      <div className="absolute top-full mt-2 w-full bg-white border-2 border-gray-200 rounded-lg shadow-lg z-20">
                        {suggestions.map((suggestion, idx) => (
                          <div
                            key={idx}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer flex items-center gap-2"
                            onClick={() => {
                              if (!selectedTopics.includes(suggestion.text)) {
                                setSelectedTopics([...selectedTopics, suggestion.text]);
                              }
                              setSearchQuery('');
                              setShowSuggestions(false);
                            }}
                          >
                            <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Topic</span>
                            <span>{suggestion.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleSearch}
                    className="bg-red-500 text-white px-8 py-3 rounded-lg hover:bg-red-600 transition font-semibold"
                  >
                    Search
                  </button>
                </div>
              </div>
              
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <label className="font-semibold text-red-500">Select Topics:</label>
                  {selectedTopics.length > 0 && (
                    <button
                      onClick={() => setSelectedTopics([])}
                      className="text-sm text-gray-600 hover:text-red-500"
                    >
                      Clear All
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {topicsList.map(topic => (
                    <button
                      key={topic}
                      onClick={() => {
                        if (selectedTopics.includes(topic)) {
                          setSelectedTopics(selectedTopics.filter(t => t !== topic));
                        } else {
                          setSelectedTopics([...selectedTopics, topic]);
                        }
                      }}
                      className={`px-4 py-2 rounded-full transition ${
                        selectedTopics.includes(topic)
                          ? 'bg-red-500 text-white'
                          : 'bg-white text-gray-700 border-2 border-gray-300 hover:border-red-500'
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-6 h-6 text-red-500" />
                <h3 className="text-2xl font-bold text-gray-900">Trending Topics</h3>
              </div>
              <div className="flex flex-wrap gap-3">
                {['Self Improvement', 'Business', 'Psychology', 'Financial Literacy'].map(topic => (
                  <button
                    key={topic}
                    onClick={() => {
                      setSelectedTopics([topic]);
                      setTimeout(handleSearch, 100);
                    }}
                    className="bg-white px-6 py-3 rounded-lg border-2 border-red-200 hover:bg-red-50 transition shadow-sm"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {currentPage === 'results' && (
          <div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
              <h2 className="text-3xl font-bold text-gray-900">
                Search Results ({searchResults.length})
              </h2>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg border-2 border-gray-300 hover:border-red-500"
              >
                <Filter className="w-5 h-5" />
                Filters
              </button>
            </div>
            
            {showFilters && (
              <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-2 border-gray-200">
                <h3 className="font-bold text-lg mb-4 text-red-500">Filter Results</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <input
                    type="text"
                    placeholder="Publication Year"
                    value={filters.year}
                    onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                    className="px-3 py-2 border rounded-lg focus:border-red-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Author Name"
                    value={filters.author}
                    onChange={(e) => setFilters({ ...filters, author: e.target.value })}
                    className="px-3 py-2 border rounded-lg focus:border-red-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Min Rating"
                    min="0"
                    max="5"
                    step="0.5"
                    value={filters.minRating}
                    onChange={(e) => setFilters({ ...filters, minRating: parseFloat(e.target.value) || 0 })}
                    className="px-3 py-2 border rounded-lg focus:border-red-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Min Pages"
                    value={filters.minPages}
                    onChange={(e) => setFilters({ ...filters, minPages: e.target.value })}
                    className="px-3 py-2 border rounded-lg focus:border-red-500 focus:outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Max Pages"
                    value={filters.maxPages}
                    onChange={(e) => setFilters({ ...filters, maxPages: e.target.value })}
                    className="px-3 py-2 border rounded-lg focus:border-red-500 focus:outline-none"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  className="mt-4 bg-red-500 text-white px-6 py-2 rounded-lg hover:bg-red-600"
                >
                  Apply Filters
                </button>
              </div>
            )}
            
            {loading ? (
              <div className="text-center py-20">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-red-500 mx-auto"></div>
                <p className="mt-4 text-gray-600">Searching for books...</p>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="text-center py-20">
                <BookOpen className="w-20 h-20 text-gray-400 mx-auto mb-4" />
                <p className="text-xl text-gray-600">No books found. Try different search terms!</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {searchResults.map(book => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onClick={setSelectedBook}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {currentPage === 'best' && (
          <div>
            <h2 className="text-3xl font-bold mb-6 text-gray-900">Best Rated Books</h2>
            <div className="bg-white rounded-lg shadow-md p-6 mb-6 border-2 border-gray-200">
              <div className="flex gap-4 mb-6 flex-wrap">
                <button
                  onClick={() => setBestBooksView('year')}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg transition ${
                    bestBooksView === 'year'
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Calendar className="w-5 h-5" />
                  By Year
                </button>
                <button
                  onClick={() => setBestBooksView('domain')}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg transition ${
                    bestBooksView === 'domain'
                      ? 'bg-red-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  <Tag className="w-5 h-5" />
                  By Domain
                </button>
              </div>
              
              {bestBooksView === 'year' ? (
                <div>
                  <h3 className="text-xl font-bold mb-4 text-red-500">Select Year</h3>
                  <div className="flex flex-wrap gap-3 mb-6">
                    {['2024', '2023', '2022', '2021', '2020'].map(year => (
                      <button
                        key={year}
                        onClick={() => {
                          setFilters({ ...filters, year });
                          setSelectedTopics([]);
                          setSearchQuery('best books ' + year);
                          setTimeout(handleSearch, 100);
                        }}
                        className="px-6 py-3 bg-gray-100 hover:bg-red-500 hover:text-white rounded-lg transition"
                      >
                        {year}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <h3 className="text-xl font-bold mb-4 text-red-500">Select Domain</h3>
                  <div className="flex flex-wrap gap-3">
                    {topicsList.map(topic => (
                      <button
                        key={topic}
                        onClick={() => {
                          setSelectedTopics([topic]);
                          setFilters({ ...filters, minRating: 4 });
                          setTimeout(handleSearch, 100);
                        }}
                        className="px-6 py-3 bg-gray-100 hover:bg-red-500 hover:text-white rounded-lg transition"
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {currentPage === 'favorites' && (
          <div>
            <h2 className="text-3xl font-bold mb-6 text-gray-900">My Favorites</h2>
            {favorites.length === 0 ? (
              <div className="text-center py-20">
                <Heart className="w-20 h-20 text-gray-400 mx-auto mb-4" />
                <p className="text-xl text-gray-600">No favorites yet. Start adding books you love!</p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {favorites.map(book => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onClick={setSelectedBook}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {selectedBook && (
        <BookDetailModal book={selectedBook} onClose={() => setSelectedBook(null)} />
      )}

      {showAuthModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {authMode === 'login' ? 'Login' : 'Sign Up'}
              </h2>
              <button onClick={() => setShowAuthModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleAuth} className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-sm font-semibold mb-2 text-gray-700">Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none"
                    placeholder="Your name"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Email</label>
                <input
                  type="email"
                  name="email"
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none"
                  placeholder="your@email.com"
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold mb-2 text-gray-700">Password</label>
                <input
                  type="password"
                  name="password"
                  required
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>
              
              <button
                type="submit"
                className="w-full bg-red-500 text-white py-3 rounded-lg hover:bg-red-600 transition font-semibold"
              >
                {authMode === 'login' ? 'Login' : 'Sign Up'}
              </button>
            </form>
            
            <div className="mt-4 text-center">
              <button
                onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                className="text-red-500 hover:underline"
              >
                {authMode === 'login' 
                  ? "Don't have an account? Sign up" 
                  : 'Already have an account? Login'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookDiscoveryApp;