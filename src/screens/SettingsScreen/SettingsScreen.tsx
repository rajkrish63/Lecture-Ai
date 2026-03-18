import React, {useState, useEffect, useRef, useContext} from 'react';
import {
  View,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
  TextInput as RNTextInput,
  Alert,
  Linking,
  TouchableOpacity,
} from 'react-native';

import {useNavigation} from '@react-navigation/native';
import {debounce} from 'lodash';
import {observer} from 'mobx-react-lite';
import {toJS} from 'mobx';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  Switch,
  Text,
  Card,
  Button,
  Icon,
  List,
  SegmentedButtons,
} from 'react-native-paper';

import {ROUTES} from '../../utils/navigationConstants';
import DeviceInfo from 'react-native-device-info';

import {
  GlobeIcon,
  MoonIcon,
  CpuChipIcon,
  ShareIcon,
  LinkExternalIcon,
  PalIcon,
  BenchmarkIcon,
  AppInfoIcon,
  SettingsIcon,
  GridIcon,
} from '../../assets/icons';

import {
  TextInput,
  Menu,
  Divider,
  HFTokenSheet,
  InputSlider,
  ChatGenerationSettingsSheet,
} from '../../components';

import {useTheme} from '../../hooks';

import {createStyles} from './styles';

import {modelStore, uiStore, hfStore} from '../../store';
import {languageDisplayNames} from '../../locales';

import {CacheType} from '../../utils/types';
import {
  L10nContext,
  formatBytes,
  clearAllSessionCaches,
  getSessionCacheInfo,
} from '../../utils';
import {t} from '../../locales';
import {checkGpuSupport} from '../../utils/deviceCapabilities';
import {exportLegacyChatSessions} from '../../utils/exportUtils';
import {getDeviceOptions, DeviceOption} from '../../utils/deviceSelection';
import {
  inferBackendType,
  getAllowedCacheTypeKOptions,
  getAllowedCacheTypeVOptions,
} from '../../utils/flashAttnCompatibility';

// OpenCL documentation URL (not localized)
const OPENCL_DOCS_URL =
  'https://github.com/ggml-org/llama.cpp/blob/master/docs/backend/OPENCL.md#model-preparation';

export const SettingsScreen: React.FC = observer(() => {
  const l10n = useContext(L10nContext);
  const theme = useTheme();
  const styles = createStyles(theme);
  const [contextSize, setContextSize] = useState(
    modelStore.contextInitParams.n_ctx.toString(),
  );
  const [isValidInput, setIsValidInput] = useState(true);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const inputRef = useRef<RNTextInput>(null);
  const [showKeyCacheMenu, setShowKeyCacheMenu] = useState(false);
  const [showValueCacheMenu, setShowValueCacheMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [showMmapMenu, setShowMmapMenu] = useState(false);
  const [showHfTokenDialog, setShowHfTokenDialog] = useState(false);
  const [gpuSupported, setGpuSupported] = useState(false);
  const [keyCacheAnchor, setKeyCacheAnchor] = useState<{x: number; y: number}>({
    x: 0,
    y: 0,
  });
  const [valueCacheAnchor, setValueCacheAnchor] = useState<{
    x: number;
    y: number;
  }>({x: 0, y: 0});
  const [languageAnchor, setLanguageAnchor] = useState<{x: number; y: number}>({
    x: 0.0,
    y: 0.0,
  });
  const [mmapAnchor, setMmapAnchor] = useState<{x: number; y: number}>({
    x: 0.0,
    y: 0.0,
  });
  const [deviceOptions, setDeviceOptions] = useState<DeviceOption[]>([]);
  const [currentBackend, setCurrentBackend] = useState<
    'metal' | 'opencl' | 'hexagon' | 'cpu' | 'blas'
  >(Platform.OS === 'ios' ? 'metal' : 'cpu');
  
  const navigation = useNavigation();
  const [chatGenerationSettingsVisible, setChatGenerationSettingsVisible] = useState(false);
  const [modelMenuVisible, setModelMenuVisible] = useState(false);
  const [modelMenuPosition, setModelMenuPosition] = useState({x: 0, y: 0});
  const [exportMenuVisible, setExportMenuVisible] = useState(false);
  const [exportMenuPosition, setExportMenuPosition] = useState({x: 0, y: 0});
  const modelMenuButtonRef = useRef<View>(null);
  const exportMenuButtonRef = useRef<View>(null);

  // Model selection handler
  const handleModelSelect = (model: any) => {
    modelStore.initContext(model);
    setModelMenuVisible(false);
  };

  // Export/Import handlers
  const handleExportCurrent = async () => {
    const {chatSessionStore} = await import('../../store');
    if (chatSessionStore.activeSessionId) {
      try {
        const {exportChatSession} = await import('../../utils/exportUtils');
        await exportChatSession(chatSessionStore.activeSessionId);
      } catch (error) {
        Alert.alert('Export Error', 'Failed to export current session.');
      }
    }
    setExportMenuVisible(false);
  };

  const handleExportAll = async () => {
    try {
      const {exportAllChatSessions} = await import('../../utils/exportUtils');
      await exportAllChatSessions();
    } catch (error) {
      Alert.alert('Export Error', 'Failed to export all sessions.');
    }
    setExportMenuVisible(false);
  };

  const handleImport = async () => {
    try {
      const {importChatSessions} = await import('../../utils/importUtils');
      const count = await importChatSessions();
      if (count > 0) {
        const {chatSessionStore} = await import('../../store');
        await chatSessionStore.loadSessionList();
      }
    } catch (error) {
      Alert.alert('Import Error', 'Failed to import sessions.');
    }
    setExportMenuVisible(false);
  };
  const keyCacheButtonRef = useRef<View>(null);
  const valueCacheButtonRef = useRef<View>(null);
  const languageButtonRef = useRef<View>(null);
  const mmapButtonRef = useRef<View>(null);

  const debouncedUpdateStore = useRef(
    debounce((value: number) => {
      modelStore.setNContext(value);
    }, 500),
  ).current;

  useEffect(() => {
    setContextSize(modelStore.contextInitParams.n_ctx.toString());

    // Check for GPU support (Metal on iOS 18+, OpenCL on Android with Adreno + CPU features)
    const checkGpuCapabilities = async () => {
      const gpuCapabilities = await checkGpuSupport();
      setGpuSupported(gpuCapabilities.isSupported);
    };

    checkGpuCapabilities().catch(error => {
      console.warn('Failed to check GPU capabilities:', error);
      setGpuSupported(false);
    });

    // Load available device options
    const loadDeviceOptions = async () => {
      try {
        const options = await getDeviceOptions();
        setDeviceOptions(options);
      } catch (error) {
        console.warn('Failed to load device options:', error);
      }
    };

    loadDeviceOptions();
  }, []);

  // Compute current backend type based on device selection
  // Convert MobX observable to plain JS for dependency tracking
  const devicesKey = JSON.stringify(toJS(modelStore.contextInitParams.devices));

  useEffect(() => {
    const updateBackend = async () => {
      const backend = await inferBackendType(
        modelStore.contextInitParams.devices,
      );
      setCurrentBackend(backend);
    };

    updateBackend();
  }, [devicesKey]);

  useEffect(() => {
    return () => {
      debouncedUpdateStore.cancel();
    };
  }, [debouncedUpdateStore]);

  const handleOutsidePress = () => {
    Keyboard.dismiss();
    inputRef.current?.blur();
    setContextSize(modelStore.contextInitParams.n_ctx.toString());
    setIsValidInput(true);
    setShowKeyCacheMenu(false);
    setShowValueCacheMenu(false);
    setShowLanguageMenu(false);
    setShowMmapMenu(false);
  };

  const handleContextSizeChange = (text: string) => {
    setContextSize(text);
    const value = parseInt(text, 10);
    if (!isNaN(value) && value >= modelStore.MIN_CONTEXT_SIZE) {
      setIsValidInput(true);
      debouncedUpdateStore(value);
    } else {
      setIsValidInput(false);
    }
  };

  const currentFlashAttnType =
    modelStore.contextInitParams.flash_attn_type ??
    (Platform.OS === 'ios' ? 'auto' : 'off');

  // Get dynamic cache type options based on flash attention compatibility
  const cacheTypeKOptions = getAllowedCacheTypeKOptions(
    currentFlashAttnType as 'auto' | 'on' | 'off',
    currentBackend,
  );

  const cacheTypeVOptions = getAllowedCacheTypeVOptions(
    currentFlashAttnType as 'auto' | 'on' | 'off',
    currentBackend,
  );

  const mmapOptions = [
    {label: l10n.settings.useMmapTrue, value: 'true' as const},
    {label: l10n.settings.useMmapFalse, value: 'false' as const},
    ...(Platform.OS === 'android'
      ? [{label: l10n.settings.useMmapSmart, value: 'smart' as const}]
      : []),
  ];

  const getCacheTypeLabel = (
    value: CacheType | string,
    isValueCache = false,
  ) => {
    const options = isValueCache ? cacheTypeVOptions : cacheTypeKOptions;
    return options.find(option => option.value === value)?.label || value;
  };

  const getMmapLabel = (value: 'true' | 'false' | 'smart') => {
    return mmapOptions.find(option => option.value === value)?.label || '';
  };

  const handleMmapPress = () => {
    mmapButtonRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setMmapAnchor({x: pageX, y: pageY + height});
      setShowMmapMenu(true);
    });
  };

  const getCurrentDeviceId = (): string => {
    const devices = modelStore.contextInitParams.devices;
    const nGpuLayers = modelStore.contextInitParams.n_gpu_layers ?? 0;

    if (Platform.OS === 'ios') {
      if (!devices || devices.length === 0) {
        return nGpuLayers === 0 ? 'cpu' : 'auto';
      }
      if (devices[0] === 'Metal') {
        return 'gpu';
      }
      if (devices[0] === 'CPU') {
        return 'cpu';
      }
      return 'auto';
    }

    if (!devices || devices.length === 0 || devices[0] === 'CPU') {
      return 'cpu';
    }

    if (devices[0].startsWith('HTP')) {
      return 'hexagon';
    }

    return 'gpu';
  };

  const handleDeviceSelect = (option: DeviceOption) => {
    modelStore.setDevices(option.devices);
    const currentFlashAttn =
      modelStore.contextInitParams.flash_attn_type ??
      (Platform.OS === 'ios' ? 'auto' : 'off');
    if (!option.valid_flash_attn_types.includes(currentFlashAttn)) {
      modelStore.setFlashAttnType(option.default_flash_attn_type);
    }
  };

  const handleKeyCachePress = () => {
    keyCacheButtonRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setKeyCacheAnchor({x: pageX, y: pageY + height});
      setShowKeyCacheMenu(true);
    });
  };

  const handleValueCachePress = () => {
    valueCacheButtonRef.current?.measure(
      (x, y, width, height, pageX, pageY) => {
        setValueCacheAnchor({x: pageX, y: pageY + height});
        setShowValueCacheMenu(true);
      },
    );
  };

  const handleLanguagePress = () => {
    languageButtonRef.current?.measure((x, y, width, height, pageX, pageY) => {
      setLanguageAnchor({x: pageX, y: pageY + height});
      setShowLanguageMenu(true);
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <TouchableWithoutFeedback onPress={handleOutsidePress} accessible={false}>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled">
          {/* AI / Model Settings */}
          <Text style={styles.cardTitle}>AI / Model Settings</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              {/* Device Selection */}
              <View style={styles.settingItemContainer}>
                {deviceOptions.length > 1 ? (
                  <>
                    <Text variant="titleMedium" style={styles.textLabel}>
                      {Platform.OS === 'ios'
                        ? l10n.settings.deviceSelectionIOS
                        : l10n.settings.deviceSelection}
                    </Text>
                    <Text variant="labelSmall" style={styles.textDescription}>
                      {Platform.OS === 'ios'
                        ? l10n.settings.deviceSelectionIOSDescription
                        : l10n.settings.deviceSelectionAndroidDescription}
                    </Text>
                    <SegmentedButtons
                      value={getCurrentDeviceId()}
                      onValueChange={deviceId => {
                        const option = deviceOptions.find(
                          opt => opt.id === deviceId,
                        );
                        if (option) {
                          handleDeviceSelect(option);
                        }
                      }}
                      density="medium"
                      buttons={deviceOptions.map(option => ({
                        value: option.id,
                        label: option.label,
                        labelStyle: { fontSize: 10 },
                        testID: `device-option-${option.id}`,
                      }))}
                      style={styles.segmentedButtons}
                    />
                    <InputSlider
                      testID="gpu-layers-slider"
                      value={modelStore.contextInitParams.n_gpu_layers}
                      onValueChange={value =>
                        modelStore.setNGPULayers(Math.round(value))
                      }
                      min={0}
                      max={99}
                      step={1}
                    />
                    <Text variant="labelSmall" style={styles.textDescription}>
                      {t(l10n.settings.layersOnGPU, {
                        gpuLayers: modelStore.contextInitParams.n_gpu_layers.toString(),
                      })}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text variant="titleMedium" style={styles.textLabel}>
                      {l10n.settings.deviceSelection}
                    </Text>
                    <Text variant="labelSmall" style={styles.textDescription}>
                      {l10n.settings.cpuOnlyNoAccelerators}
                    </Text>
                  </>
                )}
                {Platform.OS === 'android' &&
                  gpuSupported &&
                  (modelStore.contextInitParams.n_gpu_layers ?? 0) > 0 && (
                    <View>
                      <Text variant="labelSmall" style={styles.textDescription}>
                        {l10n.settings.openCLQuantizationNote}
                      </Text>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(OPENCL_DOCS_URL)}
                        style={styles.linkContainer}>
                        <Text variant="labelSmall" style={[styles.textDescription, {color: theme.colors.primary}]}>
                          {l10n.settings.openCLDocsLink}
                        </Text>
                        <LinkExternalIcon width={12} height={12} stroke={theme.colors.primary} style={styles.linkIcon} />
                      </TouchableOpacity>
                    </View>
                  )}
              </View>
              <Divider style={styles.divider} />

              {/* Context Size */}
              <View style={styles.settingItemContainer}>
                <Text variant="titleMedium" style={styles.textLabel}>
                  {l10n.settings.contextSize}
                </Text>
                <TextInput
                  ref={inputRef}
                  testID="context-size-input"
                  style={[styles.textInput, !isValidInput && styles.invalidInput]}
                  keyboardType="numeric"
                  value={contextSize}
                  onChangeText={handleContextSizeChange}
                  placeholder={t(l10n.settings.contextSizePlaceholder, { minContextSize: modelStore.MIN_CONTEXT_SIZE.toString() })}
                />
                {!isValidInput && (
                  <Text style={styles.errorText}>
                    {t(l10n.settings.invalidContextSizeError, { minContextSize: modelStore.MIN_CONTEXT_SIZE.toString() })}
                  </Text>
                )}
              </View>
              <Divider style={styles.divider} />

              {/* Advanced Settings */}
              <List.Accordion
                title={l10n.settings.advancedSettings}
                titleStyle={styles.accordionTitle}
                style={styles.advancedAccordion}
                expanded={showAdvancedSettings}
                onPress={() => setShowAdvancedSettings(!showAdvancedSettings)}>
                <View style={styles.advancedSettingsContent}>
                  {/* Batch Size Slider */}
                  <View style={styles.settingItemContainer}>
                    <InputSlider
                      testID="batch-size-slider"
                      label={l10n.settings.batchSize}
                      value={modelStore.contextInitParams.n_batch}
                      onValueChange={value => modelStore.setNBatch(Math.round(value))}
                      min={1}
                      max={4096}
                      step={1}
                    />
                  </View>
                  <Divider />
                  {/* Physical Batch Size */}
                  <View style={styles.settingItemContainer}>
                    <InputSlider
                      testID="ubatch-size-slider"
                      label={l10n.settings.physicalBatchSize}
                      value={modelStore.contextInitParams.n_ubatch}
                      onValueChange={value => modelStore.setNUBatch(Math.round(value))}
                      min={1}
                      max={4096}
                      step={1}
                    />
                  </View>
                  <Divider />
                  {/* Thread Count */}
                  <View style={styles.settingItemContainer}>
                    <InputSlider
                      testID="thread-count-slider"
                      label={l10n.settings.cpuThreads}
                      value={modelStore.contextInitParams.n_threads}
                      onValueChange={value => modelStore.setNThreads(Math.round(value))}
                      min={1}
                      max={modelStore.max_threads}
                      step={1}
                    />
                  </View>
                  <Divider />
                  {/* Image Max Tokens Component would go here if extracted */}
                </View>
              </List.Accordion>
              <Divider style={styles.divider} />

              {/* Memory Settings */}
              <View style={styles.switchContainer}>
                 <View style={styles.textContainer}>
                    <Text variant="titleMedium">{l10n.settings.useMlock}</Text>
                 </View>
                 <Switch value={modelStore.contextInitParams.use_mlock} onValueChange={v => modelStore.setUseMlock(v)} />
              </View>
              <Divider />
               {/* Memory Mapping */}
               <View style={styles.switchContainer}>
                 <View style={styles.textContainer}><Text variant="titleMedium">{l10n.settings.useMmap}</Text></View>
                 <Button mode="outlined" onPress={handleMmapPress}>{getMmapLabel(modelStore.contextInitParams.use_mmap)}</Button>
               </View>

              <Divider style={styles.divider} />
              {/* Model Loading */}
              <View style={styles.switchContainer}>
                <View style={styles.textContainer}><Text variant="titleMedium">{l10n.settings.autoOffloadLoad}</Text></View>
                <Switch value={modelStore.useAutoRelease} onValueChange={v => modelStore.updateUseAutoRelease(v)} />
              </View>
              <Divider style={styles.divider} />
              <View style={styles.switchContainer}>
                <View style={styles.textContainer}><Text variant="titleMedium">{l10n.settings.autoNavigateToChat}</Text></View>
                <Switch value={uiStore.autoNavigatetoChat} onValueChange={v => uiStore.setAutoNavigateToChat(v)} />
              </View>
            </Card.Content>
          </Card>

          {/* 2. Generation Settings */}
          <Text style={styles.cardTitle}>Generation Settings</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              <List.Item
                title={l10n.components.headerRight.generationSettings}
                left={props => <SettingsIcon {...props} stroke={theme.colors.onSurface} />}
                onPress={() => setChatGenerationSettingsVisible(true)}
              />
            </Card.Content>
          </Card>

          {/* 3. Model Management */}
          <Text style={styles.cardTitle}>Model Management</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              <View>
                <TouchableOpacity
                  onPress={() => setModelMenuVisible(true)}
                  style={styles.settingItemContainer}>
                  <View style={styles.textContainer}>
                    <Text variant="titleMedium" style={styles.textLabel}>
                      Model
                    </Text>
                    <Text variant="labelSmall" style={styles.textDescription}>
                      Configure model defaults and selection
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
              <Divider style={styles.divider} />
              <View>
                <TouchableOpacity
                  onPress={() => setExportMenuVisible(true)}
                  style={styles.settingItemContainer}>
                  <View style={styles.textContainer}>
                    <Text variant="titleMedium" style={styles.textLabel}>
                      Export / Import
                    </Text>
                    <Text variant="labelSmall" style={styles.textDescription}>
                      Backup or restore chat sessions
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
              <Divider style={styles.divider} />
              <View style={styles.switchContainer}>
                 <View style={styles.textContainer}>
                    <Text variant="titleMedium">HuggingFace Token</Text>
                 </View>
                 <Button mode="outlined" onPress={() => setShowHfTokenDialog(true)}>Configure</Button>
              </View>
            </Card.Content>
          </Card>

          {/* 4. App Preferences */}
          <Text style={styles.cardTitle}>App Preferences</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              <View style={styles.switchContainer}>
                 <View style={styles.textContainer}>
                    <Text variant="titleMedium">Language</Text>
                 </View>
                 <Button mode="outlined" onPress={handleLanguagePress}>English</Button>
              </View>
              <Divider style={styles.divider} />
              <View style={styles.switchContainer}>
                 <View style={styles.textContainer}>
                    <Text variant="titleMedium">Dark Mode</Text>
                 </View>
                 <Switch value={uiStore.colorScheme === 'dark'} onValueChange={() => uiStore.setColorScheme(uiStore.colorScheme === 'dark' ? 'light' : 'dark')} />
              </View>
              <Divider style={styles.divider} />
              <View style={styles.switchContainer}>
                 <View style={styles.textContainer}>
                    <Text variant="titleMedium">Voice Auto-send</Text>
                    <Text variant="labelSmall" style={styles.textDescription}>Automatically send message after voice transcription</Text>
                 </View>
                 <Switch value={uiStore.autoSendVoice} onValueChange={v => uiStore.setAutoSendVoice(v)} />
              </View>
              <Divider style={styles.divider} />
              <View style={styles.switchContainer}>
                 <View style={styles.textContainer}>
                    <Text variant="titleMedium" style={{color: theme.colors.primary}}>Low Memory Mode</Text>
                    <Text variant="labelSmall" style={styles.textDescription}>Reduce retrieval complexity for older devices</Text>
                 </View>
                 <Switch value={uiStore.lowMemoryMode} onValueChange={v => uiStore.setLowMemoryMode(v)} />
              </View>
            </Card.Content>
          </Card>

          {/* 5. Maintenance */}
          <Text style={styles.cardTitle}>Maintenance</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              <List.Item
                title="Clear Embedding Cache"
                description="Reset semantic search cache to save space"
                left={props => <List.Icon {...props} icon="cached" />}
                onPress={() => {
                    Alert.alert(
                        "Clear Cache?",
                        "This will reset all stored embeddings and might slow down recovery slightly.",
                        [
                            { text: "Cancel", style: "cancel" },
                            { text: "Clear", style: "destructive", onPress: async () => {
                                const { EmbeddingService } = await import('../../core/services/EmbeddingService');
                                const service = new EmbeddingService();
                                service.clearCache();
                                Alert.alert("Success", "Embedding cache cleared.");
                            }}
                        ]
                    );
                }}
              />
              <Divider />
              <List.Item
                title="Clear Document Index"
                description="Delete all processed documents and vector data"
                left={props => <List.Icon {...props} icon="delete-sweep" />}
                onPress={() => {
                    Alert.alert(
                        "Wipe All Documents?",
                        "This will permanently delete all indexed document data and metadata.",
                        [
                            { text: "Cancel", style: "cancel" },
                            { text: "Wipe Everything", style: "destructive", onPress: async () => {
                                const { documentChatStore } = await import('../../store/DocumentChatStore');
                                await documentChatStore.clearAllDocuments();
                                Alert.alert("Success", "All documents wiped.");
                            }}
                        ]
                    );
                }}
              />
            </Card.Content>
          </Card>

          {/* 6. Tools / Experiments */}
          <Text style={styles.cardTitle}>Tools / Experiments</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              <List.Item
                title="Pals"
                left={props => <PalIcon {...props} stroke={theme.colors.onSurface} />}
                onPress={() => navigation.navigate(ROUTES.PALS as never)}
              />
              <Divider style={styles.divider} />
              <List.Item
                title="Benchmark"
                left={props => <BenchmarkIcon {...props} stroke={theme.colors.onSurface} />}
                onPress={() => navigation.navigate(ROUTES.BENCHMARK as never)}
              />
            </Card.Content>
          </Card>

          {/* 6. About */}
          <Text style={styles.cardTitle}>About</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              <List.Item
                title={l10n.components.sidebarContent.menuItems.appInfo}
                left={props => <AppInfoIcon {...props} stroke={theme.colors.onSurface} />}
                onPress={() => navigation.navigate(ROUTES.APP_INFO as never)}
              />
              <Divider style={styles.divider} />
              <List.Item
                title="Version"
                description={DeviceInfo.getVersion()}
                left={props => <List.Icon {...props} icon="information-outline" />}
              />
              <Divider style={styles.divider} />
              <List.Item
                title="Build"
                description={DeviceInfo.getBuildNumber()}
                left={props => <List.Icon {...props} icon="hammer-outline" />}
              />
            </Card.Content>
          </Card>
        </ScrollView>
      </TouchableWithoutFeedback>
      <HFTokenSheet isVisible={showHfTokenDialog} onDismiss={() => setShowHfTokenDialog(false)} onSave={() => setShowHfTokenDialog(false)} />
      <ChatGenerationSettingsSheet isVisible={chatGenerationSettingsVisible} onClose={() => setChatGenerationSettingsVisible(false)} />
    </SafeAreaView>
  );
});