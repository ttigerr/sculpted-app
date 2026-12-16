import React from 'react';
import {StyleSheet, View} from 'react-native';
import CustomStatusBar from '../status-bar/statusBar';
import styles from './styles';
import {Color} from 'src/utils/types';
interface MainWrapperPropsType {
  children?: React.ReactNode;
  colorArray?: Color[];
}

const MainWrapper: React.FC<MainWrapperPropsType> = ({children}) => (
  <>
    <CustomStatusBar theme="light" />
    <View style={[styles.container, StyleSheet.absoluteFill]}></View>
    {/* <View style={styles.topGradient}>
      <RadialGradient x="0%" y="0%" rx="50%" ry="50%" colorList={colorArray} />
    </View> */}
    {children}
  </>
);

MainWrapper.defaultProps = {
  children: undefined,
};

export default MainWrapper;
