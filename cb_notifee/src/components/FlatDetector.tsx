import React, {useState, useEffect, useCallback, useRef, useMemo} from 'react';
import {View, Text, StyleSheet, Alert} from 'react-native';
import {
  accelerometer,
  setUpdateIntervalForType,
  SensorTypes,
} from 'react-native-sensors';

const FlatDetector = () => {
  const [state, setState] = useState({
    isFlat: false,
    sensorData: {x: 0, y: 0, z: 0},
    isLoading: true,
    hasError: false,
  });
  
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const subscriptionRef = useRef<any>(null);

  // Memoized configuration
  const config = useMemo(() => ({
    updateInterval: 100,
    debounceDelay: 25,
    threshold: 0.5,
    zDominanceThreshold: 0.9,
  }), []);

  // Optimized flat detection with memoization
  const checkIfFlat = useCallback((x: number, y: number, z: number) => {
    // Handle edge cases
    if (!x && !y && !z) return false;
    
    const magnitude = Math.sqrt(x * x + y * y + z * z);
    
    // Avoid division by zero
    if (magnitude === 0) return false;
    
    const normalizedZ = Math.abs(z) / magnitude;
    const isZDominant = normalizedZ > config.zDominanceThreshold;
    const areXYSmall = Math.abs(x) < config.threshold && Math.abs(y) < config.threshold;
    
    return isZDominant && areXYSmall;
  }, [config.threshold, config.zDominanceThreshold]);

  // Debounced state update
  const debouncedUpdate = useCallback((x: number, y: number, z: number) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      const flat = checkIfFlat(x, y, z);
      
      setState(prevState => ({
        ...prevState,
        sensorData: {x, y, z},
        isFlat: flat,
        isLoading: false,
        hasError: false,
      }));
    }, config.debounceDelay);
  }, [checkIfFlat, config.debounceDelay]);

  // Error handler
  const handleSensorError = useCallback((error: any) => {
    console.warn('Accelerometer error:', error);
    setState(prevState => ({
      ...prevState,
      hasError: true,
      isLoading: false,
    }));
    
    Alert.alert(
      'Sensor Error',
      'Unable to access accelerometer. Please check device permissions.',
      [{text: 'OK'}]
    );
  }, []);

  // Sensor setup and cleanup
  useEffect(() => {
    let mounted = true;

    const initializeSensor = async () => {
      try {
        // Set update interval
        setUpdateIntervalForType(SensorTypes.accelerometer, config.updateInterval);

        // Subscribe to accelerometer
        const subscription = accelerometer.subscribe(
          ({x, y, z}) => {
            if (mounted) {
              debouncedUpdate(x, y, z);
            }
          },
          handleSensorError
        );

        subscriptionRef.current = subscription;
      } catch (error) {
        if (mounted) {
          handleSensorError(error);
        }
      }
    };

    initializeSensor();

    // Cleanup function
    return () => {
      mounted = false;
      
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
        subscriptionRef.current = null;
      }
      
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [config.updateInterval, debouncedUpdate, handleSensorError]);

  // Memoized styles for performance
  const containerStyle = useMemo(() => [
    styles.container,
    state.isFlat && styles.glowingBorder,
  ], [state.isFlat]);

  const statusStyle = useMemo(() => [
    styles.status,
    state.isFlat ? styles.flat : styles.notFlat,
  ], [state.isFlat]);

  // Loading state
  if (state.isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Initializing Sensor...</Text>
      </View>
    );
  }

  // Error state
  if (state.hasError) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Sensor Error</Text>
        <Text style={styles.errorText}>
          Cannot access accelerometer. Please check permissions.
        </Text>
      </View>
    );
  }

  return (
    <View style={containerStyle}>
      <Text style={styles.title}>Phone Orientation</Text>
      
      <Text style={statusStyle}>
        {state.isFlat ? 'FLAT' : 'NOT FLAT'}
      </Text>
      
      <View style={styles.dataContainer}>
        <View style={styles.dataRow}>
          <Text style={styles.label}>X:</Text>
          <Text style={styles.value}>{state.sensorData.x.toFixed(2)}</Text>
        </View>
        <View style={styles.dataRow}>
          <Text style={styles.label}>Y:</Text>
          <Text style={styles.value}>{state.sensorData.y.toFixed(2)}</Text>
        </View>
        <View style={styles.dataRow}>
          <Text style={styles.label}>Z:</Text>
          <Text style={styles.value}>{state.sensorData.z.toFixed(2)}</Text>
        </View>
      </View>
      
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          Threshold: {config.threshold} | Update: {config.updateInterval}ms
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    padding: 20,
  },
  glowingBorder: {
    borderWidth: 5,
    borderColor: '#00FF00',
    shadowColor: '#00FF00',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.9,
    shadowRadius: 15,
    elevation: 20,
    // Additional glow layers for better effect
    borderRadius: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
    textAlign: 'center',
  },
  status: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.1)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 2,
  },
  flat: {
    color: '#00AA00',
  },
  notFlat: {
    color: '#CC0000',
  },
  dataContainer: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    width: '80%',
    maxWidth: 300,
  },
  dataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#555',
    width: 30,
  },
  value: {
    fontSize: 16,
    fontFamily: 'monospace',
    color: '#333',
    fontWeight: '500',
  },
  infoContainer: {
    marginTop: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  errorText: {
    fontSize: 16,
    color: '#CC0000',
    textAlign: 'center',
    marginTop: 10,
  },
});

export default FlatDetector;
