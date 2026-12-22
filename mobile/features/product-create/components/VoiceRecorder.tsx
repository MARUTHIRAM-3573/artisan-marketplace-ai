import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  createAudioPlayer,
  RecordingPresets,
  type AudioPlayer,
} from 'expo-audio';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';

interface VoiceRecorderProps {
  onRecordingComplete: (audioUri: string, durationMs?: number) => void;
  onReset: () => void;
  existingAudioUri?: string;
}

export function VoiceRecorder({
  onRecordingComplete,
  onReset,
  existingAudioUri,
}: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(
    existingAudioUri ?? null
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const playerRef = useRef<AudioPlayer | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (playerRef.current) {
        playerRef.current.remove();
        playerRef.current = null;
      }
    };
  }, []);

  const handleStartRecording = async () => {
    setPermissionError(null);
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        setPermissionError(
          'Microphone permission is required to record your craft description. Please grant access to continue.'
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
      setDurationSeconds(0);

      timerRef.current = setInterval(() => {
        setDurationSeconds((sec) => sec + 1);
      }, 1000);
    } catch {
      setPermissionError(
        'Unable to initialize microphone recorder. Please check device settings and try again.'
      );
    }
  };

  const handleStopRecording = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      await recorder.stop();
      const uri = recorder.uri;
      setIsRecording(false);

      if (uri) {
        setRecordedUri(uri);
        onRecordingComplete(uri, durationSeconds * 1000);
      }
    } catch {
      setIsRecording(false);
      setPermissionError(
        'Failed to finalize recording. Please try recording again.'
      );
    }
  };

  const handlePlayAudio = async () => {
    if (!recordedUri) return;

    try {
      if (isPlaying && playerRef.current) {
        playerRef.current.pause();
        setIsPlaying(false);
        return;
      }

      if (playerRef.current) {
        playerRef.current.remove();
        playerRef.current = null;
      }

      const player = createAudioPlayer({ uri: recordedUri });
      playerRef.current = player;
      setIsPlaying(true);

      player.addListener('playbackStatusUpdate', (status) => {
        if (status.didJustFinish) {
          setIsPlaying(false);
        }
      });
      player.play();
    } catch {
      setIsPlaying(false);
    }
  };

  const handleDiscardRecording = () => {
    if (playerRef.current) {
      playerRef.current.remove();
      playerRef.current = null;
    }
    setRecordedUri(null);
    setIsPlaying(false);
    setDurationSeconds(0);
    onReset();
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  };

  return (
    <Card style={styles.container}>
      {permissionError ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Microphone Permission Needed</Text>
          <Text style={styles.errorText}>{permissionError}</Text>
          <Button
            title="Try Again"
            variant="outline"
            onPress={() => setPermissionError(null)}
          />
        </View>
      ) : null}

      <Text style={styles.title}>Voice Description</Text>
      <Text style={styles.subtitle}>
        Describe your handmade craft naturally in your mother tongue (e.g.
        Hindi, English, or mixed). Mention the item name, materials, weave, and
        unique story.
      </Text>

      {/* State 1: Idle (Ready to Record) */}
      {!isRecording && !recordedUri && (
        <View style={styles.recordBox}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start Voice Recording"
            style={({ pressed }) => [
              styles.micButton,
              styles.micButtonIdle,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleStartRecording}
          >
            <Text style={styles.micIcon}>🎙️</Text>
            <Text style={styles.micButtonText}>Tap to Start Recording</Text>
            <Text style={styles.micButtonSubtext}>बोलना शुरू करें</Text>
          </Pressable>
        </View>
      )}

      {/* State 2: Recording in Progress */}
      {isRecording && (
        <View style={styles.recordingActiveBox}>
          <View style={styles.pulsingRow}>
            <View style={styles.recordingDot} />
            <Text style={styles.recordingTimer}>
              {formatTimer(durationSeconds)}
            </Text>
          </View>
          <Text style={styles.recordingPrompt}>
            Listening… Speak clearly about your craft piece
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Stop Recording"
            style={({ pressed }) => [
              styles.stopButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={handleStopRecording}
          >
            <View style={styles.stopSquare} />
            <Text style={styles.stopButtonText}>Stop Recording</Text>
          </Pressable>
        </View>
      )}

      {/* State 3: Recorded (Preview & Playback) */}
      {!isRecording && recordedUri && (
        <View style={styles.recordedBox}>
          <View style={styles.audioPreviewRow}>
            <View style={styles.audioIconWrapper}>
              <Text style={styles.audioIcon}>🎵</Text>
            </View>
            <View style={styles.audioInfo}>
              <Text style={styles.audioTitle}>Voice Recording Captured</Text>
              <Text style={styles.audioMeta}>
                {durationSeconds > 0
                  ? `Length: ~${durationSeconds}s`
                  : 'Ready for AI transcription'}
              </Text>
            </View>
          </View>

          <View style={styles.playbackActions}>
            <Button
              title={isPlaying ? '⏹ Stop Playback' : '▶ Replay Voice'}
              variant="outline"
              onPress={handlePlayAudio}
            />
            <Button
              title="🔄 Re-record"
              variant="ghost"
              onPress={handleDiscardRecording}
            />
          </View>
        </View>
      )}

      <View style={styles.tipsBox}>
        <Text style={styles.tipsHeader}>💡 Example Voice Prompts:</Text>
        <Text style={styles.tipExample}>
          &quot;यह शुद्ध रेशम की साड़ी है, बनारसी ज़री का काम है, शादी-ब्याह के लिए
          उपयुक्त है...&quot;
        </Text>
        <Text style={styles.tipExample}>
          &quot;Handmade terracotta clay vase with blue floral hand painting, baked
          in traditional kiln...&quot;
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 20,
  },
  recordBox: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  micButton: {
    width: '100%',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  micButtonIdle: {
    backgroundColor: '#FAF5EE',
    borderColor: colors.primary,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  micIcon: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  micButtonText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  micButtonSubtext: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  recordingActiveBox: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    gap: spacing.md,
  },
  pulsingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recordingDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.danger,
  },
  recordingTimer: {
    color: colors.danger,
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  recordingPrompt: {
    color: '#991B1B',
    fontSize: 14,
    fontWeight: '500',
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.danger,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    gap: spacing.xs,
  },
  stopSquare: {
    width: 12,
    height: 12,
    backgroundColor: '#FFF',
    borderRadius: 2,
  },
  stopButtonText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  recordedBox: {
    backgroundColor: '#F7FDF9',
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#C6E8D2',
    gap: spacing.md,
  },
  audioPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  audioIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E7F3E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioIcon: {
    fontSize: 22,
  },
  audioInfo: {
    flex: 1,
  },
  audioTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  audioMeta: {
    color: colors.mutedText,
    fontSize: 13,
    marginTop: 2,
  },
  playbackActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  errorContainer: {
    backgroundColor: '#FDF2F2',
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 10,
    padding: spacing.md,
    gap: spacing.xs,
  },
  errorTitle: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    color: '#7F1D1D',
    fontSize: 13,
    lineHeight: 18,
    marginBottom: spacing.xs,
  },
  tipsBox: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  tipsHeader: {
    color: colors.mutedText,
    fontSize: 12,
    fontWeight: '700',
  },
  tipExample: {
    color: colors.mutedText,
    fontSize: 12,
    fontStyle: 'italic',
  },
});
