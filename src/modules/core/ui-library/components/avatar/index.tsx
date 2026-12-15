import * as React from 'react';
import {Avatar, AvatarImageProps} from 'react-native-paper';

const AvatarProfile: React.FC<AvatarImageProps> = ({style, source, size}) => {
  return <Avatar.Image size={size} source={source} style={style} />;
};
export default AvatarProfile;
