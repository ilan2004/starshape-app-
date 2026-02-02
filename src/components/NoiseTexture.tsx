import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import Svg, { Defs, Filter, FeTurbulence, Rect } from 'react-native-svg';

interface NoiseTextureProps {
    opacity?: number;
    style?: ViewStyle;
}

export const NoiseTexture: React.FC<NoiseTextureProps> = ({
    opacity = 0.2,
    style
}) => {
    return (
        <Svg
            width="100%"
            height="100%"
            style={[styles.svg, { opacity }, style]}
        >
            <Defs>
                <Filter id="noiseFilter" x="0%" y="0%" width="100%" height="100%">
                    <FeTurbulence
                        type="fractalNoise"
                        baseFrequency="0.85"
                        numOctaves="3"
                        stitchTiles="stitch"
                    />
                </Filter>
            </Defs>
            <Rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                filter="url(#noiseFilter)"
                fill="transparent"
            />
        </Svg>
    );
};

const styles = StyleSheet.create({
    svg: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
    },
});
