import { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import WebView from 'react-native-webview';

import { SCENES } from './scenes';

/** Living illustration for Home: the canvas scene's SVG + CSS animations, in a non-interactive WebView. */
export function SceneView({ id, style }: { id: string; style?: StyleProp<ViewStyle> }) {
  const scene = SCENES[id] ?? SCENES.rainyNook;
  const html = useMemo(
    () =>
      `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}svg{display:block;width:100%;height:100%}${scene.css}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style></head><body>${scene.svg}</body></html>`,
    [scene]
  );
  return (
    <View style={style} pointerEvents="none" accessible accessibilityLabel={scene.name}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        scrollEnabled={false}
        style={{ flex: 1, backgroundColor: 'transparent' }}
        androidLayerType="hardware"
      />
    </View>
  );
}
