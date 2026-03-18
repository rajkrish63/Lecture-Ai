const fs = require('fs');

const path = 'c:\\dev\\LocalAi\\LocalAi\\src\\screens\\SettingsScreen\\SettingsScreen.tsx';
const code = fs.readFileSync(path, 'utf-8').replace(/\r\n/g, '\n');

function extractBetween(str, startMarker, endMarker) {
  const startIndex = str.indexOf(startMarker);
  if (startIndex === -1) {
    console.error(`Start marker not found: "${startMarker}"`);
    throw new Error(`Start marker missing`);
  }
  const adjustedStartIndex = startIndex + startMarker.length;
  const endIndex = str.indexOf(endMarker, adjustedStartIndex);
  if (endIndex === -1) {
    console.error(`End marker not found: "${endMarker}" following "${startMarker}"`);
    throw new Error(`End marker missing`);
  }
  return str.substring(adjustedStartIndex, endIndex).trim();
}

try {
  console.log('Extracting setting content blocks...');

  // 1. AI / Model Settings Sub-Items
  const deviceSelection = extractBetween(code, '{/* Device Selection */}', '<Divider />\n\n              {/* Context Size */}');
  const contextSize = extractBetween(code, '{/* Context Size */}', '{/* Advanced Settings */}');
  const advancedSettings = extractBetween(code, '{/* Advanced Settings */}', '</List.Accordion>');
  const memorySettings = extractBetween(code, '<Card.Title title={l10n.settings.memorySettings} />\n            <Card.Content>', '</Card.Content>');
  const modelLoadingSettings = extractBetween(code, '<Card.Title title={l10n.settings.modelLoadingSettings} />\n            <Card.Content>', '</Card.Content>');

  // 2. Generation Settings
  const genSettingsTrigger = extractBetween(code, '{/* Generation Settings */}', '<Divider />\n\n              {/* Model */}');

  // 3. Model Management
  const modelTrigger = extractBetween(code, '{/* Model */}', '<Divider />\n\n              {/* Export/Import */}');
  const exportImportTrigger = extractBetween(code, '{/* Export/Import */}', '<Divider />\n\n              {/* Pals */}');
  // API settings (HF Token inside API card)
  const apiSettings = extractBetween(code, '<Card.Title title={l10n.settings.apiSettingsTitle} />\n            <Card.Content>', '</Card.Content>');

  // 4. App Preferences
  const uiSettings = extractBetween(code, '<Card.Title title={l10n.settings.appSettings} />\n            <Card.Content>', '</Card.Content>');

  // 5. Tools / Experiments
  const palsTrigger = extractBetween(code, '{/* Pals */}', '<Divider />\n\n              {/* Benchmark */}');
  const benchmarkTrigger = extractBetween(code, '{/* Benchmark */}', '<Divider />\n\n              {/* App Info */}');
  const cacheStorageSettings = extractBetween(code, '<Card.Title title={l10n.settings.cacheStorageTitle} />\n              <Card.Content>', '</Card.Content>');

  // 6. About
  const appInfoTrigger = extractBetween(code, '{/* App Info */}', '</Card.Content>');

  console.log('Combining new layout...');

  const newScrollViewContent = `
          {/* 1. AI / Model Settings */}
          <Text style={styles.cardTitle}>AI / Model Settings</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              {/* Device Selection */}
              ${deviceSelection}
              <Divider style={styles.divider} />
              {/* Context size */}
              ${contextSize}
              <Divider style={styles.divider} />
              {/* Advanced settings */}
              ${advancedSettings}
              </List.Accordion>
              <Divider style={styles.divider} />
              {/* Memory Lock & Map */}
              ${memorySettings}
              <Divider style={styles.divider} />
              {/* Model Loading */}
              ${modelLoadingSettings}
            </Card.Content>
          </Card>

          {/* 2. Generation Settings */}
          <Text style={styles.cardTitle}>Generation Settings</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              ${genSettingsTrigger}
            </Card.Content>
          </Card>

          {/* 3. Model Management */}
          <Text style={styles.cardTitle}>Model Management</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              ${modelTrigger}
              <Divider style={styles.divider} />
              ${exportImportTrigger}
              <Divider style={styles.divider} />
              ${apiSettings}
            </Card.Content>
          </Card>

          {/* 4. App Preferences */}
          <Text style={styles.cardTitle}>App Preferences</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              ${uiSettings}
            </Card.Content>
          </Card>

          {/* 5. Tools / Experiments */}
          <Text style={styles.cardTitle}>Tools / Experiments</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              ${palsTrigger}
              <Divider style={styles.divider} />
              ${benchmarkTrigger}
              {Platform.OS === 'ios' && (
                <>
                  <Divider style={styles.divider} />
                  ${cacheStorageSettings}
                </>
              )}
            </Card.Content>
          </Card>

          {/* 6. About */}
          <Text style={styles.cardTitle}>About</Text>
          <Card elevation={0} style={styles.card}>
            <Card.Content>
              ${appInfoTrigger}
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
  `;

  const beforeIndex = code.indexOf('<Card elevation={0} style={styles.card}>');
  const startOfFile = code.substring(0, beforeIndex);
  
  const afterIndex = code.lastIndexOf('</Card>') + '</Card>'.length;
  const endOfFile = code.substring(afterIndex);

  const finalCode = startOfFile + newScrollViewContent + '\n        </ScrollView>\n      </TouchableWithoutFeedback>\n' + extractBetween(code, '</ScrollView>\r\n      </TouchableWithoutFeedback>', '  );'); // wait, footer sheets

  fs.writeFileSync(path, finalCode, 'utf-8');
  console.log('Restructuring successful!');

} catch (e) {
  console.error('Extraction failed:', e.message);
}
