import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import Voice from '@react-native-voice/voice';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';

const VoiceSearch = ({ onSearch, onClose }) => {
  const [isListening, setIsListening] = useState(false);
  const [recognizedText, setRecognizedText] = useState('');
  const [partialResults, setPartialResults] = useState('');
  const [error, setError] = useState('');
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    Voice.onSpeechStart = onSpeechStart;
    Voice.onSpeechEnd = onSpeechEnd;
    Voice.onSpeechResults = onSpeechResults;
    Voice.onSpeechPartialResults = onSpeechPartialResults;
    Voice.onSpeechError = onSpeechError;

    return () => {
      Voice.destroy().then(Voice.removeAllListeners);
    };
  }, []);

  useEffect(() => {
    if (isListening) {
      startPulseAnimation();
    } else {
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [isListening]);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const onSpeechStart = () => {
    setError('');
    setRecognizedText('');
  };

  const onSpeechEnd = () => {
    setIsListening(false);
  };

  const onSpeechResults = (e) => {
    const text = e.value[0];
    setRecognizedText(text);
    processVoiceCommand(text);
  };

  const onSpeechPartialResults = (e) => {
    setPartialResults(e.value[0]);
  };

  const onSpeechError = (e) => {
    setError(e.error.message);
    setIsListening(false);
  };

  const processVoiceCommand = (text) => {
    // Natural Language Processing for Indian Real Estate context
    const processedQuery = parseNaturalLanguage(text);
    onSearch(processedQuery);
  };

  const parseNaturalLanguage = (text) => {
    const query = text.toLowerCase();
    const filters = {};

    // Price patterns
    const pricePatterns = [
      { regex: /under (\d+) lakhs?/i, key: 'maxPrice', multiplier: 100000 },
      { regex: /below (\d+) lakhs?/i, key: 'maxPrice', multiplier: 100000 },
      { regex: /less than (\d+) lakhs?/i, key: 'maxPrice', multiplier: 100000 },
      { regex: /above (\d+) lakhs?/i, key: 'minPrice', multiplier: 100000 },
      { regex: /more than (\d+) lakhs?/i, key: 'minPrice', multiplier: 100000 },
      { regex: /between (\d+) and (\d+) lakhs?/i, key: 'priceRange', multiplier: 100000 },
    ];

    // BHK patterns
    const bhkMatch = query.match(/(\d)\s*bhk/i);
    if (bhkMatch) {
      filters.bhk = parseInt(bhkMatch[1]);
    }

    // Property type patterns
    const propertyTypes = ['apartment', 'flat', 'house', 'villa', 'plot', 'pg', 'hostel'];
    propertyTypes.forEach(type => {
      if (query.includes(type)) {
        filters.propertyType = type.charAt(0).toUpperCase() + type.slice(1);
      }
    });

    // Location patterns
    const locationWords = query.split(' ').filter(word => 
      word.length > 3 && 
      !['under', 'below', 'above', 'near', 'bhk', 'bedroom', 'lakhs', 'lakh'].includes(word)
    );
    if (locationWords.length > 0) {
      filters.location = locationWords.join(' ');
    }

    // Category (Buy/Rent)
    if (query.includes('rent')) {
      filters.category = 'Rent';
    } else if (query.includes('buy') || query.includes('sale')) {
      filters.category = 'Buy';
    }

    // Parse price
    pricePatterns.forEach(pattern => {
      const match = query.match(pattern.regex);
      if (match) {
        if (pattern.key === 'priceRange') {
          filters.minPrice = parseInt(match[1]) * pattern.multiplier;
          filters.maxPrice = parseInt(match[2]) * pattern.multiplier;
        } else {
          filters[pattern.key] = parseInt(match[1]) * pattern.multiplier;
        }
      }
    });

    // Additional features
    const features = ['parking', 'gym', 'pool', 'furnished', 'unfurnished', 'semi-furnished'];
    features.forEach(feature => {
      if (query.includes(feature)) {
        filters[feature] = true;
      }
    });

    return {
      originalQuery: text,
      filters,
      searchText: text
    };
  };

  const startListening = async () => {
    try {
      setIsListening(true);
      setError('');
      await Voice.start('en-IN'); // Indian English
      // Can also support: hi-IN (Hindi), ta-IN (Tamil), te-IN (Telugu), kn-IN (Kannada)
    } catch (e) {
      setError('Failed to start voice recognition');
      setIsListening(false);
    }
  };

  const stopListening = async () => {
    try {
      await Voice.stop();
      setIsListening(false);
    } catch (e) {
      setError('Failed to stop voice recognition');
    }
  };

  const getDisplayText = () => {
    if (error) return error;
    if (partialResults) return partialResults;
    if (recognizedText) return recognizedText;
    return 'Try saying: "Show 2BHK flats under 50 lakhs near Whitefield"';
  };

  return (
    <Modal
      visible={true}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.content}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={28} color="#666" />
          </TouchableOpacity>

          <Text style={styles.title}>Voice Search</Text>
          <Text style={styles.subtitle}>Speak naturally in English or Hindi</Text>

          <View style={styles.visualizer}>
            {isListening ? (
              <LottieView
                source={require('../assets/animations/voice-wave.json')}
                autoPlay
                loop
                style={styles.waveAnimation}
              />
            ) : (
              <View style={styles.micContainer}>
                <Animated.View style={[styles.pulseCircle, { transform: [{ scale: pulseAnim }] }]}>
                  <TouchableOpacity
                    style={styles.micButton}
                    onPress={isListening ? stopListening : startListening}
                  >
                    <Ionicons 
                      name={isListening ? "mic" : "mic-outline"} 
                      size={40} 
                      color="#fff" 
                    />
                  </TouchableOpacity>
                </Animated.View>
              </View>
            )}
          </View>

          <Text style={styles.recognizedText}>{getDisplayText()}</Text>

          {!isListening && (
            <TouchableOpacity
              style={styles.startButton}
              onPress={startListening}
            >
              <Text style={styles.startButtonText}>
                {recognizedText ? 'Search Again' : 'Start Speaking'}
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.examples}>
            <Text style={styles.examplesTitle}>Example Commands:</Text>
            <Text style={styles.exampleText}>• "2 BHK flat under 30 lakhs in Koramangala"</Text>
            <Text style={styles.exampleText}>• "3 bedroom house for rent near metro station"</Text>
            <Text style={styles.exampleText}>• "PG accommodation in Whitefield below 10000"</Text>
            <Text style={styles.exampleText}>• "Show villas with swimming pool in Sarjapur"</Text>
          </View>

          <View style={styles.languageSelector}>
            <Text style={styles.languageText}>Supported: </Text>
            <View style={styles.languages}>
              {['English', 'हिंदी', 'தமிழ்', 'తెలుగు', 'ಕನ್ನಡ'].map(lang => (
                <View key={lang} style={styles.languageChip}>
                  <Text style={styles.languageChipText}>{lang}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 15,
    top: 15,
    zIndex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    marginBottom: 20,
  },
  visualizer: {
    height: 150,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waveAnimation: {
    width: 200,
    height: 100,
  },
  micContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  micButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  recognizedText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginTop: 20,
    minHeight: 50,
    paddingHorizontal: 10,
  },
  startButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  examples: {
    marginTop: 30,
    width: '100%',
  },
  examplesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
  },
  exampleText: {
    fontSize: 12,
    color: '#999',
    marginBottom: 5,
  },
  languageSelector: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  languageText: {
    fontSize: 12,
    color: '#666',
    marginRight: 5,
  },
  languages: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  languageChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 5,
    marginBottom: 5,
  },
  languageChipText: {
    fontSize: 11,
    color: '#666',
  },
});

export default VoiceSearch;
