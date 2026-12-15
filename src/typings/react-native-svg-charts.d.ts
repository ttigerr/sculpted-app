// Minimal typings for the parts of react-native-svg-charts the app uses;
// the package ships no TypeScript declarations.
declare module 'react-native-svg-charts' {
  import {Component} from 'react';
  import {StyleProp, ViewStyle} from 'react-native';

  export interface ProgressCircleProps {
    progress: number;
    style?: StyleProp<ViewStyle>;
    progressColor?: string;
    backgroundColor?: string;
    strokeWidth?: number;
    cornerRadius?: number;
    startAngle?: number;
    endAngle?: number;
    animate?: boolean;
    animationDuration?: number;
    children?: React.ReactNode;
  }

  export class ProgressCircle extends Component<ProgressCircleProps> {}
}
