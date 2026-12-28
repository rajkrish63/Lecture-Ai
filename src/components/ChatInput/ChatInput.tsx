import * as React from 'react';
import {
  TextInput,
  TextInputProps,
  View,
  Animated,
  TouchableOpacity,
  Alert,
  ScrollView,
  Image,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { pick, types, isErrorWithCode, errorCodes } from '@react-native-documents/picker';
import { useCameraPermission } from 'react-native-vision-camera';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

import { observer } from 'mobx-react';
import { Text, ActivityIndicator } from 'react-native-paper';

import { hasVideoCapability } from '../../utils/pal-capabilities';

import {
  ChevronUpIcon,
  VideoRecorderIcon,
  PlusIcon,
  AtomIcon,
  ModelIcon,
} from '../../assets/icons';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { useTheme } from '../../hooks';

import { createStyles } from './styles';

import { chatSessionStore, modelStore, palStore } from '../../store';

import { MessageType } from '../../utils/types';
import { L10nContext, UserContext } from '../../utils';

import { SendButton, StopButton, Menu } from '..';

export interface ChatInputTopLevelProps {
  /** Whether the AI is currently streaming tokens */
  isStreaming?: boolean;
  /** Will be called on {@link SendButton} tap. Has {@link MessageType.PartialText} which can
   * be transformed to {@link MessageType.Text} and added to the messages list. */
  onSendPress: (message: MessageType.PartialText) => void;
  onStopPress?: () => void;
  onCancelEdit?: () => void;
  onPalBtnPress?: () => void;
  isStopVisible?: boolean;
  /** Controls the visibility behavior of the {@link SendButton} based on the
   * `TextInput` state. Defaults to `editing`. */
  sendButtonVisibilityMode?: 'always' | 'editing';
  textInputProps?: TextInputProps;
  isPickerVisible?: boolean;
  /** External control for selected images (for edit mode) */
  defaultImages?: string[];
  onDefaultImagesChange?: (images: string[]) => void;

  /** Camera-specific props */
  isCameraActive?: boolean;
  onStartCamera?: () => void;
  /** For camera input, allows direct editing of the prompt text */
  promptText?: string;
  onPromptTextChange?: (text: string) => void;
  /** Whether to show the image upload button */
  showImageUpload?: boolean;
  isVisionEnabled?: boolean;
  /** Whether to show the thinking toggle button */
  showThinkingToggle?: boolean;
  /** Whether thinking mode is currently enabled */
  isThinkingEnabled?: boolean;
  /** Callback when thinking toggle is pressed */
  onThinkingToggle?: (enabled: boolean) => void;
  /** Triggered when Mic icon pressed anchors triggers */
  onMicPress?: () => void;
  isRecording?: boolean;
  isTranscribing?: boolean;
}

export interface ChatInputAdditionalProps {
  /** Camera-specific props */
  isCameraActive?: boolean;
  onStartCamera?: () => void;
  /** For camera input, allows direct editing of the prompt text */
  promptText?: string;
  onPromptTextChange?: (text: string) => void;
  /** Whether to show the image upload button */
  showImageUpload?: boolean;
  /** Whether to show the thinking toggle button */
  showThinkingToggle?: boolean;
  /** Whether thinking mode is currently enabled */
  isThinkingEnabled?: boolean;
  /** Callback when thinking toggle is pressed */
  onThinkingToggle?: (enabled: boolean) => void;
}

export type ChatInputProps = ChatInputTopLevelProps & ChatInputAdditionalProps;

const hapticOptions = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

/** Bottom bar input component with a text input, attachment and
 * send buttons inside. By default hides send button when text input is empty. */
export const ChatInput = observer(
  ({
    isStreaming = false,
    onSendPress,
    onStopPress,
    onCancelEdit,
    onPalBtnPress,
    isStopVisible,
    sendButtonVisibilityMode,
    textInputProps,
    isPickerVisible,
    isCameraActive = false,
    onStartCamera,
    promptText,
    onPromptTextChange,
    showImageUpload = false,
    isVisionEnabled = false,
    defaultImages,
    onDefaultImagesChange,
    showThinkingToggle = false,
    isThinkingEnabled = false,
    onThinkingToggle,
    onMicPress,
    isRecording = false,
    isTranscribing = false,
  }: ChatInputProps) => {
    const uiStore = require('../../store/UIStore').uiStore;
    const l10n = React.useContext(L10nContext);
    const theme = useTheme();
    const user = React.useContext(UserContext);
    const inputRef = React.useRef<TextInput>(null);
    const editBarHeight = React.useRef(new Animated.Value(0)).current;
    const activePalId = chatSessionStore.activePalId;
    const currentActivePal = palStore.pals.find(pal => pal.id === activePalId);
    const { documentChatStore } = require('../../store');

    // Camera permission hook from react-native-vision-camera
    const { hasPermission, requestPermission } = useCameraPermission();

    const hasActiveModel = !!modelStore.activeModelId;

    // Use `defaultValue` if provided
    const [text, setText] = React.useState(textInputProps?.defaultValue ?? '');
    // State for selected images - use external control when provided
    const [internalSelectedImages, setInternalSelectedImages] = React.useState<
      string[]
    >([]);
    const selectedImages = defaultImages ?? internalSelectedImages;
    const setSelectedImages =
      onDefaultImagesChange ?? setInternalSelectedImages;
    // State for image upload menu
    const [showImageUploadMenu, setShowImageUploadMenu] = React.useState(false);
    // State for showing "model not loaded" helper text
    const [showModelWarning, setShowModelWarning] = React.useState(false);
    const isEditMode = chatSessionStore.isEditMode;

    const styles = createStyles({ theme, isEditMode });

    // For camera input, use promptText if provided
    const isVideoCapable =
      currentActivePal && hasVideoCapability(currentActivePal);
    const value =
      isVideoCapable && promptText !== undefined
        ? promptText
        : (textInputProps?.value ?? text);

    React.useEffect(() => {
      if (isEditMode) {
        // Animate edit bar height
        Animated.spring(editBarHeight, {
          toValue: 28,
          useNativeDriver: false,
          friction: 8,
        }).start();
        // Focus input
        inputRef.current?.focus();
      } else {
        Animated.spring(editBarHeight, {
          toValue: 0,
          useNativeDriver: false,
          friction: 8,
        }).start();
        onCancelEdit?.();
      }
    }, [isEditMode, editBarHeight, onCancelEdit]);

    const handleChangeText = (newText: string) => {
      if (isVideoCapable && onPromptTextChange) {
        onPromptTextChange(newText);
      } else {
        setText(newText);
        textInputProps?.onChangeText?.(newText);

        // Final Product Hardening (Module 23) - Auto-send after voice transcription
        // Note: isTranscribing goes true -> false when done. 
        // We detect the arrival of text from STT by looking for specific triggers in VoiceStore integration if needed
        // but here we can just watch the isTranscribing state transition via props if available.
      }
    };

    // Module 23: Monitor transcription completion to auto-send
    React.useEffect(() => {
      if (!isTranscribing && isRecording === false && text.length > 0 && uiStore.autoSendVoice) {
        handleSend();
      }
    }, [isTranscribing, isRecording]);

    const handleSend = async () => {
      const trimmedValue = value.trim();
      if (trimmedValue) {
        // Check if model is loaded before sending
        if (!hasActiveModel) {
          // Trigger haptic feedback to indicate the action is blocked
          ReactNativeHapticFeedback.trigger(
            'notificationWarning',
            hapticOptions,
          );
          // Show warning helper text
          setShowModelWarning(true);
          // Auto-hide after 3 seconds
          setTimeout(() => setShowModelWarning(false), 3000);
          return;
        }

        // Include imageUris in the message object
        onSendPress({
          text: trimmedValue,
          type: 'text',
          imageUris: selectedImages.length > 0 ? selectedImages : undefined,
        });
        setText('');
        // Clear selected images after sending
        setSelectedImages([]);
      }
    };

    // Handle plus button press to show image upload menu
    const handlePlusButtonPress = () => {
      setShowImageUploadMenu(true);
    };

    const handleTakePhoto = async () => {
      try {
        if (!hasPermission) {
          const permissionResult = await requestPermission();
          if (!permissionResult) {
            Alert.alert(
              l10n.camera.permissionTitle,
              l10n.camera.permissionMessage,
            );
            setShowImageUploadMenu(false);
            return;
          }
        }

        modelStore.disableAutoRelease('camera-photo');

        const result = await launchCamera({
          mediaType: 'photo',
          quality: 0.8,
        });

        if (result.assets && result.assets.length > 0 && result.assets[0].uri) {
          const newImages = [...selectedImages, result.assets[0].uri];
          setSelectedImages(newImages);
        }
        setShowImageUploadMenu(false);
      } catch (error) {
        console.error('Error taking photo:', error);
        Alert.alert(
          l10n.errors.cameraErrorTitle,
          l10n.errors.cameraErrorMessage,
        );
      } finally {
        modelStore.enableAutoRelease('camera-photo');
      }
    };

    const handleSelectImages = async () => {
      try {
        modelStore.disableAutoRelease('image-gallery');

        const result = await launchImageLibrary({
          mediaType: 'photo',
          selectionLimit: 5,
          quality: 0.8,
        });

        if (result.assets && result.assets.length > 0) {
          const newUris = result.assets
            .filter(asset => asset.uri)
            .map(asset => asset.uri as string);

          if (newUris.length > 0) {
            const newImages = [...selectedImages, ...newUris];
            setSelectedImages(newImages);
          }
        }
        setShowImageUploadMenu(false);
      } catch (error) {
        console.error('Error selecting images:', error);
        Alert.alert(
          l10n.errors.galleryErrorTitle,
          l10n.errors.galleryErrorMessage,
        );
      } finally {
        modelStore.enableAutoRelease('image-gallery');
      }
    };

    const handleSelectDocuments = async () => {
      try {
        const results = await pick({
          type: [types.pdf, types.doc, types.docx, types.plainText],
          allowMultiSelection: false,
        });

        if (results && results.length > 0) {
          const file = results[0];

          const embeddingModel = modelStore.models.find(m => m.type === 'Embedding' && m.isDownloaded);
          if (!embeddingModel) {
            Alert.alert("Embedding Model Required", "Please download an Embedding Model from the Models tab to index documents.");
            return;
          }

          const modelPath = await modelStore.getModelFullPath(embeddingModel);

          setShowImageUploadMenu(false);
          await documentChatStore.importDocument(file.uri, file.name || 'document', modelPath);
          
          if (documentChatStore.errorMessage) {
             Alert.alert("Document Indexing Failed", documentChatStore.errorMessage);
             documentChatStore.clearActiveDocument();
          }
        }
      } catch (error) {
        if (isErrorWithCode(error) && error.code === errorCodes.OPERATION_CANCELED) {
          // User cancelled the picker
          return;
        }
        console.error('Error selecting documents:', error);
        Alert.alert(
          'Error',
          'Failed to select documents. Please try again.',
        );
      }
    };

    const handleRemoveImage = (index: number) => {
      const newImages = [...selectedImages];
      newImages.splice(index, 1);
      setSelectedImages(newImages);
    };

    const handleCancel = () => {
      setText('');
      onCancelEdit?.();
    };

    const isSendButtonVisible =
      !isStreaming &&
      !isStopVisible &&
      user &&
      !isVideoCapable &&
      (sendButtonVisibilityMode === 'always' || value.trim());
    const isSendButtonEnabled = value.trim().length > 0 && hasActiveModel;

    const onSurfaceColorVariant = (currentActivePal?.color?.[0] || theme.colors.text) + '55';
    const plusColor = !isStreaming && isVisionEnabled ? (currentActivePal?.color?.[0] || theme.colors.text) : onSurfaceColorVariant;

    return (
      <View style={styles.container}>
        {/* Floating Filename Pill */}
        {documentChatStore.activeDocument && (
          <View style={styles.filenamePill}>
            <Text style={styles.filenamePillText}>
              {documentChatStore.activeDocument.name}
            </Text>
          </View>
        )}

        <View style={styles.inputContainer}>
          {/* Document Attachment Card */}
          {(documentChatStore.activeDocument || documentChatStore.isIndexing) && (
            <View style={styles.attachmentCard}>
              <View style={[
                styles.fileIconContainer,
                documentChatStore.isIndexing && { backgroundColor: '#334155' }
              ]}>
                {documentChatStore.isIndexing ? (
                  <ActivityIndicator animating={true} size={20} color="#38BDF8" />
                ) : (
                  <Icon
                    name={documentChatStore.activeDocument?.type === 'docx' ? 'file-word-box' : 'file-pdf-box'}
                    size={24}
                    color="#FFFFFF"
                  />
                )}
              </View>
              <View style={styles.fileInfo}>
                <Text style={styles.fileName} numberOfLines={1}>
                  {documentChatStore.isIndexing
                    ? (documentChatStore.indexingStatus || 'Processing...')
                    : documentChatStore.activeDocument?.name}
                </Text>
                <Text style={styles.fileMeta}>
                  {documentChatStore.isIndexing
                    ? 'Indexing...'
                    : documentChatStore.activeDocument?.type?.toUpperCase() || 'DOCUMENT'}
                </Text>
              </View>
              {!documentChatStore.isIndexing && (
                <TouchableOpacity
                  style={styles.removeAttachmentButton}
                  accessibilityLabel="Remove document"
                  onPress={() =>
                    documentChatStore.removeDocument(
                      documentChatStore.activeDocumentId,
                    )
                  }>
                  <Icon name="close-circle" size={20} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Document Error Display */}
          {documentChatStore.errorMessage && (
            <View style={{ padding: 12, backgroundColor: '#450A0A', borderBottomWidth: 1, borderBottomColor: '#7F1D1D' }}>
               <Text style={{ color: '#F8FAFC', fontSize: 13, textAlign: 'center' }}>
                 Error: {documentChatStore.errorMessage}
               </Text>
               <TouchableOpacity 
                 onPress={() => documentChatStore.clearError()}
                 style={{ marginTop: 8 }}>
                 <Text style={{ color: '#EF4444', fontSize: 12, textAlign: 'center', fontWeight: 'bold' }}>Dismiss</Text>
               </TouchableOpacity>
            </View>
          )}

          {/* Edit Bar (when in edit mode) */}
          {isEditMode && (
            <Animated.View style={[styles.editBar, { height: editBarHeight }]}>
              <Text style={styles.editBarText}>
                {l10n.components.chatInput.thinkingToggle.thinkText === 'Planning'
                  ? 'Editing message'
                  : 'Editing'}
              </Text>
              <TouchableOpacity onPress={handleCancel}>
                <Icon
                  name="close"
                  size={18}
                  color={theme.colors.onSurfaceVariant}
                />
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Image Preview Section */}
          {selectedImages.length > 0 && (
            <View style={styles.imagePreviewContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.imageScrollContent}>
                {selectedImages.map((uri, index) => (
                  <View key={`${uri}-${index}`} style={styles.imageContainer}>
                    <Image
                      source={{ uri }}
                      style={styles.previewImage}
                      accessibilityLabel={`Image preview ${index + 1}`}
                    />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => handleRemoveImage(index)}>
                      <Icon name="close" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Text Input Area */}
          <View style={styles.textInputArea}>
            {isVideoCapable && (
              <Text
                variant="labelSmall"
                style={styles.promptLabel}>
                {l10n.palsScreen.prompt}:
              </Text>
            )}
            <TextInput
              ref={inputRef}
              multiline
              placeholder={
                isVideoCapable
                  ? l10n.video.promptPlaceholder
                  : l10n.components.chatInput.inputPlaceholder
              }
              placeholderTextColor="#A1A1AA"
              underlineColorAndroid="transparent"
              {...textInputProps}
              style={[
                styles.input,
                textInputProps?.style,
                isVideoCapable && styles.inputWithLabel,
              ]}
              onChangeText={handleChangeText}
              value={value}
              editable={
                isVideoCapable
                  ? !isStreaming && !isCameraActive
                  : textInputProps?.editable !== false
              }
              testID="chat-input"
            />
          </View>

          {/* Footer Row */}
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              {/* Plus Button Menu */}
              {showImageUpload && !isVideoCapable && (
                <Menu
                  visible={showImageUploadMenu}
                  onDismiss={() => setShowImageUploadMenu(false)}
                  anchor={
                    <TouchableOpacity
                      style={styles.plusButtonPill}
                      onPress={handlePlusButtonPress}
                      disabled={isStreaming}>
                      <PlusIcon width={16} height={16} stroke={plusColor} />
                    </TouchableOpacity>
                  }>
                  <Menu.Item
                    label={l10n.components.chatInput.thinkingToggle.media}
                    icon={props => <Icon {...props} name="image" color="#2DD4BF" />}
                    onPress={handleSelectImages}
                  />
                  <Menu.Item
                    label={l10n.camera?.takePhoto || 'Camera'}
                    icon={props => <Icon {...props} name="camera" color="#2DD4BF" />}
                    onPress={handleTakePhoto}
                  />
                  <Menu.Item
                    label={l10n.components.chatInput.thinkingToggle.documents}
                    icon={props => <Icon {...props} name="file-document-outline" color="#a4d1feff" />}
                    onPress={handleSelectDocuments}
                  />
                </Menu>
              )}

              {/* Model Pill */}
              <TouchableOpacity
                style={styles.actionPill}
                onPress={onPalBtnPress}>
                <ModelIcon width={14} height={14} fill="#A1A1AA" />
                <Text style={styles.actionPillText} numberOfLines={1}>
                  {currentActivePal?.name || 'Model'}
                </Text>
                <Icon name="chevron-down" size={12} color="#A1A1AA" />
              </TouchableOpacity>

              {/* Planning Pill (Thinking Toggle) */}
              {showThinkingToggle && !isCameraActive && (
                <TouchableOpacity
                  style={[
                    styles.actionPill,
                    isThinkingEnabled && styles.actionPillActive,
                  ]}
                  onPress={() => onThinkingToggle?.(!isThinkingEnabled)}>
                  <AtomIcon
                    width={14}
                    height={14}
                    stroke={isThinkingEnabled ? theme.colors.primary : '#A1A1AA'}
                  />
                  <Text
                    style={[
                      styles.actionPillText,
                      isThinkingEnabled && styles.actionPillTextActive,
                    ]}>
                    {l10n.components.chatInput.thinkingToggle.thinkText}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.footerRight}>
              {/* Send/Stop/Mic Buttons */}
              {isStopVisible ? (
                <TouchableOpacity style={styles.iconButton} onPress={onStopPress}>
                  <StopButton
                    color={theme.colors.primary}
                    onPress={onStopPress}
                  />
                </TouchableOpacity>
              ) : isVideoCapable && !isCameraActive ? (
                <TouchableOpacity
                  style={[
                    styles.compactVideoButton,
                    { backgroundColor: theme.colors.primary },
                  ]}
                  onPress={onStartCamera}>
                  <VideoRecorderIcon
                    width={16}
                    height={16}
                    stroke="white"
                    strokeWidth={2}
                  />
                  <Text style={styles.compactButtonText}>
                    {l10n.video.startCamera}
                  </Text>
                </TouchableOpacity>
              ) : isSendButtonVisible && isSendButtonEnabled ? (
                <TouchableOpacity
                  style={[styles.iconButton, styles.sendButtonActive]}
                  onPress={handleSend}>
                  <Icon name="arrow-up" size={24} color="#000000" />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </View>

        {/* Model Warning Helper */}
        {showModelWarning && !hasActiveModel && (
          <View style={styles.helperTextContainer}>
            <Text variant="bodySmall" style={styles.helperText}>
              {l10n.chat.cannotSendWithoutModel}
            </Text>
          </View>
        )}
      </View>
    );
  },
);
