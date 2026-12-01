
import React, {useMemo} from 'react';
import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

import {View, StyleSheet} from 'react-native';

interface Coordinate {
  latitude: number;
  longitude: number;
}

interface Props {
  coordinates?: Coordinate[];
  width?: number;
  height?: number;
}

// Dummy GPS data - Ranchi example
const DUMMY_COORDINATES: Coordinate[] = [
  {latitude: 23.3441, longitude: 85.3096},
  {latitude: 23.3445, longitude: 85.3101},
  {latitude: 23.3450, longitude: 85.3105},
  {latitude: 23.3458, longitude: 85.3103},
  {latitude: 23.3464, longitude: 85.3109},
  {latitude: 23.3469, longitude: 85.3118},
  {latitude: 23.3462, longitude: 85.3125},
  {latitude: 23.3453, longitude: 85.3129},
  {latitude: 23.3446, longitude: 85.3123},
  {latitude: 23.3441, longitude: 85.3115},
];

const ActivityRoute = ({
  coordinates = DUMMY_COORDINATES,
  width = 300,
  height = 400,
}: Props) => {

  const {path, start, end} = useMemo(() => {
    if (coordinates.length < 2) {
      return {
        path: '',
        start: null,
        end: null,
      };
    }

    // Convert GPS coordinates to local meter-like coordinates
    const referenceLat = coordinates[0].latitude;
    const lngFactor = Math.cos((referenceLat * Math.PI) / 180);

    const rawPoints = coordinates.map(point => ({
      x: point.longitude * lngFactor,
      y: point.latitude,
    }));

    const minX = Math.min(...rawPoints.map(p => p.x));
    const maxX = Math.max(...rawPoints.map(p => p.x));
    const minY = Math.min(...rawPoints.map(p => p.y));
    const maxY = Math.max(...rawPoints.map(p => p.y));

    const rangeX = maxX - minX || 0.000001;
    const rangeY = maxY - minY || 0.000001;

    const padding = 25;

    const scale = Math.min(
      (width - padding * 2) / rangeX,
      (height - padding * 2) / rangeY,
    );

    const offsetX = (width - rangeX * scale) / 2;
    const offsetY = (height - rangeY * scale) / 2;

    const points = rawPoints.map(point => ({
      x: offsetX + (point.x - minX) * scale,
      y: offsetY + (maxY - point.y) * scale,
    }));

    // Generate SVG path
    let generatedPath = `M ${points[0].x} ${points[0].y}`;

    for (let i = 1; i < points.length - 1; i++) {
      const current = points[i];
      const next = points[i + 1];

      const midX = (current.x + next.x) / 2;
      const midY = (current.y + next.y) / 2;

      generatedPath += ` Q ${current.x} ${current.y} ${midX} ${midY}`;
    }

    const last = points[points.length - 1];

    generatedPath += ` L ${last.x} ${last.y}`;

    return {
      path: generatedPath,
      start: points[0],
      end: last,
    };
  }, [coordinates, width, height]);

  if (!path || !start || !end) {
    return null;
  }

  return (
    <View style={[styles.container, {width, height}]}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
      >
        <Defs>
          <LinearGradient
            id="routeGradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <Stop offset="0%" stopColor="#2471ff" />
            <Stop offset="100%" stopColor="#2f78ff" />
          </LinearGradient>
        </Defs>

        {/* Route Glow */}
        <Path
          d={path}
          stroke="#40BFFF"
          strokeWidth={10}
          strokeOpacity={0.25}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Main Route */}
        <Path
          d={path}
          stroke="url(#routeGradient)"
          strokeWidth={4}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Start Point */}
        <Circle
          cx={start.x}
          cy={start.y}
          r={7}
          fill="#FFFFFF"
        />
        <Circle
          cx={start.x}
          cy={start.y}
          r={4}
          fill="#ffffff"
        />

        {/* End Point */}
        <Circle
          cx={end.x}
          cy={end.y}
          r={7}
          fill="#FFFFFF"
        />
        <Circle
          cx={end.x}
          cy={end.y}
          r={4}
          fill="#ffffff"
        />
      </Svg>
    </View>
  );
};

export default ActivityRoute;

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
  },
});
