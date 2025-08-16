import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';
import { SERVER_URL } from '../config/ip-config';

export const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState([]); // array of property IDs
  const [favoriteProperties, setFavoriteProperties] = useState([]); // array of property objects
  const [loading, setLoading] = useState(false); // Start as false, don't block startup
  const [initialized, setInitialized] = useState(false);

  // Helper to fetch full property objects for given IDs
  const fetchFavoriteProperties = async (ids) => {
    if (!ids || ids.length === 0) {
      setFavoriteProperties([]);
      return;
    }
    try {
      const response = await axios.post(`${SERVER_URL}/api/properties/getByIds`, {
        propertyIds: ids
      });
      // Only keep properties that still exist (have a valid _id)
      const validProperties = Array.isArray(response.data) ? response.data.filter(p => p && p._id) : [];
      setFavoriteProperties(validProperties);
    } catch (error) {
      console.error('Error fetching favorite properties:', error);
      setFavoriteProperties([]);
    }
  };

  // DON'T load favorites on startup - this blocks app for 30+ seconds!
  // Initialize on-demand when user actually accesses favorites
  // This prevents blocking app startup
  
  // Initialize favorites when actually needed (lazy loading)
  const initializeFavorites = async () => {
    if (initialized) return; // Already initialized
    
    setLoading(true);
    try {
      console.log('❤️ Initializing favorites (lazy load)...');
      const response = await axios.get(`${SERVER_URL}/api/properties/favorites`, {
        timeout: 8000 // Reasonable timeout
      });
      const properties = Array.isArray(response.data) ? response.data.filter(p => p && p._id) : [];
      const ids = properties.map(p => p._id);
      setFavorites(ids);
      setFavoriteProperties(properties);
      setInitialized(true);
      console.log(`✅ Favorites loaded: ${ids.length} items`);
    } catch (error) {
      console.error('❌ Error fetching favorites from backend:', error);
      setFavorites([]);
      setFavoriteProperties([]);
      setInitialized(true); // Still mark as initialized to avoid retries
    } finally {
      setLoading(false);
    }
  };

  // Check if a property is in favorites
  const isFavorite = (propertyId) => {
    // Trigger lazy initialization on first access
    if (!initialized && !loading) {
      initializeFavorites();
    }
    return favorites.includes(propertyId);
  };

  // Toggle a property in favorites (sync with backend and update both arrays)
  const toggleFavorite = async (propertyId) => {
    try {
      let updatedFavorites, updatedProperties;
      if (isFavorite(propertyId)) {
        // Remove from backend
        await axios.delete(`${SERVER_URL}/api/properties/${propertyId}/favorite`);
        updatedFavorites = favorites.filter(id => id !== propertyId);
        setFavorites(updatedFavorites);
        // Remove from property objects
        updatedProperties = favoriteProperties.filter(p => p._id !== propertyId);
        setFavoriteProperties(updatedProperties);
        return false; // removed
      } else {
        // Add to backend
        await axios.post(`${SERVER_URL}/api/properties/${propertyId}/favorite`);
        updatedFavorites = [...favorites, propertyId];
        setFavorites(updatedFavorites);
        // Fetch and add the new property object
        const propRes = await axios.get(`${SERVER_URL}/api/properties/${propertyId}`);
        if (propRes.data && propRes.data._id) {
          setFavoriteProperties([...favoriteProperties, propRes.data]);
        } else {
          // fallback: refetch all
          fetchFavoriteProperties(updatedFavorites);
        }
        return true; // added
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      return isFavorite(propertyId); // fallback to current state
    }
  };

  // Manual reload of favorites from backend (for screens to call after add/remove)
  const reloadFavorites = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${SERVER_URL}/api/properties/favorites`);
      const properties = Array.isArray(response.data) ? response.data.filter(p => p && p._id) : [];
      const ids = properties.map(p => p._id);
      setFavorites(ids);
      setFavoriteProperties(properties);
    } catch (error) {
      console.error('Error reloading favorites from backend:', error);
      setFavorites([]);
      setFavoriteProperties([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch all favorite properties (manual, returns array)
  const getFavoriteProperties = async () => {
    try {
      const response = await axios.post(`${SERVER_URL}/api/properties/getByIds`, {
        propertyIds: favorites
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching favorite properties:', error);
      return [];
    }
  };

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        favoriteProperties,
        isFavorite,
        toggleFavorite,
        setFavoriteProperties,
        loading,
        initializeFavorites,
        initialized,
        reloadFavorites,
        loading
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};
