import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  CACHE_SIZE_UNLIMITED,
  connectFirestoreEmulator,
  doc,
  getDoc,
  enableNetwork,
  disableNetwork
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCKZpHRAm1W6lQddnArZo6Onxiwfngty6Y",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "secteur-1.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "secteur-1",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "secteur-1.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "568304445766",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:568304445766:web:274405f81b2f432b80dd47"
};

// Debug: Log Firebase config
console.log('Initializing Firebase with config:', {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  apiKey: firebaseConfig.apiKey.substring(0, 10) + '...'
});

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Firebase uses its own networking - don't intercept fetch

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);

// Initialize Cloud Firestore with persistent cache and better network compatibility
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    cacheSizeBytes: CACHE_SIZE_UNLIMITED,
    tabManager: persistentMultipleTabManager()
  }),
  experimentalAutoDetectLongPolling: true
});

// Test Firebase connectivity with retry logic
export const testFirebaseConnection = async (retryCount = 0): Promise<{ success: boolean; error?: string }> => {
  const maxRetries = 3;
  // Use longer timeout for deployed environments (30 seconds)
  const timeout = retryCount === 0 ? 30000 : 20000;

  try {
    if (retryCount === 0) {
      console.log(`🔗 Testing Firebase connection (timeout: ${timeout}ms)...`);
    }

    // First check if we're online
    if (!navigator.onLine) {
      return { success: false, error: 'Device is offline' };
    }

    // Test Firestore connection using a valid collection name
    const testDoc = doc(db, 'app_config', 'connection_test');

    // Create timeout promise with longer delay for deployed environments
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Connection timeout')), timeout);
    });

    const connectionPromise = getDoc(testDoc);
    const result = await Promise.race([connectionPromise, timeoutPromise]);

    console.log('✅ Firebase connection: SUCCESS');
    return { success: true };
  } catch (error: any) {
    // Only log errors on first attempt to reduce noise
    if (retryCount === 0) {
      console.error('❌ Firebase connection test failed:', error?.message || error);
    }
    // Only show detailed error info on first attempt
    if (retryCount === 0) {
      console.error('Error details:', {
        code: error?.code || 'unknown',
        message: error?.message || 'No message',
        name: error?.name || 'Unknown Error'
      });
    }

    // Handle specific error cases
    if (error.code === 'permission-denied') {
      console.error('🔐 Permission denied - Firestore rules may not be deployed');
      return {
        success: false,
        error: 'Firestore rules not deployed. Deploy rules via Firebase Console.'
      };
    }

    if (error.code === 'failed-precondition') {
      console.error('⚠️ Firestore database not initialized');
      return {
        success: false,
        error: 'Firestore database not created - please initialize database in Firebase Console'
      };
    }

    if (error.code === 'unavailable') {
      console.warn('🔄 Firebase backend temporarily unavailable');
      return {
        success: false,
        error: 'Firebase backend temporarily unavailable. Client will operate in offline mode.'
      };
    }

    let errorMessage = 'Connection failed';
    if (error.code) {
      errorMessage = `Firebase error: ${error.code}`;
    } else if (error.message?.includes('timeout')) {
      console.warn('⏱️ Connection timeout - this may be normal on slow networks or deployed environments');
      // On deployed environments, timeouts are common - treat as warning not error
      errorMessage = 'Connection timeout - retrying in background (may take a moment)';
    } else if (error.message?.includes('fetch') || error.message?.includes('Failed to fetch')) {
      if (retryCount === 0) {
        console.warn('⚠️ Network connectivity issue detected');
      }
      errorMessage = 'Network connectivity issue - check your internet connection';
    } else if (error.name === 'TypeError' && error.message?.includes('fetch')) {
      errorMessage = 'Network error - try refreshing the page';
    }

    // Retry on fetch failures (transient network issues) but with longer delay
    if ((error.message?.includes('fetch') || error.message?.includes('Failed to fetch') || error.message?.includes('timeout')) && retryCount < maxRetries) {
      if (retryCount === 0) {
        console.log(`🔄 Retrying connection test (attempt ${retryCount + 2}/${maxRetries + 1})...`);
      }
      // Exponential backoff: 3s, 5s, 7s
      const delayMs = 3000 + (retryCount * 2000);
      await new Promise(resolve => setTimeout(resolve, delayMs));
      return testFirebaseConnection(retryCount + 1);
    }

    return { success: false, error: errorMessage };
  }
};

// Connection recovery utility
export const attemptConnectionRecovery = async () => {
  console.log('🔄 Attempting connection recovery...');

  try {
    // Try to re-enable network if it was disabled
    await enableNetwork(db);
    console.log('📡 Network re-enabled for Firestore');
  } catch (error) {
    console.log('Network was already enabled or error enabling:', error);
  }

  // Test actual Firestore connection (with longer timeout for deployed envs)
  const result = await testFirebaseConnection();

  if (result.success) {
    console.log('✅ Connection recovered successfully');
  } else {
    console.warn('⚠️ Connection recovery incomplete:', result.error);
    // Still return success because we can operate in offline mode
    return { success: true, message: 'Operating in offline mode' };
  }

  return result;
};

// Force offline mode utility
export const forceOfflineMode = async () => {
  try {
    await disableNetwork(db);
    console.log('📴 Firestore forced into offline mode');
    return { success: true };
  } catch (error: any) {
    console.error('Failed to disable network:', error);
    return { success: false, error: error.message };
  }
};

// Force online mode utility
export const forceOnlineMode = async () => {
  try {
    await enableNetwork(db);
    console.log('📡 Firestore forced into online mode');
    return { success: true };
  } catch (error: any) {
    console.error('Failed to enable network:', error);
    return { success: false, error: error.message };
  }
};

// Auto attempt recovery when the browser regains connectivity
if (typeof window !== 'undefined') {
  // Listen for online event
  window.addEventListener('online', () => {
    console.log('🌐 Browser came online - attempting Firestore recovery...');
    attemptConnectionRecovery().then((res) => {
      if (res.success) {
        console.log('✅ Firestore reconnected after coming online');
      } else {
        console.log('⚠️ Firestore recovery attempt made (may complete in background):', res.error);
      }
    }).catch(err => {
      console.warn('Recovery attempt error:', err);
    });
  });

  // Background connection monitor (checks every 30 seconds)
  let connectionMonitorInterval: NodeJS.Timeout | null = null;
  let lastConnectionStatus = true;

  const startConnectionMonitor = () => {
    if (connectionMonitorInterval) return; // Already running

    connectionMonitorInterval = setInterval(async () => {
      try {
        // Silently test connection
        const result = await testFirebaseConnection();

        // If connection status changed from offline to online, attempt recovery
        if (!lastConnectionStatus && result.success) {
          console.log('📊 Connection monitor detected recovery - re-enabling network');
          await enableNetwork(db);
        }

        lastConnectionStatus = result.success;
      } catch (error) {
        console.warn('Connection monitor error:', error);
      }
    }, 30000); // Check every 30 seconds
  };

  // Start monitoring after a small delay
  setTimeout(startConnectionMonitor, 5000);

  // Stop monitoring when page unloads
  window.addEventListener('beforeunload', () => {
    if (connectionMonitorInterval) {
      clearInterval(connectionMonitorInterval);
      connectionMonitorInterval = null;
    }
  });
}

// Emergency recovery - clear cache and reload
export const emergencyFirebaseRecovery = () => {
  console.log('🚨 Emergency Firebase recovery - clearing cache and reloading...');

  // Clear localStorage
  try {
    localStorage.clear();
  } catch (e) {
    console.log('Could not clear localStorage:', e);
  }

  // Clear sessionStorage
  try {
    sessionStorage.clear();
  } catch (e) {
    console.log('Could not clear sessionStorage:', e);
  }

  // Force reload the page
  window.location.reload();
};

// Nuclear option - aggressive recovery
export const aggressiveFirebaseRecovery = () => {
  console.log('☢️ Aggressive Firebase recovery - nuclear option...');

  return new Promise<void>((resolve) => {
    // Clear all possible storage
    const clearStorage = async () => {
      try {
        // Clear all storage types
        localStorage.clear();
        sessionStorage.clear();

        // Clear IndexedDB
        if ('indexedDB' in window) {
          const dbs = await indexedDB.databases();
          await Promise.all(
            dbs.map(db => {
              return new Promise<void>((resolve, reject) => {
                const deleteReq = indexedDB.deleteDatabase(db.name!);
                deleteReq.onsuccess = () => resolve();
                deleteReq.onerror = () => reject(deleteReq.error);
              });
            })
          );
        }

        // Clear service worker cache
        if ('serviceWorker' in navigator) {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(registrations.map(reg => reg.unregister()));
        }

        // Clear all caches
        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(cacheNames.map(name => caches.delete(name)));
        }

        console.log('✅ All storage cleared');
        resolve();
      } catch (error) {
        console.error('Storage clearing failed:', error);
        resolve(); // Continue anyway
      }
    };

    clearStorage().then(() => {
      // Force reload with cache busting
      const url = new URL(window.location.href);
      url.searchParams.set('cache_bust', Date.now().toString());
      url.searchParams.set('force_reload', 'true');
      window.location.href = url.toString();
    });
  });
};

export default app;
