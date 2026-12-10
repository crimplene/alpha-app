import { useMemo, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CHARACTER_SOURCES, getActiveCharacterGroups, getLessonGroups, type CharacterSource } from './characterCatalog';
import { getThemeStyles } from './themeStyles';

type CharacterPickerProps = {
  visible: boolean;
  characterSource: CharacterSource;
  selectedLesson: number;
  selectedTemplateId: string | null;
  isDarkMode: boolean;
  onClose: () => void;
  confirmation?: ReactNode;
  onSelect: (source: CharacterSource, lesson: number, id: string) => void;
};

export function CharacterPicker({
  visible, characterSource, selectedLesson, selectedTemplateId, isDarkMode, onClose, onSelect, confirmation,
}: CharacterPickerProps) {
  const styles = useMemo(() => getThemeStyles(baseStyles, isDarkMode), [isDarkMode]);
  const [pickerSize, setPickerSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const isPickerLandscape = pickerSize.width > pickerSize.height;
  const activeLessonGroups = getLessonGroups(characterSource);
  const hasSelectableLessons = activeLessonGroups.length > 0;
  const activeCharacterGroups = getActiveCharacterGroups(characterSource, selectedLesson);

  const lessonSelector = hasSelectableLessons ? (
    <View
      style={[
        styles.lessonSection,
        isPickerLandscape && styles.landscapeLessonSection,
      ]}
      accessibilityRole="radiogroup"
      accessibilityLabel={`${CHARACTER_SOURCES[characterSource].title} lessons`}
    >
      <Text style={styles.characterGroupTitle}>Choose a lesson</Text>
      <View
        style={[
          styles.lessonGrid,
          isPickerLandscape && styles.landscapeLessonGrid,
        ]}
      >
        {activeLessonGroups.map((group, index) => {
          const selected = selectedLesson === index;
          return (
            <Pressable
              key={group.title}
              accessibilityRole="radio"
              accessibilityLabel={`Lesson ${index + 1}, ${group.title}`}
              accessibilityState={{ checked: selected }}
              onPress={() => onSelect(characterSource, index, group.characters[0].id)}
              style={({ pressed }) => [
                styles.lessonOption,
                isPickerLandscape && styles.landscapeLessonOption,
                selected && styles.selectedLessonOption,
                pressed && styles.vowelButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.lessonNumber,
                  selected && styles.selectedLessonText,
                ]}
              >
                LESSON {index + 1}
              </Text>
              <Text
                style={[
                  styles.lessonTitle,
                  selected && styles.selectedLessonText,
                ]}
                numberOfLines={2}
              >
                {group.title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  ) : null;

  const pickerNavigation = (
    <>
      <View
        style={[
          styles.characterSourceSelector,
          isPickerLandscape && styles.landscapeCharacterSourceSelector,
        ]}
        accessibilityRole="radiogroup"
        accessibilityLabel="Template source"
      >
        {(
          ['alphabet', 'matras', 'virama', 'samyuktakshara', 'words'] as const
        ).map((source) => {
          const selected = characterSource === source;
          return (
            <Pressable
              key={source}
              accessibilityRole="radio"
              accessibilityLabel={CHARACTER_SOURCES[source].title}
              accessibilityState={{ checked: selected }}
              onPress={() => onSelect(source, 0, CHARACTER_SOURCES[source].groups[0].characters[0].id)}
              style={({ pressed }) => [
                styles.characterSourceButton,
                isPickerLandscape && styles.landscapeCharacterSourceButton,
                selected && styles.selectedCharacterSourceButton,
                pressed && styles.vowelButtonPressed,
              ]}
            >
              <Text
                style={[
                  styles.characterSourceText,
                  selected && styles.selectedCharacterSourceText,
                ]}
              >
                {CHARACTER_SOURCES[source].title}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {characterSource === 'matras' && (
        <Text
          style={[
            styles.matraNote,
            isPickerLandscape && styles.landscapeMatraNote,
          ]}
        >
          The inherent vowel अ has no separate Mātrā sign.
        </Text>
      )}
      {characterSource === 'virama' && (
        <Text
          style={[
            styles.matraNote,
            isPickerLandscape && styles.landscapeMatraNote,
          ]}
        >
          Virāma (्) removes the inherent vowel from each consonant.
        </Text>
      )}
      {characterSource === 'samyuktakshara' && (
        <Text
          style={[
            styles.matraNote,
            isPickerLandscape && styles.landscapeMatraNote,
          ]}
        >
          Each tile shows the conjunct, its components, and IAST transliteration.
        </Text>
      )}
      {isPickerLandscape && lessonSelector}
    </>
  );

  return (
    <Modal
      animationType="slide"
      visible={visible}
      testID="character-picker-modal"
      presentationStyle="fullScreen"
      supportedOrientations={[
        'portrait',
        'portrait-upside-down',
        'landscape',
        'landscape-left',
        'landscape-right',
      ]}
      onRequestClose={onClose}
    >
      {confirmation ?? (
      <SafeAreaView
        style={styles.characterPickerScreen}
        onLayout={({ nativeEvent }) =>
          setPickerSize({
            width: nativeEvent.layout.width,
            height: nativeEvent.layout.height,
          })
        }
      >
        <View
          style={[
            styles.characterPickerHeader,
            isPickerLandscape && styles.landscapeCharacterPickerHeader,
          ]}
        >
          <View>
            <Text
              style={[
                styles.characterPickerTitle,
                isPickerLandscape && styles.landscapeCharacterPickerTitle,
              ]}
            >
              Choose a template
            </Text>
            <Text
              style={[
                styles.characterPickerSubtitle,
                isPickerLandscape && styles.landscapeCharacterPickerSubtitle,
              ]}
            >
              {characterSource === 'alphabet'
                ? 'Choose an alphabet character to trace'
                : characterSource === 'matras'
                  ? 'Choose a vowel sign attached to क'
                  : characterSource === 'virama'
                    ? 'Choose a consonant without its inherent vowel'
                    : characterSource === 'samyuktakshara'
                      ? 'Choose a conjunct to trace'
                      : 'Choose a Sanskrit word to trace'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close character picker"
            onPress={onClose}
            style={({ pressed }) => [
              styles.hideGuideButton,
              isPickerLandscape && styles.landscapePickerCloseButton,
              pressed && styles.vowelButtonPressed,
            ]}
          >
            <Text
              style={[
                styles.hideGuideText,
                isPickerLandscape && styles.landscapePickerCloseText,
              ]}
            >
              Close
            </Text>
          </Pressable>
        </View>
        <View
          testID="character-picker-body"
          style={[
            styles.characterPickerBody,
            isPickerLandscape && styles.landscapeCharacterPickerBody,
          ]}
        >
          {isPickerLandscape ? (
            <ScrollView
              style={styles.landscapeCharacterPickerSidebar}
              contentContainerStyle={styles.landscapeCharacterPickerSidebarContent}
            >
              {pickerNavigation}
            </ScrollView>
          ) : (
            <View style={styles.characterPickerNavigation}>
              {pickerNavigation}
            </View>
          )}
          <ScrollView
            style={styles.characterPickerTemplates}
            contentContainerStyle={[
              styles.characterGroups,
              isPickerLandscape && styles.landscapeCharacterGroups,
            ]}
            accessibilityLabel={`${CHARACTER_SOURCES[characterSource].title} templates`}
          >
            {!isPickerLandscape && lessonSelector}
            {activeCharacterGroups.map(({ title, characters }) => (
              <View
                key={title}
                style={[
                  styles.characterGroup,
                  isPickerLandscape && styles.landscapeCharacterGroup,
                ]}
              >
                <Text style={styles.characterGroupTitle}>{title}</Text>
                <View
                  style={[
                    styles.characterGrid,
                    isPickerLandscape && styles.landscapeCharacterGrid,
                  ]}
                >
                  {characters.map(({ id, letter, transliteration, components }) => {
                    const selected = selectedTemplateId === id;
                    return (
                      <Pressable
                        key={id}
                        accessibilityRole="radio"
                        accessibilityLabel={`${transliteration}, ${letter}${components ? `, components ${components}` : ''}`}
                        accessibilityState={{ checked: selected }}
                        onPress={() => onSelect(characterSource, selectedLesson, id)}
                        style={({ pressed }) => [
                          styles.characterOption,
                          isPickerLandscape && styles.landscapeCharacterOption,
                          characterSource === 'samyuktakshara' &&
                            (isPickerLandscape
                              ? styles.landscapeConjunctCharacterOption
                              : styles.conjunctCharacterOption),
                          characterSource === 'words' &&
                            (isPickerLandscape
                              ? styles.landscapeWordCharacterOption
                              : styles.wordCharacterOption),
                          selected && styles.selectedCharacterOption,
                          pressed && styles.vowelButtonPressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.characterOptionLetter,
                            characterSource === 'words' &&
                              styles.wordCharacterOptionLetter,
                          ]}
                        >
                          {letter}
                        </Text>
                        <Text style={styles.characterOptionTransliteration}>
                          {transliteration}
                        </Text>
                        {components && (
                          <Text style={styles.characterOptionComponents}>
                            {components}
                          </Text>
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </SafeAreaView>
      )}
    </Modal>
  );
}

const baseStyles = StyleSheet.create({
  hideGuideButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#E9ECE6',
  },
  hideGuideText: {
    color: '#53655A',
    fontSize: 12,
    fontWeight: '600',
  },
  vowelButtonPressed: {
    opacity: 0.7,
  },
  characterPickerScreen: {
    flex: 1,
    backgroundColor: '#F4F4F0',
  },
  characterPickerBody: {
    flex: 1,
    minHeight: 0,
  },
  landscapeCharacterPickerBody: {
    flexDirection: 'row',
  },
  characterPickerNavigation: {
    flexShrink: 0,
  },
  landscapeCharacterPickerSidebar: {
    width: '34%',
    minWidth: 220,
    maxWidth: 320,
    borderRightWidth: 1,
    borderRightColor: '#E4E6DF',
  },
  landscapeCharacterPickerSidebarContent: {
    paddingBottom: 16,
  },
  characterPickerTemplates: {
    flex: 1,
    minHeight: 0,
  },
  characterPickerHeader: {
    minHeight: 76,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E4E6DF',
  },
  landscapeCharacterPickerHeader: {
    minHeight: 56,
    paddingHorizontal: 16,
  },
  characterPickerTitle: {
    color: '#26312B',
    fontSize: 20,
    fontWeight: '600',
  },
  landscapeCharacterPickerTitle: {
    fontSize: 17,
  },
  characterPickerSubtitle: {
    color: '#858B84',
    fontSize: 13,
    marginTop: 4,
  },
  landscapeCharacterPickerSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  landscapePickerCloseButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  landscapePickerCloseText: {
    fontSize: 11,
  },
  characterSourceSelector: {
    marginHorizontal: 20,
    marginTop: 16,
    padding: 4,
    borderRadius: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#E9ECE6',
    gap: 4,
  },
  landscapeCharacterSourceSelector: {
    marginHorizontal: 10,
    marginTop: 12,
    padding: 3,
    gap: 3,
  },
  characterSourceButton: {
    flexBasis: '48%',
    flexGrow: 1,
    minHeight: 40,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeCharacterSourceButton: {
    minHeight: 34,
    borderRadius: 8,
  },
  selectedCharacterSourceButton: {
    backgroundColor: '#FFFEFC',
  },
  characterSourceText: {
    color: '#7E877F',
    fontSize: 13,
    fontWeight: '600',
  },
  selectedCharacterSourceText: {
    color: '#394A3F',
  },
  matraNote: {
    paddingHorizontal: 22,
    paddingTop: 10,
    color: '#858B84',
    fontSize: 12,
  },
  landscapeMatraNote: {
    paddingHorizontal: 12,
    paddingTop: 6,
    fontSize: 11,
  },
  characterGroups: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 20,
  },
  landscapeCharacterGroups: {
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  lessonSection: {
    gap: 10,
  },
  landscapeLessonSection: {
    marginHorizontal: 10,
    marginTop: 12,
    gap: 6,
  },
  lessonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  landscapeLessonGrid: {
    flexDirection: 'column',
    justifyContent: 'flex-start',
    rowGap: 6,
  },
  lessonOption: {
    width: '48.5%',
    minHeight: 72,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 13,
    backgroundColor: '#FFFEFC',
    borderWidth: 1,
    borderColor: '#E8E8E2',
    justifyContent: 'center',
    gap: 4,
  },
  landscapeLessonOption: {
    width: '100%',
    minHeight: 54,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  selectedLessonOption: {
    backgroundColor: '#DDE8DD',
    borderColor: '#9EAF9F',
  },
  lessonNumber: {
    color: '#929790',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  lessonTitle: {
    color: '#53655A',
    fontSize: 11,
    fontWeight: '600',
  },
  selectedLessonText: {
    color: '#394A3F',
  },
  characterGroup: {
    gap: 10,
  },
  landscapeCharacterGroup: {
    gap: 8,
  },
  characterGroupTitle: {
    color: '#53655A',
    fontSize: 14,
    fontWeight: '600',
  },
  characterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  landscapeCharacterGrid: {
    rowGap: 6,
  },
  characterOption: {
    width: '18%',
    minHeight: 68,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FFFEFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E8E2',
  },
  landscapeCharacterOption: {
    minHeight: 58,
    paddingVertical: 4,
    borderRadius: 10,
  },
  landscapeConjunctCharacterOption: {
    minHeight: 70,
  },
  landscapeWordCharacterOption: {
    minHeight: 70,
  },
  conjunctCharacterOption: {
    width: '31%',
    minHeight: 82,
  },
  wordCharacterOption: {
    width: '48.5%',
    minHeight: 82,
  },
  selectedCharacterOption: {
    backgroundColor: '#DDE8DD',
    borderColor: '#9EAF9F',
  },
  characterOptionLetter: {
    color: '#39443E',
    fontSize: 24,
    lineHeight: 32,
  },
  wordCharacterOptionLetter: {
    fontSize: 20,
  },
  characterOptionTransliteration: {
    color: '#858B84',
    fontSize: 10,
  },
  characterOptionComponents: {
    color: '#929790',
    fontSize: 9,
    marginTop: 2,
  },
});
