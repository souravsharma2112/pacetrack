
// import React from 'react';
// import { View, StyleSheet } from 'react-native';
// import Svg, {
//   Defs,
//   LinearGradient,
//   Stop,
//   Path,
// } from 'react-native-svg';

// export default function SquareBlob() {
//   return (
//     <View style={styles.container}>
//       <Svg
//         width="100%"
//         height="100%"
//         viewBox="0 0 100 100"
//         preserveAspectRatio="none"
//         style={styles.svg}
//       >
//         <Defs>
//           <LinearGradient
//             id="grad"
//             x1="15"
//             y1="5"
//             x2="85"
//             y2="100"
//             gradientUnits="userSpaceOnUse"
//           >
//             <Stop offset="0%" stopColor="#2563EB" />
//             <Stop offset="55%" stopColor="#1D4ED8" />
//             <Stop offset="100%" stopColor="#0A1938" />
//           </LinearGradient>
//         </Defs>

//         {/* <Path
//           d="
//             M 0 35
//             C 0 25, 5 20, 15 18
//             L 80 0
//             C 93 -3, 100 3, 100 14
//             L 100 100
//             L 0 100
//             Z
//           "
//           fill="url(#grad)"
//         /> */}
//      <Path
//   d="
//     M 0 35
//     C 0 20, 10 20, 15 18
//     L 85 3
//     Q 100 0, 100 15
//     L 100 90
//     Q 100 100, 90 100
//     L 10 100
//     Q 0 100, 0 90
//     Z
//   "
//   fill="url(#grad)"
// />
//       </Svg>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     width: '100%',
//     height: '100%',
//     position: 'relative',
//     overflow: 'hidden',
//     margin: 0,
//     padding: 0,
//   },

//   svg: {
//     position: 'absolute',
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//   },
// });




import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Path,
  Image as SvgImage,
  ClipPath,
} from 'react-native-svg';

export default function SquareBlob() {
  const blobPath = `
    M 0 35
    C 0 20, 10 20, 15 18
    L 85 3
    Q 100 0, 100 15
    L 100 90
    Q 100 100, 90 100
    L 10 100
    Q 0 100, 0 90
    Z
  `;

  return (
    <View style={styles.container}>

      {/* Background Image */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={styles.svg}
      >
        <Defs>
          <ClipPath id="blobClip">
            <Path d={blobPath} />
          </ClipPath>
        </Defs>

        <SvgImage
          href={require('../../assets/icons/map_bg.png')}
          x="0"
          y="0"
          width="100"
          height="100"
          preserveAspectRatio="xMaxYMid slice"
          clipPath="url(#blobClip)"
        />
      </Svg>

      {/* Gradient Overlay */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={styles.svg}
      >
        <Defs>
          <LinearGradient
            id="grad"
            x1="15"
            y1="5"
            x2="85"
            y2="100"
            gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#2563EB" stopOpacity={0.10} />
<Stop offset="45%" stopColor="#1D4ED8" stopOpacity={0.20} />
<Stop offset="70%" stopColor="#1D4ED8" stopOpacity={0.18} />
<Stop offset="100%" stopColor="#0A1938" stopOpacity={0.40} />
          </LinearGradient>
        </Defs>

        <Path
          d={blobPath}
          fill="url(#grad)"
        />
      </Svg>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    margin: 0,
    padding: 0,
  },

  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
