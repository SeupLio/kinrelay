import type { CapacitorConfig } from '@capacitor/cli';

// Capacitor 跨平台原生移动封装配置（iOS Xcode / Android Studio）
// 执行 `npm run mobile:sync` 可直接同步前端打包产物至原生工程
const config: CapacitorConfig = {
  appId: 'cn.kinrelay.eldercare',
  appName: '亲声替班 KinRelay',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
    cleartext: true
  },
  ios: {
    contentInset: 'always',
    preferredContentMode: 'mobile'
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#FAF6EE'
    }
  }
};

export default config;
