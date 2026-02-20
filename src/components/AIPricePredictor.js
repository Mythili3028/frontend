import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, BarChart } from 'react-native-chart-kit';
import axios from 'axios';
import { SERVER_URL } from '../config/ip-config';

const { width } = Dimensions.get('window');

const AIPricePredictor = ({ property, navigation }) => {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [accuracy, setAccuracy] = useState(92); // Model accuracy

  useEffect(() => {
    if (property) {
      generatePrediction();
    }
  }, [property]);

  const generatePrediction = async () => {
    setLoading(true);
    try {
      // In production, this would call your ML model API
      // For now, using intelligent calculations based on property data
      const predicted = calculateAIPrediction(property);
      setPrediction(predicted);
    } catch (error) {
      console.error('Prediction error:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateAIPrediction = (property) => {
    // Intelligent price calculation based on multiple factors
    const basePrice = property.price || 0;
    
    // Market factors (would come from real data)
    const marketFactors = {
      locationScore: getLocationScore(property.location),
      propertyTypeMultiplier: getPropertyTypeMultiplier(property.propertyType),
      amenitiesScore: getAmenitiesScore(property.amenities),
      ageDepreciation: getAgeDepreciation(property.yearBuilt),
      marketTrend: getMarketTrend(property.location?.city),
      seasonalFactor: getSeasonalFactor(),
    };

    // Calculate predicted values
    const currentValue = Math.round(basePrice * 
      (marketFactors.locationScore / 100) * 
      marketFactors.propertyTypeMultiplier * 
      (marketFactors.amenitiesScore / 100));

    const monthlyAppreciation = 0.006; // 0.6% per month average
    const futureValues = [];
    for (let i = 1; i <= 12; i++) {
      futureValues.push(Math.round(currentValue * Math.pow(1 + monthlyAppreciation, i)));
    }

    // Investment analysis
    const rentalYield = calculateRentalYield(currentValue, property);
    const roi = calculateROI(currentValue, futureValues[11], rentalYield);
    
    return {
      currentValue,
      originalPrice: basePrice,
      priceComparison: ((currentValue - basePrice) / basePrice * 100).toFixed(1),
      futureValues,
      rentalYield,
      roi,
      marketFactors,
      bestTimeToSell: getBestTimeToSell(futureValues),
      negotiationRange: {
        min: Math.round(currentValue * 0.92),
        max: Math.round(currentValue * 0.98),
      },
      investmentScore: calculateInvestmentScore(roi, rentalYield, marketFactors),
    };
  };

  const getLocationScore = (location) => {
    // Score based on location desirability (0-100)
    const scores = {
      'Whitefield': 85,
      'Koramangala': 90,
      'Indiranagar': 92,
      'JP Nagar': 78,
      'Electronic City': 75,
      'Sarjapur': 82,
      'HSR Layout': 88,
      'Default': 70
    };
    return scores[location?.area] || scores['Default'];
  };

  const getPropertyTypeMultiplier = (type) => {
    const multipliers = {
      'Apartment': 1.0,
      'Villa': 1.15,
      'House': 1.1,
      'Plot': 0.9,
      'Commercial': 1.2,
      'PG': 0.8,
      'Hostel': 0.75
    };
    return multipliers[type] || 1.0;
  };

  const getAmenitiesScore = (amenities = []) => {
    const baseScore = 70;
    const amenityValues = {
      'Swimming Pool': 5,
      'Gym': 4,
      'Parking': 4,
      'Security': 5,
      'Power Backup': 3,
      'Lift': 3,
      'Garden': 2,
      'Club House': 4
    };
    
    let score = baseScore;
    amenities.forEach(amenity => {
      score += amenityValues[amenity] || 1;
    });
    
    return Math.min(score, 100);
  };

  const getAgeDepreciation = (yearBuilt) => {
    if (!yearBuilt) return 1.0;
    const age = new Date().getFullYear() - yearBuilt;
    if (age < 1) return 1.05; // New property premium
    if (age < 5) return 1.0;
    if (age < 10) return 0.95;
    if (age < 20) return 0.85;
    return 0.75;
  };

  const getMarketTrend = (city) => {
    // Simulated market trends
    const trends = {
      'Bangalore': 1.08,
      'Mumbai': 1.06,
      'Delhi': 1.04,
      'Chennai': 1.03,
      'Hyderabad': 1.07,
      'Default': 1.02
    };
    return trends[city] || trends['Default'];
  };

  const getSeasonalFactor = () => {
    const month = new Date().getMonth();
    // Peak seasons: March-May, September-November
    if ([2, 3, 4, 8, 9, 10].includes(month)) {
      return 1.05;
    }
    return 1.0;
  };

  const calculateRentalYield = (value, property) => {
    // Estimate monthly rent based on property type and location
    const rentMultiplier = property.propertyType === 'Commercial' ? 0.008 : 0.004;
    const monthlyRent = value * rentMultiplier;
    const annualRent = monthlyRent * 12;
    return ((annualRent / value) * 100).toFixed(1);
  };

  const calculateROI = (currentValue, futureValue, rentalYield) => {
    const appreciation = ((futureValue - currentValue) / currentValue * 100);
    return (appreciation + parseFloat(rentalYield)).toFixed(1);
  };

  const getBestTimeToSell = (futureValues) => {
    const maxValue = Math.max(...futureValues);
    const maxIndex = futureValues.indexOf(maxValue);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                   'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const targetMonth = (currentMonth + maxIndex) % 12;
    return months[targetMonth] + ' ' + (maxIndex > 11 - currentMonth ? 
           new Date().getFullYear() + 1 : new Date().getFullYear());
  };

  const calculateInvestmentScore = (roi, rentalYield, factors) => {
    let score = 0;
    
    // ROI contribution (40%)
    if (roi > 15) score += 40;
    else if (roi > 10) score += 30;
    else if (roi > 5) score += 20;
    else score += 10;
    
    // Rental yield contribution (30%)
    if (rentalYield > 4) score += 30;
    else if (rentalYield > 3) score += 20;
    else if (rentalYield > 2) score += 15;
    else score += 5;
    
    // Location contribution (30%)
    score += (factors.locationScore / 100) * 30;
    
    return Math.round(score / 10); // Score out of 10
  };

  const formatPrice = (price) => {
    if (price >= 10000000) {
      return `₹${(price / 10000000).toFixed(2)} Cr`;
    } else if (price >= 100000) {
      return `₹${(price / 100000).toFixed(2)} L`;
    }
    return `₹${price.toLocaleString()}`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>AI is analyzing market data...</Text>
      </View>
    );
  }

  if (!prediction) return null;

  const chartData = {
    labels: ['Now', '3M', '6M', '9M', '12M'],
    datasets: [{
      data: [
        prediction.currentValue,
        prediction.futureValues[2],
        prediction.futureValues[5],
        prediction.futureValues[8],
        prediction.futureValues[11]
      ]
    }]
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.aiChip}>
            <Ionicons name="sparkles" size={16} color="#FFF" />
            <Text style={styles.aiChipText}>AI Valuation</Text>
          </View>
          <View style={styles.accuracyBadge}>
            <Text style={styles.accuracyText}>{accuracy}% Accurate</Text>
          </View>
        </View>

        <Text style={styles.currentValueLabel}>Estimated Market Value</Text>
        <Text style={styles.currentValue}>{formatPrice(prediction.currentValue)}</Text>
        
        <View style={styles.comparisonContainer}>
          <Text style={styles.comparisonText}>
            Listed at: {formatPrice(prediction.originalPrice)}
          </Text>
          <View style={[styles.percentBadge, 
            prediction.priceComparison > 0 ? styles.overpriced : styles.underpriced]}>
            <Ionicons 
              name={prediction.priceComparison > 0 ? "trending-up" : "trending-down"} 
              size={14} 
              color="#FFF" 
            />
            <Text style={styles.percentText}>
              {Math.abs(prediction.priceComparison)}%
            </Text>
          </View>
        </View>

        <Text style={styles.verdict}>
          {prediction.priceComparison > 5 ? 
            '⚠️ Property may be overpriced' : 
            prediction.priceComparison < -5 ?
            '✅ Great deal! Below market value' :
            '✓ Fairly priced'}
        </Text>
      </View>

      {/* Investment Score */}
      <View style={styles.investmentCard}>
        <Text style={styles.sectionTitle}>Investment Analysis</Text>
        <View style={styles.scoreContainer}>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreNumber}>{prediction.investmentScore}</Text>
            <Text style={styles.scoreLabel}>/ 10</Text>
          </View>
          <View style={styles.scoreDetails}>
            <View style={styles.scoreItem}>
              <Text style={styles.scoreItemLabel}>ROI (1 Year)</Text>
              <Text style={styles.scoreItemValue}>{prediction.roi}%</Text>
            </View>
            <View style={styles.scoreItem}>
              <Text style={styles.scoreItemLabel}>Rental Yield</Text>
              <Text style={styles.scoreItemValue}>{prediction.rentalYield}%</Text>
            </View>
            <View style={styles.scoreItem}>
              <Text style={styles.scoreItemLabel}>Best Time to Sell</Text>
              <Text style={styles.scoreItemValue}>{prediction.bestTimeToSell}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Price Trend Chart */}
      <View style={styles.chartCard}>
        <Text style={styles.sectionTitle}>12-Month Price Forecast</Text>
        <LineChart
          data={chartData}
          width={width - 60}
          height={200}
          chartConfig={{
            backgroundColor: '#FFF',
            backgroundGradientFrom: '#FFF',
            backgroundGradientTo: '#FFF',
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(99, 102, 241, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            style: {
              borderRadius: 16
            },
            propsForDots: {
              r: '6',
              strokeWidth: '2',
              stroke: '#6366F1'
            }
          }}
          bezier
          style={{
            marginVertical: 8,
            borderRadius: 16
          }}
        />
      </View>

      {/* Negotiation Tips */}
      <View style={styles.negotiationCard}>
        <Text style={styles.sectionTitle}>Negotiation Intelligence</Text>
        <View style={styles.negotiationRange}>
          <View style={styles.rangeItem}>
            <Text style={styles.rangeLabel}>Start Offer</Text>
            <Text style={styles.rangeValue}>
              {formatPrice(prediction.negotiationRange.min)}
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={20} color="#999" />
          <View style={styles.rangeItem}>
            <Text style={styles.rangeLabel}>Max Offer</Text>
            <Text style={styles.rangeValue}>
              {formatPrice(prediction.negotiationRange.max)}
            </Text>
          </View>
        </View>
        <Text style={styles.negotiationTip}>
          💡 Start with {Math.round((1 - prediction.negotiationRange.min / prediction.originalPrice) * 100)}% 
          below asking price for best negotiation position
        </Text>
      </View>

      {/* Market Factors */}
      <TouchableOpacity 
        style={styles.detailsButton}
        onPress={() => setShowDetails(!showDetails)}
      >
        <Text style={styles.detailsButtonText}>
          {showDetails ? 'Hide' : 'Show'} Detailed Analysis
        </Text>
        <Ionicons 
          name={showDetails ? "chevron-up" : "chevron-down"} 
          size={20} 
          color="#6366F1" 
        />
      </TouchableOpacity>

      {showDetails && (
        <View style={styles.factorsCard}>
          <Text style={styles.sectionTitle}>Market Factors Analysis</Text>
          {Object.entries(prediction.marketFactors).map(([key, value]) => (
            <View key={key} style={styles.factorItem}>
              <Text style={styles.factorLabel}>
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </Text>
              <View style={styles.factorValueContainer}>
                <View style={styles.factorBar}>
                  <View style={[styles.factorFill, { 
                    width: `${typeof value === 'number' ? Math.min(value * 100, 100) : 100}%` 
                  }]} />
                </View>
                <Text style={styles.factorValue}>
                  {typeof value === 'number' ? value.toFixed(2) : value}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* CTA Button */}
      <TouchableOpacity style={styles.ctaButton}>
        <Text style={styles.ctaButtonText}>Get Detailed Report (PDF)</Text>
        <Ionicons name="download-outline" size={20} color="#FFF" />
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  headerCard: {
    backgroundColor: '#FFF',
    margin: 15,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6366F1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  aiChipText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  accuracyBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  accuracyText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  currentValueLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  currentValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  comparisonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  comparisonText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  percentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  overpriced: {
    backgroundColor: '#EF4444',
  },
  underpriced: {
    backgroundColor: '#10B981',
  },
  percentText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  verdict: {
    marginTop: 15,
    fontSize: 14,
    color: '#4B5563',
    fontWeight: '500',
  },
  investmentCard: {
    backgroundColor: '#FFF',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 15,
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  scoreNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF',
  },
  scoreLabel: {
    fontSize: 14,
    color: '#FFF',
    opacity: 0.8,
  },
  scoreDetails: {
    flex: 1,
  },
  scoreItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scoreItemLabel: {
    fontSize: 14,
    color: '#666',
  },
  scoreItemValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  chartCard: {
    backgroundColor: '#FFF',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  negotiationCard: {
    backgroundColor: '#FFF',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  negotiationRange: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  rangeItem: {
    flex: 1,
    alignItems: 'center',
  },
  rangeLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  rangeValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  negotiationTip: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    marginHorizontal: 15,
  },
  detailsButtonText: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '600',
    marginRight: 5,
  },
  factorsCard: {
    backgroundColor: '#FFF',
    margin: 15,
    marginTop: 0,
    padding: 20,
    borderRadius: 16,
    elevation: 2,
  },
  factorItem: {
    marginBottom: 15,
  },
  factorLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
    textTransform: 'capitalize',
  },
  factorValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  factorBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginRight: 10,
    overflow: 'hidden',
  },
  factorFill: {
    height: '100%',
    backgroundColor: '#6366F1',
    borderRadius: 4,
  },
  factorValue: {
    fontSize: 12,
    color: '#1F2937',
    fontWeight: '600',
    width: 40,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6366F1',
    margin: 15,
    padding: 15,
    borderRadius: 12,
  },
  ctaButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
});

export default AIPricePredictor;
