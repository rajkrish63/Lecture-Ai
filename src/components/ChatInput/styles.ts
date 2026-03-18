import {StyleSheet} from 'react-native';

import {Theme} from '../../utils/types';
import {fontStyles} from '../../utils/theme';

export const createStyles = ({
  theme,
  isEditMode,
}: {
  theme: Theme;
  isEditMode: boolean;
}) =>
  StyleSheet.create({
    container: {
      flexDirection: 'column',
      paddingHorizontal: 12,
      paddingBottom: 12,
      position: 'relative',
    },
    inputContainer: {
      flexDirection: 'column',
      borderRadius: 28,
      backgroundColor: '#0A0A0A',
      borderWidth: 1,
      borderColor: '#1A1A1A',
      overflow: 'hidden',
    },
    textInputArea: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 4,
      minHeight: 56,
    },
    promptLabel: {
      fontSize: 10,
      ...fontStyles.bold,
      textTransform: 'uppercase',
      marginBottom: 2,
      color: '#A1A1AA',
    },
    input: {
      ...theme.fonts.inputTextStyle,
      color: '#FFFFFF',
      flexShrink: 1,
      maxHeight: 200,
      paddingVertical: 8,
      textAlignVertical: 'top',
    },
    inputWithLabel: {
      paddingTop: 0,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingBottom: 12,
      paddingTop: 4,
    },
    footerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    footerRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    actionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#111111',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: '#2A2A2A',
      gap: 6,
    },
    actionPillActive: {
      backgroundColor: 'rgba(125, 211, 252, 0.1)',
      borderColor: 'rgba(125, 211, 252, 0.3)',
    },
    actionPillText: {
      color: '#A1A1AA',
      fontSize: 12,
      ...fontStyles.medium,
    },
    actionPillTextActive: {
      color: theme.colors.primary,
    },
    plusButtonPill: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#1A1A1A',
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'transparent',
    },
    sendButtonActive: {
      backgroundColor: theme.colors.primary,
    },
    editBar: {
      backgroundColor: '#111111',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: '#2A2A2A',
    },
    editBarText: {
      color: '#A1A1AA',
      fontSize: 12,
      ...fontStyles.medium,
    },
    imagePreviewContainer: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 4,
    },
    imageScrollContent: {
      paddingRight: 16,
    },
    imageContainer: {
      marginRight: 8,
      position: 'relative',
    },
    previewImage: {
      width: 60,
      height: 60,
      borderRadius: 12,
      backgroundColor: '#1A1A1A',
    },
    removeImageButton: {
      position: 'absolute',
      top: -4,
      right: -4,
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderRadius: 10,
      padding: 2,
    },
    compactVideoButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      height: 32,
      borderRadius: 16,
      gap: 6,
    },
    compactButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      ...fontStyles.semibold,
    },
    helperTextContainer: {
      position: 'absolute',
      bottom: '100%',
      right: 12,
      marginBottom: 8,
      backgroundColor: theme.colors.errorContainer,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
      maxWidth: 250,
    },
    helperText: {
      color: theme.colors.onErrorContainer,
      fontSize: 11,
      lineHeight: 14,
    },
    // Document AI Redesign styles
    filenamePill: {
      position: 'absolute',
      bottom: '100%',
      left: 12,
      backgroundColor: '#000000',
      paddingHorizontal: 12,
      paddingVertical: 4,
      borderRadius: 12,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: '#1A1A1A',
    },
    filenamePillText: {
      color: '#FFFFFF',
      fontSize: 12,
      ...fontStyles.bold,
    },
    attachmentCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#1A1A1A',
      margin: 8,
      padding: 12,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: '#2A2A2A',
    },
    fileIconContainer: {
      width: 40,
      height: 40,
      borderRadius: 8,
      backgroundColor: '#EF4444', // Red for PDF as in reference
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    fileInfo: {
      flex: 1,
    },
    fileName: {
      color: '#FFFFFF',
      fontSize: 14,
      ...fontStyles.semibold,
    },
    fileMeta: {
      color: '#A1A1AA',
      fontSize: 12,
      marginTop: 2,
    },
    removeAttachmentButton: {
      padding: 4,
    },
  });
