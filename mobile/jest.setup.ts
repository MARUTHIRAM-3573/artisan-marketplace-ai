jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const mockRouter = {
  back: jest.fn(),
  push: jest.fn(),
  replace: jest.fn(),
};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useSegments: () => ['(auth)'],
  useLocalSearchParams: jest.fn(() => ({ id: 'prod-1' })),
  Redirect: () => null,
}));

jest.mock('expo-image-picker', () => ({
  PermissionStatus: {
    GRANTED: 'granted',
    UNDETERMINED: 'undetermined',
    DENIED: 'denied',
  },
  launchCameraAsync: jest.fn(async () => ({
    canceled: false,
    assets: [
      {
        uri: 'file:///mock/captured-product-photo.jpg',
        width: 1200,
        height: 900,
        fileName: 'captured-product-photo.jpg',
        fileSize: 1048576,
      },
    ],
  })),
  launchImageLibraryAsync: jest.fn(async () => ({
    canceled: false,
    assets: [
      {
        uri: 'file:///mock/gallery-product-photo.jpg',
        width: 1200,
        height: 900,
        fileName: 'gallery-product-photo.jpg',
        fileSize: 1048576,
      },
    ],
  })),
  requestCameraPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  getCameraPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  requestMediaLibraryPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  getMediaLibraryPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
}));

const mockRecorderInstance = {
  prepareToRecordAsync: jest.fn(async () => undefined),
  record: jest.fn(),
  stop: jest.fn(async () => undefined),
  pause: jest.fn(),
  uri: 'file:///mock/recorded-craft-audio.m4a',
  isRecording: false,
  currentTime: 12,
  getStatus: jest.fn(() => ({
    canRecord: true,
    isRecording: true,
    durationMillis: 12000,
    mediaServicesDidReset: false,
    url: 'file:///mock/recorded-craft-audio.m4a',
  })),
  addListener: jest.fn(() => ({ remove: jest.fn() })),
};

const mockPlayerInstance = {
  play: jest.fn(),
  pause: jest.fn(),
  remove: jest.fn(),
  seekTo: jest.fn(async () => undefined),
  addListener: jest.fn((event, callback) => ({ remove: jest.fn() })),
};

jest.mock('expo-audio', () => ({
  requestRecordingPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  getRecordingPermissionsAsync: jest.fn(async () => ({
    status: 'granted',
    granted: true,
    canAskAgain: true,
    expires: 'never',
  })),
  setAudioModeAsync: jest.fn(async () => undefined),
  setIsAudioActiveAsync: jest.fn(async () => undefined),
  RecordingPresets: {
    HIGH_QUALITY: {},
    LOW_QUALITY: {},
  },
  useAudioRecorder: jest.fn(() => mockRecorderInstance),
  createAudioPlayer: jest.fn(() => mockPlayerInstance),
  useAudioPlayer: jest.fn(() => mockPlayerInstance),
  useAudioPlayerStatus: jest.fn(() => ({
    playing: false,
    currentTime: 0,
    duration: 12,
  })),
  AudioModule: {
    AudioRecorder: jest.fn().mockImplementation(() => mockRecorderInstance),
    AudioPlayer: jest.fn().mockImplementation(() => mockPlayerInstance),
  },
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;



