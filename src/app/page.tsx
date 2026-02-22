'use client';

import { useState, useEffect, useRef } from 'react';
import { FiSearch as Search } from "react-icons/fi";
export default function Home() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);

  // ❗ NEW: Clear results when query becomes empty
  useEffect(() => {
    if (query.trim() === "") {
      setResults([]);
      setError(null);
    }
  }, [query]);

  // Fetch autocomplete suggestions
  useEffect(() => {
    if (query.length >= 2) {
      const fetchSuggestions = async () => {
        try {
          const res = await fetch(
            `http://localhost:8080/api/search?suggest=${encodeURIComponent(query)}`
          );
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          setSuggestions(data.suggestions || []);
          setError(null);
        } catch (err) {
          console.error('Suggestions fetch error:', err);
          setSuggestions([]);
          setError('Failed to load suggestions');
        }
      };
      fetchSuggestions();
    } else {
      setSuggestions([]);
    }
  }, [query]);

  // Hide dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setSuggestions([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Perform search
  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    setError(null);
    setQuery(searchQuery);
    setSuggestions([]);

    try {
      const res = await fetch(
        `http://localhost:8080/api/search?q=${encodeURIComponent(searchQuery)}`
      );
      if (!res.ok) throw new Error(`Search failed: ${res.status}`);
      const data = await res.json();
      setResults(data.results || []);
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to fetch results. Is the backend running?');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    setSuggestions([]);
    handleSearch(suggestion);
  };

  const formatRelevance = (score: number) => {
    return (score * 100).toFixed(1) + '%';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col items-center justify-center px-4 py-12">
      <h1 className="text-6xl md:text-7xl font-bold text-blue-700 mb-16 tracking-tight">
        ATMX
      </h1>

      <div className="w-full max-w-3xl relative" ref={searchContainerRef}>
        <div className="flex items-center bg-white rounded-full shadow-2xl border border-gray-200 hover:shadow-3xl transition-all duration-300">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch(query)}
            placeholder="Search the web..."
            className="w-full px-10 py-6 text-xl md:text-2xl text-gray-800 outline-none rounded-full"
            autoFocus
          />
          <button
            onClick={() => handleSearch(query)}
            className="pr-10 text-blue-600 hover:text-blue-800 transition-colors"
          >
            <Search size={32} />
          </button>
        </div>

        {suggestions.length > 0 && (
          <div className="absolute w-full mt-3 bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden z-50">
            {suggestions.map((suggestion, index) => (
              <div
                key={index}
                className="px-10 py-4 hover:bg-blue-50 cursor-pointer transition-colors flex items-center"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSuggestionClick(suggestion)}
              >
                <Search size={20} className="text-gray-500 mr-4" />
                <span className="text-lg text-gray-800">{suggestion}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-8 text-red-600 text-center text-lg">{error}</div>
      )}

      {loading && (
        <div className="mt-20 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-600"></div>
          <p className="mt-6 text-xl text-gray-600">Searching...</p>
        </div>
      )}

      {results.length > 0 && !loading && (
        <div className="mt-20 w-full max-w-4xl">
          <p className="text-gray-600 mb-8 text-center">
            Found {results.length} results for "{query}"
          </p>
          <div className="space-y-8">
            
{results.map((result: any, index: number) => (
  <div 
    key={index} 
    className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100"
  >
    <a
      href={result.url} 
      target="_blank"
      rel="noopener noreferrer"
      className="text-2xl font-semibold text-blue-700 hover:underline block"
    >
      {result.title || 'Untitled Page'}
    </a>
    
    <p className="text-green-700 text-lg mt-2 break-all">
      {result.url} 
    </p>
    <p className="text-gray-600 mt-4 text-sm">
      Relevance:{' '}
      <span className="font-medium text-blue-700">
        {formatRelevance(result.score)}
      </span>
    </p>
  </div>
))}
          </div>
        </div>
      )}

      {results.length === 0 && query && !loading && !error && (
        <div className="mt-20 text-center">
          <p className="text-2xl text-gray-600">No results found for "{query}"</p>
          <p className="text-lg text-gray-500 mt-4">
            Try different keywords or check if backend is running
          </p>
        </div>
      )}
    </div>
  );
}
